# Sift

Sift is a modular, full-stack search engine built with Python, FastAPI, React 19, MongoDB, and Redis. It crawls web pages with `robots.txt` compliance, stores both positional keyword and vector indexes, combines BM25 and semantic retrieval into one ranked result set, and serves grounded AI Overviews via Groq.

---

## Features

- **Web Crawling & Discovery**: Breadth-first crawler with `robots.txt` adherence (`urllib.robotparser`), URL normalization, tracking-parameter removal, retries, redirect/canonical reconciliation, and SHA-256 content-hash deduplication.
- **Inverted Index with Positional Data**: Stores term frequencies, document frequencies, and word position lists (`positions`) in MongoDB to enable exact phrase search and proximity checks.
- **BM25 Ranking Algorithm with Proximity Scoring**: Probabilistic relevance scoring with configurable parameters ($k_1 = 1.2, b = 0.75$), document length normalization, cached inverse document frequencies (IDF), and sliding-window term proximity bonuses (`proximity_weight = 2.0`).
- **Hybrid Retrieval**: The live `/search` path combines BM25 keyword results with semantic vector retrieval using reciprocal-rank fusion (RRF, $k = 60$), applying query operators and phrase verification to both candidate sets.
- **Semantic Indexing**: Each page is split into 256-token chunks with a 40-token overlap (`RecursiveCharacterTextSplitter`), embedded with `intfloat/multilingual-e5-small` through `SentenceTransformer`, and stored in MongoDB for `$vectorSearch`.
- **Grounded AI Overviews (`GET /overview`)**: Retrieves semantic chunks, verifies each chunk against indexed `Page` documents in MongoDB, deduplicates and token-budgets context (`ContextBuilder`, max 3,000 tokens), evaluates evidence sufficiency, applies an evidence-only prompt, and generates concise Markdown overviews with source citations through Groq (`AsyncGroq`).
- **Redis Result Caching & Rate Limiting**:
  - **Search Cache**: Caches search responses in Redis keyed by query hash, index version, BM25 parameters ($k_1, b$), and proximity weight.
  - **AI Overview Cache**: Caches successful AI Overview responses in Redis keyed by normalized query hash, `vector_index_version`, `model_version`, and `prompt_version` (configurable TTL via `OVERVIEW_CACHE_TTL`, default `3600`s).
  - **Distributed Rate Limiting**: Token-bucket rate limiter (`RedisRateLimiter`) powered by atomic Lua scripts with per-IP tracking, `429 Too Many Requests` responses (`Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining` headers), and fail-open resilience when Redis is unavailable. Separate limits protect `/search` (60 tokens, 1/s refill) and `/overview` (10 tokens, 1/6s refill).
- **Search Latency & Performance Metrics**: Real-time server-side timing using `time.perf_counter()` (`time_taken`), returned in `/search` responses and displayed in the UI.
- **Advanced Query Operators**:
  - Required terms (`+python`) and excluded terms (`-java`)
  - Exact phrase matching (`"machine learning"`)
  - Domain filtering (`site:wikipedia.org`)
  - Title filtering (`intitle:python`)
  - URL filtering (`inurl:wiki`)
  - Related term matching (`related:search`)
- **Server-Side & Client-Side Pagination**: Full pagination support through `page` and `page_size` query parameters on `/search`, paired with a React pagination component.
- **Unified Indexing Pipeline & Integrity Tools**: `PageIndexingPipeline` coordinates BM25 and vector chunk indexing with `chunk_content_hash` tracking for incremental chunk backfills, alongside `src/index_integrity.py` for auditing and repairing index statistics.
- **Docker & Docker Compose Containerization**: Multi-service container setup (`Dockerfile`, `frontend/Dockerfile`, `docker-compose.yaml`) coordinating MongoDB 8.0, Redis 7 Alpine, the FastAPI backend, and the React frontend.
- **Modern React Web Frontend**: Responsive search UI built with React 19, TypeScript, Vite 8, and React Router 7 in [`frontend/`](frontend/), featuring live AI Overviews with source citations, query term highlighting, breadcrumbs, favicons, and dedicated 429/503 recovery screens.
- **Interactive Terminal CLI**: Built with `rich` in `main.py` for crawling, chunk backfilling, full reindexing (`--refresh`, `--no-crawl`, `--reindex`), and interactive terminal search.

---

## Architecture

Sift builds two indexes ahead of time and consults both for every search. Keyword and semantic rankings are fused after query operators and phrase checks have been applied.

```mermaid
flowchart TB
  subgraph Indexing[Offline indexing]
    Seeds[Seed URLs] --> Crawl[SiftBot crawl\nrobots, canonical URLs, retries]
    Crawl --> Parse[HTML parser\nclean text + metadata]
    Parse --> Pages[(MongoDB pages\ncontent hash)]
    Pages --> Keyword[Tokenizer + Porter stemmer]
    Keyword --> Inverted[(Term documents\ntf, df, positions)]
    Pages --> Chunk[Chunker\n256 tokens / 40 overlap]
    Chunk --> Embed[Multilingual E5 embeddings]
    Embed --> Vectors[(MongoDB chunks\nvector index)]
  end

  subgraph Search[Live search: GET /search]
    Query[Query] --> Parser[Parse operators, phrases and terms]
    Parser --> BM25[Keyword retrieval + BM25\nproximity bonus]
    Inverted -. postings .-> BM25
    Parser --> Semantic[Semantic retrieval]
    Vectors -. vector search .-> Semantic
    BM25 --> RRF[Reciprocal-rank fusion]
    Semantic --> RRF
    RRF --> Snippets[Snippet generation]
    Snippets --> Cache[(Redis search cache)]
    Cache --> Response[Paginated API response]
  end
```

### AI Overview Pipeline (`GET /overview`)

The AI Overview endpoint reuses the semantic vector index and enforces evidence grounding before calling Groq:

```mermaid
flowchart LR
  Query[Query] --> CacheCheck{Redis overview\ncache hit?}
  CacheCheck -- Yes --> ReturnCached[Return cached AIOverviewResponse]
  CacheCheck -- No --> Retrieve[Vector chunk retrieval\nlimit 50]
  Retrieve --> Verify[Resolve chunks to MongoDB pages]
  Verify --> Context[Deduplicate + token budget\nmax 3000 tokens]
  Context --> Evaluate[Evaluate evidence sufficiency]
  Evaluate -- Insufficient --> NoGen[Return status + reason]
  Evaluate -- Sufficient --> Prompt[Evidence-only prompt]
  Prompt --> Groq[Groq AsyncGroq generation]
  Groq --> CacheSet[Cache in Redis + return overview & sources]
```

---

## Project Structure

```text
Sift/
├── .dockerignore              Root Docker build ignore rules
├── Dockerfile                 Backend Python/FastAPI container definition (python:3.14-slim)
├── docker-compose.yaml        Multi-container orchestration (MongoDB, Redis, Backend, Frontend)
├── app.py                     FastAPI server entry point and lifespan manager
├── main.py                    CLI entry point for crawling, indexing, backfill, and interactive search
├── pyproject.toml             Python package configuration and dependencies
├── pyrefly.toml               Pyrefly type-checker configuration
├── data/                      Seed data and crawl inputs
│   └── seed_urls.txt          Seed URL corpus for crawling
├── src/
│   ├── api/                   FastAPI web package
│   │   ├── routes.py          HTTP route definitions (/search and /overview)
│   │   └── schemas.py         Pydantic response schemas (SearchResponse, AIOverviewResponse)
│   ├── ai_overview/           Grounded RAG pipeline for AI Overviews
│   │   ├── citations.py       Extracts unique source titles and URLs from context
│   │   ├── context.py         Deduplicates chunks and enforces a 3,000-token context budget
│   │   ├── evaluator.py       Validates chunk usability and similarity score sufficiency
│   │   ├── llm.py             Groq AsyncGroq client and generation wrapper
│   │   ├── prompt.py          Evidence-only system and user prompt builder
│   │   ├── retriever.py       Retrieves vector chunks and resolves them to MongoDB Page docs
│   │   └── service.py         AIOverviewService orchestrating cache, retrieval, eval, and LLM
│   ├── cache/                 Redis connection and caching package
│   │   ├── redis_manager.py   Async Redis connection manager (SSL-enabled)
│   │   ├── search_cache.py    Search result caching and cache-key generation
│   │   └── overview_cache.py  AI Overview caching and versioned cache-key generation
│   ├── embeddings/            Text chunking and vector embedding generation
│   │   ├── chunker.py         Sliding-window text chunker (256 tokens, 40 overlap)
│   │   ├── model.py           SentenceTransformer (intfloat/multilingual-e5-small) wrapper
│   │   ├── generator.py       Batch embedding generator
│   │   └── processor.py       Page chunking and embedding persistence pipeline
│   ├── rate_limit/            Distributed rate limiting package
│   │   └── ratelimiter.py     Redis Lua-based token-bucket rate limiter
│   ├── retrieval/             Retrieval & ranking pipelines
│   │   ├── keyword.py         BM25 keyword search orchestration
│   │   ├── semantic.py        Vector similarity search via VectorDB
│   │   ├── fusion.py          Reciprocal-rank fusion (RRF)
│   │   └── hybrid.py          Combined keyword + semantic retrieval with operator & phrase checks
│   ├── crawler.py             Web crawler, robots.txt handler, and seed processor
│   ├── document_parser.py     HTML parsing and SHA-256 content hashing
│   ├── indexer.py             Inverted-index builder and delta updater
│   ├── indexing_pipeline.py   Unified BM25 + vector indexing pipeline (PageIndexingPipeline)
│   ├── index_integrity.py     Index health auditing and automated repair
│   ├── query_parser.py        Search syntax parser for terms, phrases, and operators
│   ├── ranker.py              BM25 scoring, term proximity bonus, and IDF cache
│   ├── results.py             Context-aware snippet extraction and terminal highlighting
│   ├── retriever.py           Posting retrieval, operator filtering, and phrase verification
│   ├── search.py              End-to-end query execution pipeline
│   ├── stemmer.py             Porter stemmer integration
│   └── tokenizer.py           Regex-based tokenization and normalization
├── schemas/                   Beanie document models (MongoDB ODM)
│   ├── chunk.py               Stored text chunks and dense embeddings
│   ├── page.py                Page document schema (title, clean text, content & chunk hashes)
│   └── search_index.py        TermDocument, Posting, and IndexStats schemas
├── storage/
│   ├── mongodb.py             MongoDB connection lifecycle and Beanie initialization
│   └── vectordb.py            MongoDB $vectorSearch client and chunk storage operations
└── frontend/                  React 19 + TypeScript + Vite 8 web interface
    ├── Dockerfile             Frontend Node/Vite development container definition
    ├── vercel.json            Vercel SPA & API rewrite configuration
    ├── public/                Static assets (favicon.svg, icons.svg, sift-search-logo.png)
    ├── src/
    │   ├── components/        AIOverview, Pagination, SearchBar, SearchResultItem, SearchResults
    │   ├── pages/             About, NotFound, Privacy, ServiceUnavailable, Terms, TooManyRequests
    │   ├── styles/            Component and page scoped CSS files
    │   ├── lib/               API client (searchSift, getAIOverview, ApiError) and query parser
    │   ├── types/             TypeScript interfaces (SearchResponse, AIOverviewResponse)
    │   └── App.tsx            Main search interface state machine and routing layout
    ├── package.json           Frontend dependencies and build scripts
    └── README.md              Dedicated frontend documentation
```

---

## Query Syntax

Sift supports a Google-like search syntax:

| Syntax | Description | Example |
|---|---|---|
| `terms` | Standard query terms — ranked through fused BM25 and semantic retrieval | `python async web` |
| `+term` | **Required term** — document must contain this term | `+fastapi framework` |
| `-term` | **Excluded term** — documents containing this term are omitted | `python -snakes` |
| `"phrase"` | **Exact phrase** — matches words in precise sequential order | `"search engine"` |
| `site:domain` | **Domain filter** — restricts results to a specific host | `site:wikipedia.org` |
| `intitle:term` | **Title search** — term must appear in the document title | `intitle:python` |
| `inurl:term` | **URL search** — term must appear in the URL path or host | `inurl:wiki` |
| `related:term` | **Related URL filter** — requires the term in the result URL | `related:database` |

*Operators can be combined freely, for example: `intitle:python "web framework" -flask site:wikipedia.org`.*

---

## Getting Started

You can run Sift using **Docker Compose** or set up the components **manually for local development**.

---

### Option A: Quick Start with Docker Compose

Docker Compose orchestrates the four-service Sift stack:

| Service | Image / Build | Port | Description |
|---|---|---|---|
| `mongodb` | `mongo:8.0` | `27017:27017` | Document database with healthcheck and persistent volume `mongodb_data` |
| `redis` | `redis:7-alpine` | `6379:6379` | In-memory cache and rate-limit store with healthcheck |
| `backend` | `./Dockerfile` (`python:3.14-slim`) | `8000:8000` | FastAPI application with Beanie ODM, vector search, and Groq client |
| `frontend` | `./frontend/Dockerfile` (`node:22-alpine`) | `5173:5173` | React 19 + Vite web interface bound to `0.0.0.0` |

#### 1. Configure Environment

Create a `.env` file in the repository root:

```env
MONGO_URI=mongodb://localhost:27017/sift
DATABASE_NAME=sift
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
PORT=8000
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
OVERVIEW_CACHE_TTL=3600
```

> **Note:** `GROQ_API_KEY` and `GROQ_MODEL` are required on startup because `src/ai_overview/llm.py` initializes the `AsyncGroq` client when the API routes are imported. When running inside Docker Compose, `backend` automatically overrides `MONGO_URI` (`mongodb://mongodb:27017/sift`) and `REDIS_HOST` (`redis`). Note also that `RedisManager` connects with `ssl=True` by default for managed/TLS Redis deployments.

#### 2. Build and Start the Stack

```bash
docker compose up --build
```

Or run in detached mode in the background:

```bash
docker compose up -d --build
```

#### 3. Access Services

- **Web Search Interface**: [http://localhost:5173](http://localhost:5173)
- **FastAPI REST API**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Alternative ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

#### 4. Run Crawler & CLI inside Docker

To crawl new seed pages, backfill missing vectors, and open the interactive search shell:

```bash
docker compose exec backend python main.py
```

Additional CLI flags:

- `docker compose exec backend python main.py --refresh` — Re-crawl and re-index all seed URLs.
- `docker compose exec backend python main.py --no-crawl` — Skip crawling and use the existing index as-is.
- `docker compose exec backend python main.py --reindex` — Force BM25 and vector reindexing for every stored `Page` without crawling.

#### 5. Stop the Stack

```bash
docker compose down
```

To stop containers and also delete the persistent MongoDB data volume:

```bash
docker compose down -v
```

---

### Option B: Local Development (Without Docker)

#### Prerequisites

- **Python**: 3.11 or newer
- **MongoDB**: Atlas or local MongoDB with `$vectorSearch` (`vector_index` on the `chunks` collection)
- **Redis**: 7.0+ (or managed Redis with TLS)
- **Node.js**: 18+ and npm (for running the React frontend)
- **Groq API Key**: Required for AI Overview generation

#### 1. Clone Repository & Setup Virtual Environment

```bash
git clone https://github.com/thaseenabbut/Sift.git
cd Sift
python3 -m venv .venv
source .venv/bin/activate
```

#### 2. Install Python Dependencies

Install Sift in editable mode with test dependencies:

```bash
pip install -e ".[test]"
```

*Note: Sift automatically downloads required NLTK tokenizers upon first run, and `SentenceTransformer` downloads `intfloat/multilingual-e5-small` on first embedding use.*

#### 3. Configure Environment Variables

Create a `.env` file in the repository root with your MongoDB, Redis, and Groq credentials (see the `.env` template above).

#### 4. Run the Crawler & CLI

To crawl seed pages, build both indexes, backfill any missing vector chunks, and launch the interactive terminal search shell:

```bash
python main.py
```

Available flags:

- `python main.py --refresh` — Re-crawl and re-index existing seed URLs.
- `python main.py --no-crawl` — Skip crawling and query the existing index directly.
- `python main.py --reindex` — Force full BM25 and vector reindexing of all stored pages without crawling.

Type `exit`, `quit`, or press `Ctrl-C` to exit the CLI loop.

#### 5. Run the FastAPI REST Server

Start the API server on port `8000`:

```bash
uvicorn app:app --reload
```

*(Running `python app.py` directly listens on `0.0.0.0` using the `PORT` environment variable, defaulting to `8080`.)*

- **API Base**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Alternative ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

#### 6. Run the React Frontend Web UI

In a separate terminal window:

```bash
cd frontend
npm install
npm run dev
```

Open your browser to **[http://localhost:5173](http://localhost:5173)** to access the web search interface. See [`frontend/README.md`](frontend/README.md) for full frontend documentation.

---

## REST API Reference

### `GET /search`

Searches the indexed corpus through hybrid BM25 and semantic retrieval, operator filtering, reciprocal-rank fusion, and server-side pagination.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `q` | `string` | **Yes** | — | Search query string (minimum length 1) |
| `page` | `integer` | No | `1` | Page number to retrieve ($\ge 1$) |
| `page_size` | `integer` | No | `10` | Maximum results per page ($1 \le \text{page\_size} \le 100$) |

#### Example Request

```http
GET /search?q=python+programming&page=1&page_size=10 HTTP/1.1
Host: 127.0.0.1:8000
```

#### Example Response (`200 OK`)

```json
{
  "query": "python programming",
  "count": 2,
  "total": 2,
  "page": 1,
  "page_size": 10,
  "time_taken": 0.023,
  "results": [
    {
      "title": "Python (programming language) - Wikipedia",
      "url": "https://en.wikipedia.org/wiki/Python_(programming_language)",
      "snippet": "Python is a high-level, general-purpose programming language. Its design philosophy emphasizes code readability...",
      "score": 0.0328
    },
    {
      "title": "Programming language - Wikipedia",
      "url": "https://en.wikipedia.org/wiki/Programming_language",
      "snippet": "A programming language is a system of notation for writing computer programs...",
      "score": 0.0161
    }
  ]
}
```

#### Error Responses

| Status Code | Reason | Detail |
|---|---|---|
| `400 Bad Request` | Empty query after trimming | `"Search query cannot be empty."` |
| `422 Unprocessable Entity` | Parameter validation failure | Query missing, `page < 1`, or `page_size` out of bounds |
| `429 Too Many Requests` | Token bucket rate limit exceeded (60 req burst, 1 req/s) | `"Too many requests. Please try again later."` (includes `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`) |
| `503 Service Unavailable` | DB connection failure or missing index | `"Search service is temporarily unavailable."` / `"Search index is not available."` |
| `500 Internal Server Error` | Unexpected processing error | `"An unexpected error occurred while searching."` |

---

### `GET /overview`

Generates a grounded AI Overview for the query using semantic chunk retrieval, evidence evaluation, and Groq LLM generation, with Redis caching.

#### Query Parameters

| Parameter | Type | Required | Default | Description |
|---|---|---|---|---|
| `q` | `string` | **Yes** | — | Search query string (minimum length 1) |

#### Example Request

```http
GET /overview?q=python+programming HTTP/1.1
Host: 127.0.0.1:8000
```

#### Example Response (`200 OK`)

```json
{
  "status": "GENERATED_SUCCESSFULLY",
  "reason": null,
  "overview": "**Python** is a high-level, general-purpose programming language...",
  "sources": [
    {
      "title": "Python (programming language) - Wikipedia",
      "url": "https://en.wikipedia.org/wiki/Python_(programming_language)"
    }
  ]
}
```

Possible `status` values:
- `GENERATED_SUCCESSFULLY`
- `NOT_GENERATED_DUE_TO_INSUFFICIENT_EVIDENCE`
- `NOT_GENERATED_DUE_TO_LLM_ERROR`
- `NOT_GENERATED_DUE_TO_EMPTY_QUERY`
- `NOT_GENERATED_DUE_TO_RETRIEVAL_ERROR`

#### Error Responses

| Status Code | Reason | Detail |
|---|---|---|
| `422 Unprocessable Entity` | Missing or empty `q` parameter | FastAPI validation error |
| `429 Too Many Requests` | Overview rate limit exceeded (10 req burst, 1 req/6s) | `"Too many requests. Please try again later."` (includes `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`) |
| `500 Internal Server Error` | Unexpected overview service failure | `"AI Overview service is temporarily unavailable."` |

---

## License

Sift is open-source software licensed under the [MIT License](LICENSE).
