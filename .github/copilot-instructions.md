# Copilot Instructions for w2w Codebase

## Project Overview
**w2w** is a full-stack TypeScript application with:
- **Backend**: Express.js server (Node.js) serving JSON APIs
- **Frontend**: React + Vite SPA with Tailwind CSS styling
- **Monorepo Structure**: Root `package.json` orchestrates both services via `concurrently`
- **Deployment**: Docker containers published to GHCR, managed via `docker-compose.yml`

## Architecture & Data Flow

### Frontend Architecture (React + Vite)
- **Entry Point**: [frontend/src/main.tsx](frontend/src/main.tsx) → [frontend/src/App.tsx](frontend/src/App.tsx)
- **Component Hierarchy**: App fetches `/api/items` (proxied via Vite to backend) and manages state for 3 item arrays
- **Key Pattern**: Tuple-based state `[Item[], Item[], Item[]]` with direction-based index navigation (see `Direction` enum in [App.tsx](frontend/src/App.tsx#L6-L11))
- **Shared Types**: [frontend/src/common.interfaces.ts](frontend/src/common.interfaces.ts) defines `Item` interface (id, url, lastUsed)
- **Styling**: Tailwind CSS v4 + PostCSS with custom components ([SimpleCard.tsx](frontend/src/SimpleCard.tsx), [SkeletonCard.tsx](frontend/src/SkeletonCard.tsx))
- **API Client Pattern**: Fetch-based with error handling in useEffect; no external HTTP library

### Backend Architecture (Express)
- **Entry Point**: [backend/src/index.ts](backend/src/index.ts) starts Express on port 3001 (configurable via `PORT` env var)
- **Asset Path**: Respects `ASSETS_PATH` environment variable for file serving
- **Key Endpoints**:
  - `GET /` - Health check
  - `GET /items` - Returns 3 arrays (10, 5, 7 items) with randomized data
  - `GET /photo` - Referenced in App but implementation incomplete
- **Middleware**: CORS enabled, JSON body parser

### Client-Server Communication
- Frontend dev server proxies `/api/*` → `http://localhost:3001` (see [vite.config.ts](frontend/vite.config.ts#L7-L13))
- Production expects API at same origin or configured reverse proxy (nginx in docker)
- All communication is JSON over HTTP; no WebSockets or real-time features

## Developer Workflows

### Local Development
```bash
npm run dev                # Runs backend + frontend concurrently
npm run dev:backend       # Backend only: Express with nodemon auto-reload
npm run dev:frontend      # Frontend only: Vite dev server on :5173
```
- **Backend dev**: Auto-reloads on TypeScript changes via `nodemon` (see [backend/nodemon.json](backend/nodemon.json))
- **Frontend dev**: Vite HMR for instant component updates
- **Test workflow**: Visit `http://localhost:5173` - backend runs on `:3001`

### Building & Production
```bash
npm run build             # Builds both services (frontend: bundle, backend: compile TS)
npm start                 # Runs built production artifacts
npm run build:backend     # tsc compilation only
npm run build:frontend    # tsc + vite build (outputs frontend/dist)
```
- Backend start runs `node dist/index.js`
- Frontend build outputs static files to `dist/` for nginx serving

### Docker & Deployment
```bash
docker-compose up         # Starts backend (:3001) + frontend nginx (:8080)
```
- Set `IMAGE_TAG` env var to pull specific versions from GHCR
- Frontend image expects built frontend in its container context
- Backend exposed on `:3001`, frontend proxied through nginx

## Project Conventions & Patterns

### TypeScript Configuration
- Strict TypeScript in both services (`tsconfig.json` in each)
- Frontend: Separate `tsconfig.app.json` + `tsconfig.node.json` for app vs build tools
- Root `tsconfig.json` references both workspace packages

### React & State Management
- **No external state library**: Plain React hooks (useState, useEffect)
- **Loading/Error Pattern**: Boolean `loading` + string `error` state (see [App.tsx:15-18](frontend/src/App.tsx#L15-L18))
- **Type Safety**: Typed state with explicit unions (`AllItems` tuple type)
- **Rendering Logic**: Conditional renders based on loading/error states; `SkeletonCard` for placeholders

### Component Structure
- Single-responsibility components with co-located styles (CSS modules or Tailwind classes)
- Components export as default
- No Redux, Context API minimally used (error/toast UI hints at need for global state)

### Backend Patterns
- Environment variables via `dotenv` for configuration
- CORS permissive (all origins) - intended for development
- Random data generation for development/testing
- No database layer visible; future work implied by ASSETS_PATH

### Shared Conventions
- File extensions: `.ts` for backend, `.tsx` for React, `.ts` for config
- Naming: PascalCase components, camelCase functions/variables
- Imports: ES6 modules (`import`/`export`), strict typing on public interfaces

## Key Files & When to Edit Them

| File | Purpose | When to Modify |
|------|---------|---|
| [backend/src/index.ts](backend/src/index.ts) | API endpoints & middleware | Adding routes, changing data structure |
| [frontend/src/App.tsx](frontend/src/App.tsx) | State & fetch logic | Changing app flow, adding pages |
| [frontend/src/common.interfaces.ts](frontend/src/common.interfaces.ts) | Shared types | Syncing with backend data model |
| [vite.config.ts](vite.config.ts) | Dev proxy & build config | Changing API endpoint, adding plugins |
| [docker-compose.yml](docker-compose.yml) | Service orchestration | Port changes, environment setup |
| [frontend/tailwind.config.js](frontend/tailwind.config.js) | Tailwind theming | Custom colors, spacing, components |

## Critical Dependencies & Versions
- **React 19.1.1** - Latest with new compiler not enabled
- **Express 4.18.2** - Lightweight HTTP server
- **Vite 7.1.7** - Fast build tool with HMR
- **Tailwind 4.1.15** - Utility CSS framework
- **TypeScript 5.2.2+** - Strict type checking

## Common Gotchas
1. **API Proxy Only in Dev**: The Vite proxy at `/api` only works in dev mode (`npm run dev`). Production requires reverse proxy (nginx) or CORS-enabled API.
2. **Port Conflicts**: Backend defaults to 3001, frontend to 5173. Env vars override (`PORT` for backend).
3. **Docker Image Tags**: Images pulled from GHCR must exist; `docker-compose` fails silently if tags don't match.
4. **Frontend Build Artifacts**: Build output in `frontend/dist/` is required by nginx container; stale builds cause blank page.
