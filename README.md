# ChatGraph - Visual Conversation DAG

A powerful visual interface for exploring conversations with AI models using a directed acyclic graph (DAG) structure. ChatGraph transforms traditional linear chat into an interactive canvas where you can branch, merge, and compare different conversation paths.

## Features

### Implemented (MVP v1.0)

- **Graph Visualization** (Epic 1)
  - Interactive canvas with zoom, pan, and minimap
  - Clear visual distinction between user and assistant nodes
  - Model labels on assistant nodes
  - Context highlighting on node selection

- **Branching** (Epic 2)
  - Create new conversation branches from any node
  - Model selection per branch
  - Full context inheritance from parent nodes

- **Iteration & Retry** (Epic 3)
  - Regenerate responses with the same model
  - Switch to different models and regenerate
  - Side-by-side comparison of different responses

- **Node Merging** (Epic 4)
  - Select multiple nodes to merge their contexts
  - Structured multi-context prompting for AI models
  - Visual representation of merged nodes with multiple parent connections

- **Continued Interaction** (Epic 5)
  - All merged nodes support full branching and iteration
  - Recursive context building for complex conversation trees

## Architecture

### Backend
- **Framework**: Node.js + Express + TypeScript
- **Database**: PostgreSQL with recursive queries
- **AI Integration**: OpenAI API (easily extensible to other providers)
- **Key Features**:
  - Graph-based data model with node relationships
  - Recursive context reconstruction algorithm
  - Multi-context merging with structured prompts
  - Token limit management

### Frontend
- **Framework**: React + TypeScript + Vite
- **Graph Library**: ReactFlow
- **Styling**: Tailwind CSS
- **Key Features**:
  - Interactive graph canvas
  - Custom node components for users and assistants
  - Multi-selection for merging
  - Real-time updates

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 13+
- OpenAI API key

## Installation

### 1. Clone and Setup

```bash
cd /mnt/h/ChatGraph
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env and add your credentials:
# - DATABASE_URL (PostgreSQL connection string)
# - OPENAI_API_KEY (your OpenAI API key)
nano .env
```

### 3. Database Setup

```bash
# Create PostgreSQL database
createdb chatgraph

# Run migrations
npm run build
npm run db:migrate
```

### 4. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Create environment file (optional, defaults to localhost:3001)
cp .env.example .env
```

## Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
The backend will run on http://localhost:3001

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
The frontend will run on http://localhost:3000

### Production Build

**Backend:**
```bash
cd backend
npm run build
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
npm run preview
```

## Usage Guide

### Creating a New Conversation

1. Click "New Conversation" in the sidebar
2. A conversation with a root node will be created automatically

### Branching from a Node

1. Click the "Branch" button on any node (user or assistant)
2. Enter your question in the modal
3. Select the AI model you want to use
4. Click "Submit"

### Regenerating a Response

- **Same Model**: Click the refresh icon on an assistant node
- **Switch Model**: Click the switch icon, enter a new model name (e.g., `gpt-4o-mini`)

### Merging Multiple Branches

1. Hold Ctrl/Cmd and click on multiple nodes to select them
2. Click the "Merge Selected" button at the top
3. Enter a question that should be answered using context from all selected nodes
4. The AI will receive structured context from all branches

### Navigation

- **Pan**: Click and drag on the canvas
- **Zoom**: Use mouse wheel or the controls in bottom-left
- **Minimap**: Use the mini-map in bottom-right to navigate large graphs

## API Documentation

### Conversations

- `GET /api/conversations` - Get all conversations
- `POST /api/conversations` - Create new conversation
- `GET /api/conversations/:id` - Get conversation with graph
- `PATCH /api/conversations/:id` - Update conversation title
- `DELETE /api/conversations/:id` - Delete conversation

### Nodes

- `POST /api/nodes` - Create new node (supports branching and merging)
  ```json
  {
    "conversation_id": "uuid",
    "parent_ids": ["uuid1", "uuid2"],
    "content": "Your question",
    "model": "gpt-4o"
  }
  ```

- `POST /api/nodes/regenerate` - Regenerate an assistant node
  ```json
  {
    "node_id": "uuid",
    "model": "gpt-4o-mini" // optional
  }
  ```

- `GET /api/nodes/:id` - Get node with relationships

### Models

- `GET /api/models` - Get available AI models

## Technical Implementation Highlights

### Context Reconstruction Algorithm

The system uses PostgreSQL recursive CTEs to efficiently traverse the graph and reconstruct conversation history:

```sql
WITH RECURSIVE ancestors AS (
  SELECT n.*, 0 as depth FROM nodes n WHERE n.id = $1
  UNION ALL
  SELECT n.*, a.depth + 1
  FROM nodes n
  INNER JOIN node_relationships nr ON n.id = nr.parent_node_id
  INNER JOIN ancestors a ON nr.child_node_id = a.id
)
SELECT * FROM ancestors ORDER BY depth DESC
```

### Multi-Context Prompting

When merging nodes, the system structures the prompt to clearly indicate multiple conversation branches:

```
[System]: You are receiving context from 2 different conversation branches.

--- Context Branch 1 ---
USER: [first branch conversation history]
ASSISTANT: [...]

--- Context Branch 2 ---
USER: [second branch conversation history]
ASSISTANT: [...]

[User]: [New merged question]
```

### Token Management

The system includes a basic token estimation and truncation strategy to stay within model limits while preserving the most relevant context.

## Project Structure

```
ChatGraph/
├── backend/
│   ├── src/
│   │   ├── database/
│   │   │   ├── schema.sql       # Database schema
│   │   │   ├── db.ts            # Database connection
│   │   │   └── migrate.ts       # Migration runner
│   │   ├── models/
│   │   │   ├── Conversation.ts  # Conversation model
│   │   │   └── Node.ts          # Node model with graph operations
│   │   ├── routes/
│   │   │   ├── conversations.ts # Conversation routes
│   │   │   ├── nodes.ts         # Node routes (create, regenerate)
│   │   │   └── models.ts        # Model listing
│   │   ├── services/
│   │   │   ├── aiService.ts     # AI model integration
│   │   │   └── contextService.ts # Context reconstruction
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript types
│   │   └── server.ts            # Express server
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConversationGraph.tsx  # Main graph component
│   │   │   ├── CreateNodeModal.tsx    # Modal for creating nodes
│   │   │   └── nodes/
│   │   │       ├── UserNode.tsx       # User node component
│   │   │       └── AssistantNode.tsx  # Assistant node component
│   │   ├── services/
│   │   │   └── api.ts           # API client
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript types
│   │   ├── styles/
│   │   │   └── index.css        # Global styles
│   │   ├── App.tsx              # Main application component
│   │   └── main.tsx             # Entry point
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
└── README.md
```

## Extending the System

### Adding New AI Models

1. Update `AVAILABLE_MODELS` in `backend/src/services/aiService.ts`
2. Implement the provider's API client (see OpenAI implementation as reference)
3. Add model configuration to the frontend dropdown

### Custom Node Types

1. Create new node component in `frontend/src/components/nodes/`
2. Register in `nodeTypes` object in `ConversationGraph.tsx`
3. Update the rendering logic to use the new type

## Known Limitations (MVP)

- **Layout**: Uses simple horizontal layout; advanced auto-layout coming in v1.5
- **Token Management**: Basic truncation strategy; dynamic summarization planned
- **Real-time**: No WebSocket support yet; manual refresh required
- **Authentication**: No user authentication in MVP
- **Model Support**: Currently only OpenAI; Anthropic Claude coming soon

## Roadmap

### v1.5 (Planned)
- Automatic graph layout with dagre
- Dynamic context summarization for long conversations
- Anthropic Claude integration
- Export conversation graphs as images
- Conversation sharing

### v2.0 (Future)
- Real-time collaboration
- Advanced context window management with embeddings
- Custom model configurations
- Plugin system for custom node types
- Graph analytics and insights

## Contributing

This is an MVP implementation. Contributions are welcome! Please focus on:
- Improving the auto-layout algorithm
- Adding more AI model providers
- Enhancing the context reconstruction strategy
- UI/UX improvements

## License

MIT

## Support

For issues and questions, please check:
- Database connection: Ensure PostgreSQL is running and credentials are correct
- API keys: Verify your OpenAI API key is valid
- Port conflicts: Ensure ports 3000 and 3001 are available

## Acknowledgments

Built with:
- [ReactFlow](https://reactflow.dev/) for graph visualization
- [OpenAI API](https://openai.com/) for AI completions
- [PostgreSQL](https://www.postgresql.org/) for graph data storage
