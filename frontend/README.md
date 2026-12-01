# Sift Frontend

A fast, responsive, and minimalist web search interface for the **Sift** search engine, built with **React 19**, **TypeScript**, and **Vite 8**.

---

## Overview

The Sift frontend connects to the FastAPI search backend to render hybrid search results alongside grounded **Sift AI Overviews**. It features a dual-mode interface (centered hero homepage transitioning into a sticky results masthead), client-side query term highlighting, smart breadcrumb URL parsing, domain favicon fetching, skeleton loading states, race-condition-safe request dispatching, pagination, search latency display, and dedicated recovery screens for rate limits and service outages.

---

## Features

- **Dual-State Interface**: Clean, centered hero landing view that transitions into a sticky top masthead with results upon search submission.
- **Live AI Overview & Citations**: Calls `GET /overview?q={query}` on the first page of results, renders Markdown responses via `react-markdown`, displays a `Sources` pill with stacked domain favicons, and opens an accessible `<dialog>` modal listing all cited sources. Handles 15-second timeouts, request cancellation, insufficient-evidence notices, and 429/error states gracefully.
- **Hybrid Search Results**: Renders the backend's single ranked list produced by fusing BM25 keyword retrieval with semantic vector retrieval.
- **Client-Side Query Parsing & Highlighting**: Extracts quoted phrases, normal terms, and `intitle:` operators to highlight matching text in result titles and snippets using `<mark>`.
- **Search Execution Latency**: Displays backend query performance metrics (`About X results (0.02 seconds) for "query"`).
- **Pagination**: Multi-page browsing via `<Pagination />` featuring Previous/Next navigation, active page indicators (`aria-current="page"`), and smooth scroll-to-top on page transitions.
- **Dedicated Error Resilience & Rate Limit Recovery**:
  - **429 Rate Limiting**: Intercepts HTTP 429 responses on `/search`, extracts `Retry-After` headers, and renders `<TooManyRequests />` with a live countdown timer and retry mechanism.
  - **503 / Network Outage Handling**: Renders `<ServiceUnavailable />` when the backend database or search index is unreachable, with retry and home navigation triggers.
- **Client-Side SPA Routing**: Built on **React Router 7** with routes for `/` (home), `/search` (results view), `/about`, `/privacy`, `/terms`, and wildcard 404 (`<NotFound />`).
- **URL & Breadcrumb Parsing**: Parses result URLs to extract clean hostnames and path breadcrumbs.
- **Race Condition Prevention**: Uses monotonic request IDs (`requestId.current`) in `App.tsx` and `AbortController` in `AIOverview.tsx` to discard outdated responses when rapid queries or page changes occur.
- **Modular Component CSS**: Component-scoped and page-scoped stylesheets located in `src/styles/`.
- **Accessible & Semantic UX**: Includes ARIA attributes (`role="search"`, `aria-busy`, `aria-live="polite"`, `aria-label`), animated skeleton placeholders during loading, and dynamic document titles (`{query} - Sift Search`).

---

## Request Flow

```mermaid
flowchart LR
  Input[Search bar] --> URL[URL query state]
  URL --> App[App request state machine]
  App --> SearchAPI[GET /search]
  SearchAPI --> Hybrid[Backend hybrid retrieval\nBM25 + semantic + RRF]
  Hybrid --> Results[SearchResults]
  Results --> Items[Highlighted result items]
  Results --> Pages[Pagination]
  Results -- Page 1 --> OverviewAPI[GET /overview]
  OverviewAPI --> Overview[AiOverview + Sources dialog]
```

The frontend does not choose between keyword and semantic results; that ranking happens in the backend. On page 1 of results, `SearchResults` mounts `AiOverview` independently so overview generation does not block organic search results.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| **[React 19](https://react.dev/)** | Core UI component library |
| **[React Router 7](https://reactrouter.com/)** | Client-side routing, URL state synchronization, and page navigation |
| **[react-markdown](https://github.com/remarkjs/react-markdown)** | Renders Markdown-formatted AI Overview responses |
| **[TypeScript](https://www.typescriptlang.org/)** | Static type checking |
| **[Vite 8](https://vite.dev/)** | Build tool and local dev server |
| **[Docker](https://www.docker.com/)** | Containerized dev environment using `node:22-alpine` |
| **[Oxlint](https://oxc.rs/)** | Fast JavaScript/TypeScript linter |
| **Vanilla CSS** | Component-scoped stylesheets and custom design system |

---

## Directory Structure

```text
frontend/
├── public/                 Static public assets (favicon.svg, icons.svg, sift-search-logo.png)
├── src/
│   ├── assets/             Frontend assets
│   ├── components/         Reusable React components
│   │   ├── AIOverview.tsx         AI Overview fetcher, Markdown renderer, and Sources modal
│   │   ├── Pagination.tsx         Multi-page navigation controls and ellipsis logic
│   │   ├── SearchBar.tsx          Search input form with SVG search icon
│   │   ├── SearchResultItem.tsx   Individual result card with favicon, title, snippet, and highlights
│   │   └── SearchResults.tsx      Results list container, AI Overview host, pagination, and skeleton loader
│   ├── pages/              Full-page informational and error screens
│   │   ├── about.tsx              About page
│   │   ├── not-found.tsx          404 not found page
│   │   ├── privacy.tsx            Privacy policy page
│   │   ├── service-unavailable.tsx 503 Service unavailable screen with retry
│   │   ├── terms.tsx              Terms of service page
│   │   └── too-many-requests.tsx  429 Too many requests screen with countdown timer
│   ├── styles/             Component-scoped and page-scoped stylesheets
│   │   ├── AIOverview.css          AI Overview loading, Markdown, Sources dialog, and error states
│   │   ├── about.css              About page styling
│   │   ├── not-found.css          404 page styling
│   │   ├── Pagination.css         Pagination bar and button styles
│   │   ├── privacy.css            Privacy policy styling
│   │   ├── SearchBar.css          Search input and icon styles
│   │   ├── SearchResultItem.css   Result item, favicon, snippet, and highlight mark styles
│   │   ├── SearchResults.css      Result list layout, summary, and notice styles
│   │   ├── service-unavailable.css 503 error page styling
│   │   ├── terms.css              Terms page styling
│   │   └── too-many-requests.css  429 rate limit error page styling
│   ├── lib/                Utility and helper functions
│   │   ├── api.ts                 Backend API client (`searchSift`, `getAIOverview`, `ApiError`)
│   │   └── query.ts               Query parser, regex escaping, and URL segment splitter
│   ├── types/              TypeScript definitions
│   │   ├── ai-overview.ts         AI Overview response, status, and source types
│   │   └── search.ts              Data types for search API response, results, and parsed queries
│   ├── App.css             Application layout and hero-to-results masthead transitions
│   ├── App.tsx             Main application container, pagination state, and search state machine
│   ├── font.css            Font definitions and imports
│   ├── index.css           Global resets and base styles
│   └── main.tsx            React entry point with React Router DOM configuration
├── .dockerignore           Docker build ignore rules
├── Dockerfile              Node/Vite development container definition
├── .env                    Environment configuration
├── .oxlintrc.json          Oxlint linter configuration
├── index.html              HTML entry point template with Open Graph metadata
├── package.json            Dependencies and scripts
├── tsconfig.json           Root TypeScript configuration
├── vercel.json             Vercel SPA fallback and API proxy rewrite rules
└── vite.config.ts          Vite build configuration
```

---

## Getting Started

You can run the frontend using **Docker** or directly with **Node.js & npm**.

---

### Option A: Running with Docker

#### 1. Via Root Docker Compose (Full Stack)

From the project root directory, you can start the frontend alongside the backend and database services:

```bash
# Start the frontend and its dependencies (backend, mongodb, redis)
docker compose up frontend

# Or run in detached mode
docker compose up -d frontend
```

#### 2. Standalone Frontend Container

To build and run the frontend container independently:

```bash
cd frontend

# Build image
docker build -t sift-frontend .

# Run container (pointing VITE_API_URL to your running backend)
docker run -p 5173:5173 -e VITE_API_URL=http://localhost:8000 sift-frontend
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

### Option B: Local Development (Node.js & npm)

#### Prerequisites

- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **Sift API**: Running locally at `http://localhost:8000` (see root [README.md](../README.md))

#### 1. Install Dependencies

Navigate into the `frontend` folder and install packages:

```bash
cd frontend
npm install
```

#### 2. Configure Environment Variables

The frontend reads configuration from `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

> **Note**: Ensure the Sift FastAPI server is running with CORS enabled for `http://localhost:5173` and `http://127.0.0.1:5173` (configured by default in `app.py`).

#### 3. Start the Development Server

```bash
npm run dev
```

The application will be available at **[http://localhost:5173](http://localhost:5173)**.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite development server with Hot Module Replacement (HMR). |
| `npm run build` | Type-checks with `tsc -b` and compiles the production bundle into `dist/`. |
| `npm run preview` | Locally serves the production build for testing. |
| `npm run lint` | Runs `oxlint` to lint TypeScript and TSX files. |

---

## API & Data Models

The frontend communicates with two Sift API endpoints:
- `GET /search?q={query}&page={page}` (`searchSift`)
- `GET /overview?q={query}` (`getAIOverview`)

### `SearchResult`
```typescript
export type SearchResult = {
  title: string
  url: string
  snippet: string
  score: number
}
```

### `SearchResponse`
```typescript
export type SearchResponse = {
  query: string
  count: number
  total: number
  page: number
  page_size: number
  time_taken?: number
  results: SearchResult[]
}
```

### `AIOverviewResponse`
```typescript
export interface OverviewSource {
  title: string
  url: string
}

export type OverviewStatus =
  | 'GENERATED_SUCCESSFULLY'
  | 'NOT_GENERATED_DUE_TO_INSUFFICIENT_EVIDENCE'
  | 'NOT_GENERATED_DUE_TO_LLM_ERROR'
  | 'NOT_GENERATED_DUE_TO_EMPTY_QUERY'
  | 'NOT_GENERATED_DUE_TO_RETRIEVAL_ERROR'

export interface AIOverviewResponse {
  status: OverviewStatus
  reason: string | null
  overview: string | null
  sources: OverviewSource[]
}
```

### `ApiError`
Custom error structure used by `searchSift` and `getAIOverview` to carry HTTP status and rate-limiting metadata:
```typescript
export class ApiError extends Error {
  status: number
  retryAfter?: number
}
```

### `Status`
Tracks the search UI state lifecycle:
- `'idle'`: Initial state showing the centered home hero view.
- `'loading'`: A query or page transition has been dispatched; displays `<SkeletonList />`.
- `'done'`: Response received; displays result count, query latency (`time_taken`), `<SearchResultItem />` list, and `<Pagination />`.
- `'error'`: An error occurred; triggers `<TooManyRequests />` for HTTP 429 or `<ServiceUnavailable />` for HTTP 503 / network failures.

---

## Supported Query Operators in UI

The client-side parser in `src/lib/query.ts` recognizes standard Sift operators to compute highlighting terms and filter tokens:

| Operator | Syntax Example | Client Handling |
|---|---|---|
| **Phrases** | `"machine learning"` | Extracted as exact phrase token for snippet & title highlighting |
| **Exclusions** | `-spam` | Filtered out of highlight targets |
| **Title match** | `intitle:python` | Extracted as priority highlight term |
| **URL match** | `inurl:wiki` | Passed to backend search engine |
| **Domain filter** | `site:github.com` | Passed to backend search engine |
| **Related terms** | `related:search` | Passed to backend search engine |
