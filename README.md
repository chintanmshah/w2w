# Full-Stack TypeScript Application

This is a full-stack application built with React, Node.js, Express, TypeScript, and Tailwind CSS.

## Project Structure

- `frontend/` - React TypeScript application with Tailwind CSS
- `backend/` - Express TypeScript server

## Prerequisites

- Node.js >= 14.x
- npm >= 6.x

## Getting Started

1. Install dependencies:
   ```bash
   npm install       # Install root dependencies
   cd frontend && npm install  # Install frontend dependencies
   cd backend && npm install   # Install backend dependencies
   ```

2. Development:
   ```bash
   npm run dev      # Start both frontend and backend in development mode
   ```
   - Frontend will be available at: http://localhost:5173
   - Backend will be available at: http://localhost:3001

3. Production Build:
   ```bash
   npm run build    # Build both frontend and backend
   npm start        # Start both frontend and backend in production mode
   ```

## Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both frontend and backend
- `npm start` - Start both frontend and backend in production mode
- `npm run dev:frontend` - Start frontend in development mode
- `npm run dev:backend` - Start backend in development mode
- `npm run build:frontend` - Build frontend
- `npm run build:backend` - Build backend