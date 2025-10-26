# Conversation Graph 🌐

A revolutionary visual conversation interface that transforms traditional linear AI chat into an interactive, non-linear Directed Acyclic Graph (DAG) canvas. Explore different conversation paths, compare AI models, and synthesize insights from multiple branches.

![Conversation Graph Demo](docs/demo.png)

## 🎯 Overview

**Conversation Graph** enables you to:
- **Branch** from any conversation point to explore alternative paths
- **Compare** responses from different AI models side-by-side
- **Merge** multiple conversation branches to synthesize insights
- **Iterate** with regeneration and model switching
- **Visualize** your entire thinking process as an interactive graph

### Key Features

✨ **Multi-Model Support**
- OpenAI (GPT-4, GPT-3.5 Turbo)
- Anthropic (Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Sonnet, Claude 3 Haiku)
- Easily extensible to other providers

🌳 **Branching & Exploration**
- Create branches from any node
- Explore "what-if" scenarios without losing context
- Compare different prompting strategies

🔀 **Advanced Merging**
- Merge 2+ conversation branches
- Synthesize insights from different discussion paths
- Intelligent multi-context handling

♻️ **Iteration & Refinement**
- Regenerate responses with the same model
- Switch models to compare different approaches
- Refine and iterate on any branch

📊 **Rich Visualization**
- Interactive canvas with pan & zoom
- Context highlighting on hover
- Clear visual distinction between user and AI nodes
- Minimap for large graphs

## 🏗️ Architecture

### Tech Stack

**Frontend:**
- React 18 + TypeScript
- ReactFlow (graph visualization)
- Zustand (state management)
- TanStack Query (data fetching)
- Tailwind CSS (styling)
- Vite (build tool)

**Backend:**
- Node.js + Express + TypeScript
- PostgreSQL (graph storage)
- OpenAI SDK
- Anthropic SDK

**Database:**
- PostgreSQL with recursive queries
- Graph structure using parent-child relationships
- Support for multiple parents (DAG structure)

### Database Schema

```sql
conversations
  - id (UUID)
  - title
  - created_at, updated_at

nodes
  - id (UUID)
  - conversation_id
  - role (user | assistant | system)
  - content
  - model
  - parameters (JSONB)
  - token_count
  - generation_time_ms

node_parents
  - node_id (FK to nodes)
  - parent_id (FK to nodes)
  - parent_order (for merge ordering)
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm 9+
- PostgreSQL 14+
- OpenAI API key (optional but recommended)
- Anthropic API key (optional but recommended)

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/yourusername/ChatGraph.git
cd ChatGraph
```

2. **Install dependencies**

```bash
npm install
```

This will install dependencies for both backend and frontend workspaces.

3. **Set up PostgreSQL**

Create a database:

```bash
createdb conversation_graph
```

4. **Configure environment variables**

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and add your configuration:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/conversation_graph

# Server
PORT=3001
NODE_ENV=development

# CORS
FRONTEND_URL=http://localhost:5173

# LLM API Keys
OPENAI_API_KEY=sk-your-key-here
ANTHROPIC_API_KEY=sk-ant-your-key-here

# Context Management
MAX_CONTEXT_TOKENS=8000
DEFAULT_MODEL=gpt-4o
```

5. **Run database migrations**

```bash
npm run db:migrate
```

6. **Start the development servers**

```bash
npm run dev
```

This starts both the backend (port 3001) and frontend (port 5173).

7. **Open your browser**

Navigate to `http://localhost:5173`

## 📖 Usage Guide

### Creating Your First Conversation

1. The app will automatically create a welcome conversation on first load
2. Click on any node to view details
3. Click "Branch" on any node to create a new conversation path

### Branching (Epic 2)

**From any node:**
1. Click the "Branch" button on a node
2. Select your desired AI model
3. Enter your question
4. Click "Send"

The new question and AI response will appear as child nodes.

### Comparing Models (Epic 3)

**Regenerate with same model:**
1. Click "Regen" on any assistant node
2. A new sibling response will be generated

**Switch to different model:**
1. Click "Regen" on any assistant node
2. Select a different model from the dropdown
3. View the alternative response side-by-side

### Merging Branches (Epic 4 & 5)

**To merge multiple conversation paths:**
1. Click "Merge Nodes" in the toolbar
2. Click to select 2 or more nodes (Ctrl/Cmd + click for multi-select)
3. Click "Merge Selected"
4. Ask a question that synthesizes the branches
5. The AI will receive context from all selected branches

### Navigation

- **Pan:** Click and drag on empty canvas
- **Zoom:** Mouse wheel or pinch gesture
- **Select:** Click on a node
- **Multi-select:** Ctrl/Cmd + click
- **View Details:** Click on a node to see full content
- **Context Path:** Hover over a node to highlight its ancestor path

## 🔧 Configuration

### Model Configuration

Available models are automatically detected based on your API keys. Edit `backend/src/services/llm.ts` to add new models:

```typescript
{
  provider: 'openai',
  modelId: 'gpt-4o-mini',
  displayName: 'GPT-4o Mini',
  contextWindow: 128000,
}
```

### Context Window Management

Adjust the maximum context tokens in `.env`:

```env
MAX_CONTEXT_TOKENS=8000  # Adjust based on your needs
```

The system will automatically truncate context when it exceeds this limit.

## 🏗️ Development

### Project Structure

```
ChatGraph/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── schema.sql          # Database schema
│   │   │   ├── migrate.ts          # Migration script
│   │   │   └── index.ts            # DB connection
│   │   ├── routes/
│   │   │   ├── conversations.ts    # Conversation API
│   │   │   ├── nodes.ts            # Node API
│   │   │   └── models.ts           # Model API
│   │   ├── services/
│   │   │   ├── conversations.ts    # Conversation logic
│   │   │   ├── nodes.ts            # Node logic
│   │   │   ├── llm.ts              # LLM integration
│   │   │   └── contextReconstruction.ts
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript types
│   │   └── index.ts                # Express server
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ConversationGraph.tsx
│   │   │   ├── ConversationNode.tsx
│   │   │   ├── NodeCreationPanel.tsx
│   │   │   └── Toolbar.tsx
│   │   ├── store/
│   │   │   └── useGraphStore.ts    # Zustand store
│   │   ├── lib/
│   │   │   └── api.ts              # API client
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   └── tsconfig.json
├── package.json                     # Root workspace config
├── .env.example
└── README.md
```

### API Endpoints

**Conversations:**
- `POST /api/conversations` - Create new conversation
- `GET /api/conversations` - List all conversations
- `GET /api/conversations/:id` - Get conversation
- `GET /api/conversations/:id/graph` - Get full graph
- `PATCH /api/conversations/:id` - Update title
- `DELETE /api/conversations/:id` - Delete conversation

**Nodes:**
- `POST /api/nodes` - Create node (with auto-generation)
- `GET /api/nodes/:id` - Get node details
- `POST /api/nodes/:id/regenerate` - Regenerate assistant node
- `DELETE /api/nodes/:id` - Soft delete node

**Models:**
- `GET /api/models` - List available models

### Running Tests

```bash
# Backend tests
npm run test --workspace=backend

# Frontend tests
npm run test --workspace=frontend
```

### Building for Production

```bash
# Build both frontend and backend
npm run build

# Start production server
npm start
```

## 🧠 Core Algorithms

### Context Reconstruction

The system uses PostgreSQL recursive CTEs to efficiently reconstruct conversation history:

```sql
-- Recursively get all ancestors of a node
WITH RECURSIVE ancestors AS (
  SELECT * FROM nodes WHERE id = $1
  UNION ALL
  SELECT n.* FROM nodes n
  INNER JOIN node_parents np ON np.parent_id = n.id
  INNER JOIN ancestors a ON a.node_id = np.node_id
)
SELECT * FROM ancestors ORDER BY depth DESC;
```

### Multi-Context Merging

When merging branches, contexts are separated with clear markers:

```
[System]: You are receiving context from 2 branches.

--- Branch 1 ---
[Previous conversation from branch 1...]
--- End of Branch 1 ---

--- Branch 2 ---
[Previous conversation from branch 2...]
--- End of Branch 2 ---

[User]: [Synthesis question]
```

### Auto-Layout Algorithm

Nodes are positioned using a level-based layout:
1. Calculate depth level for each node (distance from root)
2. Group nodes by level
3. Position horizontally within each level
4. Apply consistent spacing

## 🎯 Roadmap

### V1.0 (Current) ✅
- [x] Basic graph visualization
- [x] Branching from any node
- [x] Model switching and regeneration
- [x] Branch merging (2+ parents)
- [x] Context reconstruction
- [x] OpenAI & Anthropic integration

### V1.5 (Planned)
- [ ] Smart context summarization (avoid truncation)
- [ ] Export/import conversation graphs
- [ ] Collaboration features
- [ ] Advanced filtering and search
- [ ] Node editing
- [ ] Custom system prompts per branch
- [ ] Performance metrics dashboard

### V2.0 (Future)
- [ ] Real-time collaboration
- [ ] Graph templates
- [ ] Plugin system for custom models
- [ ] Advanced graph analytics
- [ ] Mobile app

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [ReactFlow](https://reactflow.dev/) for the excellent graph visualization library
- [OpenAI](https://openai.com/) and [Anthropic](https://anthropic.com/) for their amazing AI models
- The open-source community for inspiration and tools

## 📧 Contact

Project Link: [https://github.com/yourusername/ChatGraph](https://github.com/yourusername/ChatGraph)

---

**Built with ❤️ for better AI conversations**
