# Architecture Document

## System Overview

Conversation Graph is a full-stack web application that enables non-linear AI conversations through a visual DAG (Directed Acyclic Graph) interface.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │   React    │──│   ReactFlow  │──│  Zustand (State)    │ │
│  │ Components │  │ (Rendering)  │  │   Management        │ │
│  └────────────┘  └──────────────┘  └─────────────────────┘ │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTP/REST
                             │
┌────────────────────────────▼────────────────────────────────┐
│                      Backend API                             │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │  Express   │──│   Services   │──│   LLM Providers     │ │
│  │   Routes   │  │   (Business  │  │  (OpenAI/Anthropic) │ │
│  └────────────┘  │    Logic)    │  └─────────────────────┘ │
│                  └──────┬───────┘                           │
└─────────────────────────┼─────────────────────────────────┘
                          │
┌─────────────────────────▼─────────────────────────────────┐
│                    PostgreSQL Database                      │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────────────┐│
│  │Conversations│  │    Nodes     │  │   Node_Parents      ││
│  └────────────┘  └──────────────┘  └─────────────────────┘│
└────────────────────────────────────────────────────────────┘
```

## Database Design

### Entity-Relationship Model

```
Conversation (1) ──────< (N) Node (N) >────── (N) Node (parent)
                                     │
                                     └─── node_parents (junction)
```

### Schema Details

#### conversations
- **Purpose**: Top-level container for conversation graphs
- **Key Fields**:
  - `id` (UUID): Primary key
  - `title`: Human-readable name
  - `created_at`, `updated_at`: Timestamps

#### nodes
- **Purpose**: Individual messages in the graph (user questions, AI responses)
- **Key Fields**:
  - `id` (UUID): Primary key
  - `conversation_id`: Foreign key to conversations
  - `role`: Enum('user', 'assistant', 'system')
  - `content`: Text content
  - `model`: AI model identifier (e.g., 'gpt-4o')
  - `parameters`: JSONB (temperature, max_tokens, etc.)
  - `token_count`: Response size
  - `generation_time_ms`: Performance metric

#### node_parents
- **Purpose**: Defines the DAG structure (parent-child relationships)
- **Key Fields**:
  - `node_id`: Child node
  - `parent_id`: Parent node
  - `parent_order`: Order when multiple parents (for deterministic context)
- **Constraints**:
  - Prevents self-loops
  - Prevents cycles via database trigger

### Graph Properties

1. **DAG (Directed Acyclic Graph)**:
   - Enforced via `prevent_cycles` trigger
   - Uses recursive query to detect potential cycles

2. **Multi-Parent Support**:
   - Nodes can have 0+ parents (0 = root node, 2+ = merged node)
   - Parent order preserved for context reconstruction

3. **Soft Deletes**:
   - `deleted_at` timestamp instead of hard deletes
   - Preserves graph integrity

## Backend Architecture

### Layered Architecture

```
┌─────────────────────────────────────────────┐
│              Routes Layer                   │
│  (HTTP request/response handling)           │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│            Services Layer                   │
│  (Business logic, orchestration)            │
│  - conversations.ts                         │
│  - nodes.ts                                 │
│  - llm.ts                                   │
│  - contextReconstruction.ts                 │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│          Data Access Layer                  │
│  (Database queries via pg)                  │
└─────────────────────────────────────────────┘
```

### Key Services

#### 1. Context Reconstruction Service

**Responsibility**: Rebuild conversation history from graph structure

**Algorithm**:
```typescript
function reconstructContext(nodeId):
  1. Query node_parents to get parent IDs
  2. If 0 parents: return empty context (root node)
  3. If 1 parent: recursively get all ancestors via SQL CTE
  4. If 2+ parents: get ancestors for each branch separately
  5. Combine contexts with separators for multi-parent case
  6. Apply token limit (truncate if needed)
  7. Return structured context
```

**SQL (Single Parent)**:
```sql
SELECT * FROM get_node_ancestors($nodeId)
ORDER BY depth DESC
```

**Multi-Parent Strategy**:
- Fetch each branch independently
- Add system messages to explain multi-context
- Separate branches with clear markers
- Preserve all relevant context

#### 2. LLM Service

**Responsibility**: Abstract different AI provider APIs

**Supported Providers**:
- OpenAI (GPT-4, GPT-3.5, etc.)
- Anthropic (Claude 3 family)

**Key Functions**:
```typescript
async function generateResponse(request: LLMRequest): Promise<LLMResponse>
  1. Determine provider from model ID
  2. Convert to provider-specific format
  3. Call API
  4. Normalize response
  5. Track metrics (tokens, generation time)
```

**Provider Abstraction**:
```typescript
interface LLMRequest {
  model: string
  messages: Array<{role, content}>
  parameters?: GenerationParameters
}

interface LLMResponse {
  content: string
  model: string
  tokenCount: number
  generationTimeMs: number
}
```

#### 3. Node Service

**Responsibility**: CRUD operations on nodes

**Key Operations**:

1. **createNode()**:
   - Validate conversation exists
   - Create user node
   - Link to parent(s) via node_parents
   - If user role + model specified: trigger assistant generation
   - Return both nodes

2. **regenerateNode()**:
   - Validate it's an assistant node
   - Get parent user node
   - Reconstruct context up to parent
   - Generate new response (same or different model)
   - Create sibling node

3. **getConversationGraph()**:
   - Fetch all nodes for conversation
   - Fetch all edges (node_parents)
   - Compute children for each node
   - Return graph structure

## Frontend Architecture

### Component Hierarchy

```
App
├── Toolbar
│   ├── New Conversation
│   ├── Merge Mode Toggle
│   └── Settings
├── ConversationGraph (ReactFlow)
│   ├── ConversationNode (custom node type)
│   │   ├── Node Header (role, model)
│   │   ├── Content Display
│   │   ├── Metadata (tokens, time)
│   │   └── Action Buttons (branch, regenerate)
│   ├── Background
│   ├── Controls
│   └── MiniMap
└── NodeCreationPanel (modal)
    ├── Model Selector
    ├── Content Input
    └── Submit
```

### State Management

**Global State (Zustand)**:
```typescript
interface GraphStore {
  // Data
  currentGraph: ConversationGraph | null

  // UI State
  selectedNodeIds: Set<string>
  hoveredNodeId: string | null
  isMergeMode: boolean
  isCreatingNode: boolean
  createNodeParentIds: string[]

  // Actions
  setCurrentGraph()
  toggleNodeSelection()
  startNodeCreation()
  // ...
}
```

**Server State (TanStack Query)**:
- Conversation list
- Conversation graph
- Available models

### Graph Visualization

**ReactFlow Integration**:

1. **Node Transformation**:
```typescript
GraphNode → ReactFlow Node
{
  id: node.id,
  type: node.role, // 'user' or 'assistant'
  position: calculatePosition(node),
  data: node // full node data
}
```

2. **Edge Transformation**:
```typescript
Edge → ReactFlow Edge
{
  id: `${source}-${target}-${order}`,
  source: parent_id,
  target: node_id,
  type: 'smoothstep',
  style: { stroke: order > 0 ? 'purple' : 'gray' }
}
```

3. **Auto-Layout**:
```typescript
function layoutNodes(nodes: GraphNode[]):
  1. Calculate depth level for each node (BFS from roots)
  2. Group nodes by level
  3. Position nodes:
     - Y = level * LEVEL_HEIGHT
     - X = distribute horizontally within level
  4. Return positioned nodes
```

### Interaction Flows

#### 1. Creating a Branch

```
User clicks "Branch" on Node A
  → startNodeCreation([A.id])
  → NodeCreationPanel opens
  → User selects model, enters question
  → POST /api/nodes { parentIds: [A.id], ... }
  → Backend:
      - Creates user node B
      - Reconstructs context from A
      - Calls LLM
      - Creates assistant node C
      - Links B→A, C→B
  → Frontend:
      - Invalidates graph query
      - Graph re-renders with new nodes
```

#### 2. Merging Branches

```
User clicks "Merge Nodes"
  → setMergeMode(true)
  → User clicks nodes A, B, C (multi-select)
  → User clicks "Merge Selected"
  → startNodeCreation([A.id, B.id, C.id])
  → NodeCreationPanel opens (multi-parent mode)
  → User enters synthesis question
  → POST /api/nodes { parentIds: [A, B, C], ... }
  → Backend:
      - Creates user node D
      - Links D→A, D→B, D→C
      - Reconstructs multi-context
      - Calls LLM with combined context
      - Creates assistant node E
  → Frontend:
      - Graph re-renders
      - D node shows "Merged" badge
      - 3 edges point to D
```

#### 3. Context Highlighting

```
User hovers over Node X
  → setHoveredNodeId(X)
  → useEffect triggers:
      - Find all ancestors via graph traversal
      - Reduce opacity of non-ancestor nodes
      - Highlight path from root to X
  → User moves mouse away
  → setHoveredNodeId(null)
  → All nodes return to full opacity
```

## Security Considerations

### API Keys
- Stored in environment variables
- Never exposed to frontend
- Backend validates keys on startup

### Input Validation
- Zod schemas for request validation
- Content length limits
- SQL injection prevention via parameterized queries

### Error Handling
- Custom error classes with status codes
- No sensitive info in error messages
- Global error handler in Express

## Performance Optimizations

### Database
- Indexes on frequently queried columns
- Recursive CTE for efficient ancestor queries
- Connection pooling (max 20 connections)

### Backend
- Streaming responses (future enhancement)
- Caching layer for model metadata

### Frontend
- React.memo for node components
- Virtual rendering for large graphs (future)
- Debounced search/filter (future)

## Scalability

### Current Limitations (V1.0)
- Single database instance
- No horizontal scaling
- Context window hard limit

### Future Enhancements (V1.5+)
- Redis caching layer
- Read replicas for database
- Message queue for long-running generations
- CDN for static assets
- WebSocket for real-time updates

## Testing Strategy

### Backend
- Unit tests for services (Jest)
- Integration tests for API endpoints
- Database migration tests

### Frontend
- Component tests (React Testing Library)
- E2E tests (Playwright/Cypress)
- Visual regression tests

## Deployment

### Development
```
npm run dev  # Concurrently runs backend + frontend
```

### Production
```
npm run build  # Build both workspaces
npm start      # Start production server
```

### Environment Variables
- `.env` for local development
- Platform-specific for production (Vercel, Railway, etc.)

### Database Migrations
```
npm run db:migrate  # Run schema.sql
```

## Monitoring & Observability

### Logging
- Structured logs (JSON format in production)
- Log levels: debug, info, warn, error
- Request/response logging

### Metrics (Future)
- Response times
- Token usage
- Error rates
- Graph complexity (nodes/edges)

### Alerts (Future)
- Database connection failures
- LLM API failures
- High error rates

## Future Architecture Considerations

### Microservices (V2.0)
- Separate LLM service
- Separate graph analytics service
- Event-driven architecture

### Real-time Collaboration
- WebSocket server
- Operational transforms for concurrent editing
- Presence indicators

### Plugin System
- Custom model adapters
- Custom visualization layouts
- Custom node types
