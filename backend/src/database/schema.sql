-- ChatGraph Database Schema
-- This schema supports a DAG structure for conversation nodes

CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    node_type VARCHAR(20) NOT NULL CHECK (node_type IN ('user', 'assistant')),
    content TEXT NOT NULL,
    model VARCHAR(100), -- e.g., 'gpt-4', 'claude-3-sonnet', null for user nodes
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Parent-child relationships (supports multiple parents for merged nodes)
CREATE TABLE IF NOT EXISTS node_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    child_node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    parent_node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(child_node_id, parent_node_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_nodes_conversation ON nodes(conversation_id);
CREATE INDEX IF NOT EXISTS idx_nodes_type ON nodes(node_type);
CREATE INDEX IF NOT EXISTS idx_relationships_child ON node_relationships(child_node_id);
CREATE INDEX IF NOT EXISTS idx_relationships_parent ON node_relationships(parent_node_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
