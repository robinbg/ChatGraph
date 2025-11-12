# ChatGraph Architecture

## System Overview

ChatGraph implements a visual conversation interface using a Directed Acyclic Graph (DAG) data structure. The system consists of three main layers:

1. **Data Layer**: PostgreSQL database with graph relationships
2. **API Layer**: Node.js/Express REST API
3. **Presentation Layer**: React SPA with ReactFlow

## Data Model

### Core Entities

#### Conversations
- Container for a conversation graph
- Metadata: title, timestamps
- One-to-many relationship with nodes

#### Nodes
- Fundamental unit representing a single message
- Types: `user` or `assistant`
- Contains: content, model (for assistant), metadata
- Connected via relationships (edges)

#### Node Relationships
- Represents parent-child connections
- Enables DAG structure
- Supports multiple parents (for merging)

### Graph Structure

```
conversation_1
├── node_1 (user, root)
│   ├── node_2 (assistant, model: gpt-4o)
│   │   ├── node_3 (user)
│   │   │   └── node_4 (assistant, model: gpt-4o)
│   │   └── node_5 (user)
│   │       ├── node_6 (assistant, model: gpt-4o-mini)
│   │       └── node_7 (assistant, model: gpt-4o)
│   └── node_8 (user)
│       └── node_9 (assistant, model: claude-3)
└── node_10 (user, merged from node_4 + node_7)
    └── node_11 (assistant, model: gpt-4o)
```

## Key Algorithms

### 1. Context Reconstruction

**Purpose**: Build conversation history for a given node

**Algorithm**:
```
function reconstructContext(nodeId):
  ancestors = getAncestorsRecursive(nodeId)  // SQL recursive CTE
  chronological = reverse(ancestors)
  return chronological.map(node => {
    role: node.type,
    content: node.content
  })
```

**SQL Implementation**:
```sql
WITH RECURSIVE ancestors AS (
  -- Base: start node
  SELECT n.*, 0 as depth FROM nodes n WHERE n.id = :nodeId

  UNION ALL

  -- Recursive: find parents
  SELECT n.*, a.depth + 1
  FROM nodes n
  JOIN node_relationships nr ON n.id = nr.parent_node_id
  JOIN ancestors a ON nr.child_node_id = a.id
)
SELECT * FROM ancestors ORDER BY depth DESC
```

### 2. Multi-Context Merging

**Purpose**: Combine multiple conversation branches for merged nodes

**Algorithm**:
```
function buildMergedContext(parentIds):
  branches = []
  for parentId in parentIds:
    context = reconstructContext(parentId)
    branches.push(context)

  return formatMultiContext(branches)

function formatMultiContext(branches):
  messages = [
    {
      role: 'system',
      content: 'You are receiving context from N branches...'
    }
  ]

  for i, branch in enumerate(branches):
    messages.push({
      role: 'system',
      content: '--- Branch ' + i + ' ---\n' + formatBranch(branch)
    })

  return messages
```

**Example Output**:
```json
[
  {
    "role": "system",
    "content": "You are receiving context from 2 different conversation branches."
  },
  {
    "role": "system",
    "content": "--- Context Branch 1 ---\nUSER: What is React?\nASSISTANT: React is a JavaScript library..."
  },
  {
    "role": "system",
    "content": "--- Context Branch 2 ---\nUSER: What is Vue?\nASSISTANT: Vue is a progressive framework..."
  }
]
```

### 3. Token Truncation

**Purpose**: Ensure context fits within model token limits

**Strategy** (MVP - Simple truncation):
```
function truncateMessages(messages, maxTokens):
  estimatedTokens = sum(msg.content.length / 4 for msg in messages)

  if estimatedTokens <= maxTokens:
    return messages

  systemMessages = filter(msg => msg.role == 'system', messages)
  otherMessages = filter(msg => msg.role != 'system', messages)

  // Keep system messages + most recent messages
  result = systemMessages
  currentTokens = sum(msg.content.length / 4 for msg in systemMessages)

  for msg in reverse(otherMessages):
    msgTokens = msg.content.length / 4
    if currentTokens + msgTokens <= maxTokens:
      result.push(msg)
      currentTokens += msgTokens

  return result
```

**Future Strategy** (v1.5 - Semantic summarization):
- Use embeddings to identify most relevant messages
- Summarize older context into concise system messages
- Preserve critical decision points

## API Design

### RESTful Endpoints

#### Conversations
```
GET    /api/conversations           # List all
POST   /api/conversations           # Create new
GET    /api/conversations/:id       # Get with graph
PATCH  /api/conversations/:id       # Update title
DELETE /api/conversations/:id       # Delete
```

#### Nodes
```
POST   /api/nodes                   # Create (branch or merge)
POST   /api/nodes/regenerate        # Regenerate assistant node
GET    /api/nodes/:id               # Get single node
```

#### Models
```
GET    /api/models                  # List available AI models
```

### Request/Response Flow

#### Creating a Branch
```
1. User clicks "Branch" on node_X
2. Frontend shows modal
3. User enters content + selects model
4. POST /api/nodes
   {
     conversation_id: "conv_1",
     parent_ids: ["node_X"],
     content: "New question",
     model: "gpt-4o"
   }
5. Backend:
   a. Create user node
   b. Link to parent
   c. Reconstruct context from parent
   d. Call AI API
   e. Create assistant node
   f. Link to user node
6. Return both nodes
7. Frontend refreshes graph
```

#### Creating a Merge
```
1. User Ctrl+Click nodes X, Y, Z
2. User clicks "Merge Selected"
3. User enters content + selects model
4. POST /api/nodes
   {
     conversation_id: "conv_1",
     parent_ids: ["node_X", "node_Y", "node_Z"],
     content: "Merged question",
     model: "gpt-4o"
   }
5. Backend:
   a. Create user node
   b. Link to ALL parents
   c. Reconstruct contexts from all parents
   d. Build multi-context prompt
   e. Call AI API with structured prompt
   f. Create assistant node
   g. Link to user node
6. Return both nodes
7. Frontend refreshes graph (shows multi-parent edges)
```

## Frontend Architecture

### Component Hierarchy

```
App
├── Sidebar
│   ├── ConversationList
│   └── NewConversationButton
└── ConversationView
    ├── Header
    └── ConversationGraph (ReactFlow)
        ├── UserNode (custom)
        │   └── BranchButton
        ├── AssistantNode (custom)
        │   ├── RegenerateButton
        │   ├── SwitchModelButton
        │   └── BranchButton
        ├── CreateNodeModal
        └── Controls
```

### State Management

**Current** (MVP - Local state + API calls):
```typescript
const [conversations, setConversations] = useState<Conversation[]>([]);
const [currentConversation, setCurrentConversation] = useState<ConversationDetail | null>(null);
const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
```

**Future** (v1.5 - Context API or Redux):
- Global conversation state
- Optimistic updates
- Undo/redo functionality

### Graph Rendering

**ReactFlow Integration**:
```typescript
// Convert backend nodes to ReactFlow nodes
const flowNodes = nodes.map(node => ({
  id: node.id,
  type: node.node_type === 'user' ? 'userNode' : 'assistantNode',
  position: calculatePosition(node),  // Layout algorithm
  data: {
    node,
    handlers: { onBranch, onRegenerate, ... }
  }
}));

// Convert relationships to edges
const flowEdges = edges.map(edge => ({
  id: edge.id,
  source: edge.source,
  target: edge.target,
  type: 'smoothstep'
}));
```

## Performance Considerations

### Database Optimization

1. **Indexes**:
   - `nodes.conversation_id` - fast conversation queries
   - `node_relationships.child_node_id` - fast parent lookups
   - `node_relationships.parent_node_id` - fast children lookups

2. **Recursive Query Limits**:
   - Add max depth to prevent infinite loops
   - Monitor query performance for deep graphs

### Frontend Optimization

1. **Large Graphs**:
   - ReactFlow handles 500+ nodes efficiently
   - For larger graphs: implement virtualization
   - Lazy-load node content

2. **Real-time Updates**:
   - Current: manual refresh after mutations
   - Future: WebSocket for live updates

## Security Considerations

### Current (MVP)
- CORS enabled for development
- No authentication
- Direct API key usage (server-side only)

### Future
- User authentication (JWT)
- Rate limiting per user
- API key management per user
- Input sanitization
- SQL injection prevention (parameterized queries)

## Scalability Path

### Current Capacity
- Single database instance
- Synchronous API calls
- ~100 concurrent users

### v1.5 Improvements
- Connection pooling
- Background job queue for AI calls
- Redis caching for frequently accessed graphs

### v2.0 Scale-out
- Database read replicas
- Horizontal API scaling
- CDN for frontend
- Message queue (RabbitMQ/Kafka)
- Microservices split:
  - Graph service
  - AI service
  - User service

## Testing Strategy

### Unit Tests
- Context reconstruction logic
- Token truncation algorithm
- Multi-context formatting

### Integration Tests
- API endpoints
- Database queries
- AI service integration (mocked)

### E2E Tests
- Create conversation flow
- Branching flow
- Merging flow
- Regeneration flow

## Deployment

### Development
```
Backend: npm run dev (nodemon + ts-node)
Frontend: npm run dev (vite dev server)
```

### Production
```
Backend: npm run build -> node dist/server.js
Frontend: npm run build -> serve dist/
Database: PostgreSQL (managed service recommended)
```

### Environment Variables
```
# Backend
PORT=3001
DATABASE_URL=postgresql://...
OPENAI_API_KEY=sk-...

# Frontend
VITE_API_BASE_URL=https://api.chatgraph.com
```

## Monitoring & Observability

### Metrics to Track
- API response times
- AI API latency
- Database query performance
- Graph complexity (node count, depth)
- Token usage per request

### Logging
- Structured logging (JSON)
- Request/response logging
- Error tracking
- AI API call logging (for cost analysis)

## Future Enhancements

### Technical
1. **Advanced Layout**: Dagre/ELK for auto-layout
2. **Offline Support**: IndexedDB caching
3. **Export/Import**: JSON, Markdown, Images
4. **Version Control**: Graph snapshots
5. **Collaborative**: Real-time multi-user editing

### Features
1. **Smart Context**: Embedding-based relevance
2. **Templates**: Pre-built conversation patterns
3. **Analytics**: Conversation insights
4. **Plugins**: Custom node types
5. **AI Comparison**: A/B testing models
