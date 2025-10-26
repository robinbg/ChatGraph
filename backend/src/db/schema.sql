-- Conversation Graph Database Schema
-- Designed to support DAG structure with branching and merging

-- Drop existing tables if they exist (for clean migrations)
DROP TABLE IF EXISTS node_parents CASCADE;
DROP TABLE IF EXISTS nodes CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;

-- Conversations table (top-level container)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Nodes table (represents each message in the graph)
CREATE TABLE nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,

    -- Node content
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,

    -- Model information (for assistant nodes)
    model VARCHAR(100),  -- e.g., 'gpt-4o', 'claude-3-sonnet-20240229'

    -- Generation parameters (stored as JSON)
    parameters JSONB,  -- temperature, top_p, etc.

    -- Metadata
    token_count INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Performance tracking
    generation_time_ms INTEGER,

    -- Position hints for UI (optional, can be computed client-side)
    position_x FLOAT,
    position_y FLOAT,

    -- Soft delete support
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Node relationships table (supports multiple parents for merging)
-- This is the key table that enables the DAG structure
CREATE TABLE node_parents (
    node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    parent_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,

    -- Order is important when we have multiple parents (for context reconstruction)
    parent_order INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (node_id, parent_id),

    -- Prevent self-referential loops
    CHECK (node_id != parent_id)
);

-- Indexes for performance
CREATE INDEX idx_nodes_conversation ON nodes(conversation_id);
CREATE INDEX idx_nodes_created_at ON nodes(created_at);
CREATE INDEX idx_nodes_role ON nodes(role);
CREATE INDEX idx_node_parents_node ON node_parents(node_id);
CREATE INDEX idx_node_parents_parent ON node_parents(parent_id);
CREATE INDEX idx_conversations_updated ON conversations(updated_at);

-- Function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to update conversations.updated_at when nodes change
CREATE TRIGGER update_conversation_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Recursive CTE helper view for getting full conversation paths
-- This will be used extensively in context reconstruction
CREATE OR REPLACE FUNCTION get_node_ancestors(target_node_id UUID)
RETURNS TABLE (
    node_id UUID,
    role VARCHAR(20),
    content TEXT,
    model VARCHAR(100),
    depth INTEGER,
    path UUID[]
) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE ancestors AS (
        -- Base case: the target node itself
        SELECT
            n.id as node_id,
            n.role,
            n.content,
            n.model,
            0 as depth,
            ARRAY[n.id] as path
        FROM nodes n
        WHERE n.id = target_node_id

        UNION ALL

        -- Recursive case: parent nodes
        SELECT
            n.id as node_id,
            n.role,
            n.content,
            n.model,
            a.depth + 1 as depth,
            n.id || a.path as path
        FROM nodes n
        INNER JOIN node_parents np ON np.parent_id = n.id
        INNER JOIN ancestors a ON a.node_id = np.node_id
    )
    SELECT * FROM ancestors
    ORDER BY depth DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to detect cycles (important for data integrity)
CREATE OR REPLACE FUNCTION check_no_cycles()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if adding this parent would create a cycle
    IF EXISTS (
        SELECT 1 FROM get_node_ancestors(NEW.parent_id)
        WHERE node_id = NEW.node_id
    ) THEN
        RAISE EXCEPTION 'Adding this parent would create a cycle in the graph';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to prevent cycles
CREATE TRIGGER prevent_cycles
    BEFORE INSERT ON node_parents
    FOR EACH ROW
    EXECUTE FUNCTION check_no_cycles();

-- Comments for documentation
COMMENT ON TABLE conversations IS 'Top-level container for conversation graphs';
COMMENT ON TABLE nodes IS 'Individual nodes in the conversation DAG (user messages, assistant responses)';
COMMENT ON TABLE node_parents IS 'Parent-child relationships enabling DAG structure and merging';
COMMENT ON COLUMN nodes.parameters IS 'JSON object storing generation parameters (temperature, max_tokens, etc.)';
COMMENT ON FUNCTION get_node_ancestors IS 'Recursively retrieves all ancestors of a node for context reconstruction';
