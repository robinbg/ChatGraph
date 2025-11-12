#!/bin/bash

# ChatGraph Setup Script
# This script helps you set up the ChatGraph application quickly

set -e

echo "🚀 ChatGraph Setup Script"
echo "========================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version 18+ required. Current: $(node -v)${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm $(npm -v)${NC}"

# Check PostgreSQL
if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}⚠ PostgreSQL client not found. Make sure PostgreSQL is installed.${NC}"
else
    echo -e "${GREEN}✓ PostgreSQL client found${NC}"
fi

echo ""
echo "📦 Installing dependencies..."

# Install backend dependencies
echo "   Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "   Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# Setup environment files
echo "🔧 Setting up environment files..."

# Backend .env
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo -e "${YELLOW}⚠ Created backend/.env - Please edit it with your credentials:${NC}"
    echo "   - DATABASE_URL"
    echo "   - OPENAI_API_KEY"
    NEEDS_CONFIG=1
else
    echo -e "${GREEN}✓ backend/.env already exists${NC}"
fi

# Frontend .env (optional)
if [ ! -f frontend/.env ]; then
    cp frontend/.env.example frontend/.env
    echo -e "${GREEN}✓ Created frontend/.env${NC}"
fi

echo ""

if [ ! -z "$NEEDS_CONFIG" ]; then
    echo -e "${YELLOW}⚠ Configuration needed:${NC}"
    echo ""
    echo "Before running the application, please:"
    echo "1. Edit backend/.env and add:"
    echo "   DATABASE_URL=postgresql://user:password@localhost:5432/chatgraph"
    echo "   OPENAI_API_KEY=sk-your-key-here"
    echo ""
    echo "2. Create the database:"
    echo "   createdb chatgraph"
    echo ""
    echo "3. Run database migrations:"
    echo "   cd backend && npm run build && npm run db:migrate"
    echo ""
    echo "4. Start the application:"
    echo "   Terminal 1: cd backend && npm run dev"
    echo "   Terminal 2: cd frontend && npm run dev"
    echo ""
else
    echo -e "${GREEN}✓ Setup complete!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Make sure PostgreSQL is running"
    echo "2. Create database: createdb chatgraph"
    echo "3. Run migrations: cd backend && npm run build && npm run db:migrate"
    echo "4. Start backend: cd backend && npm run dev"
    echo "5. Start frontend: cd frontend && npm run dev"
    echo "6. Open http://localhost:3000"
    echo ""
fi

echo "📚 Documentation:"
echo "   - README.md - Full documentation"
echo "   - QUICKSTART.md - Quick setup guide"
echo "   - ARCHITECTURE.md - Technical details"
echo ""
echo "🎉 Setup script completed!"
