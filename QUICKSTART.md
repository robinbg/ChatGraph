# ChatGraph Quick Start Guide

Get ChatGraph running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 13+ installed and running
- OpenAI API key

## Step-by-Step Setup

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a new terminal)
cd frontend
npm install
```

### 2. Configure Environment

**Backend (.env):**
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=3001
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/chatgraph
OPENAI_API_KEY=sk-your-openai-api-key-here
```

**Frontend (.env)** - Optional:
```bash
cd frontend
cp .env.example .env
```

### 3. Setup Database

```bash
# Create database
createdb chatgraph

# Or using psql:
psql -U postgres
CREATE DATABASE chatgraph;
\q

# Run migrations
cd backend
npm run build
npm run db:migrate
```

### 4. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

You should see:
```
🚀 ChatGraph API server running on port 3001
📊 Health check: http://localhost:3001/health
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

You should see:
```
VITE vX.X.X  ready in XXX ms

➜  Local:   http://localhost:3000/
```

### 5. Open Your Browser

Navigate to: **http://localhost:3000**

## First Steps

1. **Create a New Conversation**
   - Click "New Conversation" button in sidebar
   - A root node will be created automatically

2. **Create Your First Branch**
   - Click the "Branch" button on any node
   - Enter a question (e.g., "What is React?")
   - Select a model (e.g., "GPT-4o")
   - Click Submit

3. **Try Regeneration**
   - Click the refresh icon on an assistant node
   - See a new response with the same model

4. **Try Model Switching**
   - Click the switch icon on an assistant node
   - Enter a different model (e.g., "gpt-4o-mini")
   - Compare responses

5. **Try Merging**
   - Create two different branches
   - Hold Ctrl/Cmd and click on both end nodes
   - Click "Merge Selected" at the top
   - Enter a question that synthesizes both branches

## Troubleshooting

### Backend won't start

**Error: "Connection refused" or database connection issues**
```bash
# Check if PostgreSQL is running
pg_isready

# Start PostgreSQL (macOS)
brew services start postgresql

# Start PostgreSQL (Linux)
sudo systemctl start postgresql

# Check your DATABASE_URL in .env
```

**Error: "Cannot find module"**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

### Frontend won't start

**Error: "Port 3000 is already in use"**
```bash
# Kill the process using port 3000
lsof -ti:3000 | xargs kill

# Or change the port in vite.config.ts
```

**Error: API calls fail (CORS or connection refused)**
```bash
# Make sure backend is running on port 3001
# Check backend console for errors
# Verify VITE_API_BASE_URL in frontend/.env
```

### Database migration fails

**Error: "Database does not exist"**
```bash
# Create the database first
createdb chatgraph
```

**Error: "Permission denied"**
```bash
# Grant permissions to your user
psql -U postgres
GRANT ALL PRIVILEGES ON DATABASE chatgraph TO your_username;
```

### OpenAI API errors

**Error: "Invalid API key"**
- Check your `OPENAI_API_KEY` in `backend/.env`
- Make sure there are no extra spaces or quotes
- Verify the key at https://platform.openai.com/api-keys

**Error: "Rate limit exceeded"**
- You've hit OpenAI's rate limits
- Wait a moment and try again
- Consider upgrading your OpenAI plan

## Testing the Installation

### Backend Health Check
```bash
curl http://localhost:3001/health
```

Expected response:
```json
{"status":"ok","timestamp":"2024-01-01T00:00:00.000Z"}
```

### Test API Endpoints
```bash
# List models
curl http://localhost:3001/api/models

# Create conversation
curl -X POST http://localhost:3001/api/conversations \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Conversation"}'
```

## Next Steps

- Read the [README.md](README.md) for full documentation
- Explore [ARCHITECTURE.md](ARCHITECTURE.md) to understand the system
- Check the User Stories section in your PRD document
- Try creating complex conversation graphs!

## Common Use Cases

### Research & Analysis
1. Create branches for different research angles
2. Merge findings to synthesize conclusions
3. Compare different models' perspectives

### Creative Writing
1. Branch for different plot directions
2. Try different models for different writing styles
3. Merge best elements from multiple branches

### Code Problem Solving
1. Branch to explore different solution approaches
2. Use different models for fresh perspectives
3. Merge to create comprehensive solution

### Learning & Education
1. Ask related questions in parallel branches
2. Compare explanations from different models
3. Synthesize understanding through merging

## Getting Help

- Check logs in terminal for error messages
- Verify all environment variables are set
- Ensure PostgreSQL is running and accessible
- Make sure OpenAI API key is valid
- Check that ports 3000 and 3001 are available

Enjoy exploring conversations with ChatGraph! 🚀
