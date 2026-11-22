# 🚀 DynamicProLearn

<div align="center">

![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-19-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-2022-CC2927?style=for-the-badge&logo=microsoft-sql-server&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![JWT Bearer](https://img.shields.io/badge/Auth-Silent_Refresh_&_ErpSso_JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Qdrant](https://img.shields.io/badge/Vector_DB-Qdrant-DC2626?style=for-the-badge&logo=qdrant&logoColor=white)
![Gemini 3.5](https://img.shields.io/badge/AI_Engine-Gemini_3.5_Flash_Lite-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Clean Architecture](https://img.shields.io/badge/Architecture-Clean_Architecture-brightgreen?style=for-the-badge)

</div>

> **DynamicProLearn** is an enterprise-grade, full-stack Learning Management System (LMS) and Unified ERP Copilot host platform purpose-built for complex ERP software onboarding, cross-department employee skill tracks, structured QA evaluations, and real-time context-aware AI assistance.

---

## ✨ Key Features

### 🎭 1. Role-Based Portals & Workflows

- **Admin Portal:** Comprehensive curriculum authoring (Modules → Units → Lessons), cross-company department management, employee track assignments, and live progress analytics.
- **Student (Employee) Portal:** Assigned learning tracks, interactive video player with deep-linking, automatic progress logging, AI-generated practice quizzes, and lesson summaries.
- **Tester Portal:** ERP version matrix evaluation, version-specific module testing assignments, and standardized QA feedback submissions (Pass, Fail, Regression, UI Glitch).

### 🤖 2. Unified General Chat, LMS RAG & Copilot Widget (`<lms-ai-copilot>`)

- **Unified Streaming Agent (`POST /v1/erp/chat/stream`):** Combines natural Egyptian/MSA Arabic general conversation, Hybrid LMS RAG (`BGE-M3` + `BM25` + `miniReranker_arabic_v1` ONNX + Gemini 3.5 Flash-Lite), and instant ERP navigation in a single cohesive chat stream.
- **Egyptian Arabic Voice Input (`ar-EG`):** Built-in Web Speech API microphone capture with auto-submit on final transcript (`0f471dc`).
- **Starter Prompts & Live Tool Status Badges:** Clean initial prompt chips paired with real-time tool execution indicators (`search_lms_lessons`, `navigate_erp_screen`), Answer Provenance & Latency badges (`⚡ Instant Cache` vs `🧠 Live LLM`), and No-MCP honesty status banner until `MCP_ENABLED=True`.
- **Deferred Citation Integrity & Interactive Video Seek:** Timestamp links (`[1] (01:23)`) jump directly to video moments when retrieved from LMS lessons, while outer/inner negative RAG answers automatically suppress misleading citation cards.
- **Retried Turn Append & Post-Render Focus:** Retrying any earlier turn appends a fresh request/response pair at the bottom of the thread and smoothly focuses the viewport on the newly streamed reply (`2c7096c`).
- **Feedback, Retry & Bounded Readiness Guard:** Thumbs up/down rating with structured diagnostics (`POST /v1/search/feedback`), bounded readiness polling (`GET /v1/ready`, max 5 checks with manual reconnect), and draggable UI container (`@angular/cdk/drag-drop`).

### 🧭 3. Universal 821-Screen ERP Bridge Navigator (`window.DynamicERP` v2.5.0)

- **Primary Catalog First (`nav-candidate-scanner.ts`):** Reads `bridge.listScreens()` before DOM nodes, ranking primary operational modules (`العملاء و المبيعات`, `الموردين و المشتريات`, `الحسابات العامه`, `المخازن`, `المرتبات`, `التصنيع`) ahead of secondary duplicates and skipping `.dp-hdr__tab` open header tabs so active tabs (like `Sales Types`) never shadow numeric `pageId` entries (`244`, `289`).
- **Synthetic Placeholder Rejection & Forced Dispatch:** Ignores post-refresh `screen-<id>` placeholders lacking a real screen title and passes `force=true` on chat navigation actions and disambiguation chip clicks (`ask`) so host `DynamicERP.navigateToScreen` always executes reliably (`9cdf32d`).
- **Interactive Ambiguity Chips:** Generic multi-screen requests (e.g., `عايز افتح شاشة الفواتير` or `افتح شاشة الاذون`) surface clean choice buttons directly in chat without blind guessing.

### 🛡️ 4. Phase 0 ERP SSO Isolation & Hardened Security

- **Isolated `ErpSsoSettings` Token Validation:** Dedicated `Issuer="ERPSystemAPI"`, `Audience="DynamicProLearn"`, strict 5-minute max lifetime, and cryptographic configuration (`UserSecretsId` + zero hardcoded Compose secrets).
- **One-Time `jti` Replay Protection:** `TokenService.cs` enforces single-use `jti` tracking via `IMemoryCache` across `/api/Auth/erp-login` and `sso-token` element handoffs (`AllowLegacyErpLogin=false` ready for production cutover).
- **Automated Security Test Project:** Verified by `tests/LearnDynamicPro.SecurityTests` (`9 / 9 Passed` in `dotnet test LearnDynamicPro.sln`).

### 🔌 5. Slim Dual-IIFE Web Component Bundle (`676.3 KB`)

- **Isolated-Scope Distribution:** `npm run build:element` compiles `<lms-ai-copilot>` into a self-contained Dual-IIFE bundle at `learn-dynamic-pro-ui/public/lms-copilot.bundle.js` (**`676.3 KB`** raw / `164.28 KB` transfer — down from `829.3 KB` after stripping duplicate `zone.js`, `Router`, and archiving legacy DOM/v250 form-fill UI in `13c900f`).
- **Headless & Inline Embedding (`hide-header`, `inline`, `sso-token`, `erp-key`):** Embeds seamlessly inside host ERP drawers/modals without global scope collisions or route hijacking, and supports first-click lazy loading (`0ms` ERP boot overhead).

### 📦 6. Archived Purchases v2.5.0 DOM Driver -> Transition to MCP Option B-Lite

- **Waves 1–3 Complete & Preserved:** Strict Arabic Entity Resolver + Safe Header Executor (`POSetting -> CurrancyID -> SupplierID -> StoreID -> ProjectID -> SafeAccounId` + `POPaidCurrancy` settlement) were verified live (`POID 13777–13780`) and cleanly archived in `13c900f` as the architecture advances toward **Dynamic Pro `.NET 9` Streamable HTTP MCP** (read-only/knowledge/reporting with explicit user confirmation on writes).

### 🧭 7. Hierarchical Dynamic Co-Pilot Top Filters

- **Scoped Knowledge Queries:** Segmented scope switching (Current Lesson, Current Module, All Assigned Tracks), cascading dropdowns (`Module → Unit → Lesson`), and level/type chips backed by single-query EF Core SQL projection (`GET /api/student/copilot-filters`, `< 35ms`).

### 🔄 8. Auth, Service Tokens & Video AI Ingestion Lifecycle

- **Silent Token Refresh:** Dual-token JWT model (60-minute access + 7-day refresh via `POST /api/Auth/refresh-token`) trapping `401` across HTTP and SSE streams in `< 120ms`.
- **Fresh Service-to-Service JWT & HMAC-SHA256 Webhooks:** `ITokenService.GenerateServiceCallToken` eliminates ClockSkew mismatches; outbound ingestion webhooks carry `X-Webhook-Signature: sha256=<hash>`.
- **5-State Ingestion State Machine & PORE:** Manages `None → Queued → Processing → Completed / Failed` with SQL Server persistence, bounded 4s admin polling, Process Once Reference Everywhere (PORE) 0ms vector linking, and asynchronous `202 Accepted` quiz/summary generation.
- **Zero-Config Multi-Stage Containerization:** Packages Angular 19 SPA static assets and ASP.NET Core 10 runtime into an unprivileged container under `< 185MB`.

---

## 🏗️ System Architecture

```mermaid
graph TD
  subgraph Presentation [Presentation Layer]
    UI(Angular 19 SPA)
    Widget(Copilot Web Component)
    FilterBar(Copilot Top Filter Bar)
    API(ASP.NET Core 10 Web API)
  end

  subgraph ExternalERP [Enterprise Host Systems]
    ERP[DynamicPro ERP Host / Window.DynamicERP v2.5]
    EmbeddedCopilot["&lt;lms-ai-copilot sso-token hide-header inline&gt;"]
    ERP --> EmbeddedCopilot
  end

  subgraph Application [Application Layer]
    CQRS(Business Services & DTOs)
    AiClient(Python AI Client)
  end

  subgraph Infrastructure [Infrastructure Layer]
    EF(EF Core DbContext)
    Auth(JWT Service - ErpSso & jti Replay Guard)
    Dispatcher(Webhook Dispatcher - HMAC SHA256)
  end

  subgraph Persistence [Databases]
    DB[(SQL Server 2022)]
    PG[(PostgreSQL 16 + Encrypted MCP OAuth)]
  end

  subgraph AIEngine [Python AI Co-Pilot Microservice]
    FastAPI(FastAPI Gateway)
    UnifiedChat(Unified Chat + 821-Screen Nav Fast-Path)
    MCPClient(Read-Only Streamable HTTP MCP Client)
    Worker(Ingestion & PORE Worker)
    Qdrant[(Qdrant Vector DB)]
    LLM(Gemini 3.5 Flash-Lite / Groq / Anthropic)
  end

  UI --> API
  EmbeddedCopilot -- "SSE POST /v1/erp/chat/stream" --> FastAPI
  EmbeddedCopilot --> API
  Widget --> FastAPI
  FilterBar --> API
  API --> CQRS
  CQRS --> EF
  CQRS --> Auth
  CQRS --> Dispatcher
  CQRS --> AiClient
  EF --> DB
  Dispatcher -- "1. Dispatch Ingest (HMAC-Signed)" --> FastAPI
  FastAPI --> UnifiedChat
  UnifiedChat --> MCPClient
  UnifiedChat --> LLM
  FastAPI --> Worker
  Worker --> Qdrant
  Worker -- "2. Webhook Callback Status" --> API
  AiClient -- "Sync REST (Fresh 5m JWT)" --> FastAPI
  FastAPI -- "RBAC Permissions & Context" --> API
  FastAPI --> PG
```

### 🔁 Asynchronous Video AI Ingestion Flow

```mermaid
sequenceDiagram
  autonumber
  actor Admin as Admin (Angular 19)
  participant API as .NET 10 Web API
  participant DB as SQL Server 2022
  participant Dispatcher as WebhookDispatcher
  participant AI as Python AI Worker (FastAPI)
  participant Qdrant as Qdrant Vector DB

  Admin->>API: PUT /api/Admin/lessons/{id} (VideoUrl)
  API->>DB: Save Lesson (AiStatus = Queued)
  API->>Dispatcher: DispatchLessonUpdatedAsync(lessonId, videoUrl)
  Dispatcher-->>AI: POST /v1/ingest (lesson_id, video_url, callback_url)
  API-->>Admin: 200 OK (AiStatus: Queued)

  loop Smart Polling (Every 4s)
    Admin->>API: GET /api/Admin/lessons/{id}
    API-->>Admin: { aiStatus: "Processing" / "Queued" }
  end

  par Asynchronous Processing
    AI->>AI: Download Audio & Transcribe (Whisper)
    AI->>AI: Chunk & Generate Embeddings (BGE-M3)
    AI->>Qdrant: Upsert Vectors with Payload Filters
  end

  AI->>API: POST /api/internal/lessons/{id}/ai-status (Completed, chunks_count)
  API->>DB: Update Lesson (AiStatus = Completed, AiChunksCount = 42)
  
  Admin->>API: GET /api/Admin/lessons/{id}
  API-->>Admin: { aiStatus: "Completed", aiChunksCount: 42 }
  Note over Admin: Polling terminates. "Generate Quiz" & "Generate Summary" enabled!
```

> 📖 **Deep Dive:** For detailed sequence diagrams, domain model diagrams, and security protocols, read the [Architecture Blueprint](docs/ARCHITECTURE.md).

---

## 🚀 Key API Endpoints

The .NET 10 Web API provides over 40+ production endpoints structured across domain controllers:

| Method | Endpoint | Auth Policy | Description |
| :------- | :--------- | :------------ | :------------ |
| `POST` | `/api/Auth/login` | Public | Standard JWT authentication returning access + refresh tokens |
| `POST` | `/api/Auth/erp-login` | Public / `ErpSso` | Deep-link SSO from external ERP systems (`ssoToken` + one-time `jti`) |
| `POST` | `/api/Auth/refresh-token` | Public | Silent renewal of expired access tokens using 7-day refresh JWT |
| `GET` | `/api/Student/copilot-filters` | `StudentOrAbove` \| `Admin` | Dynamic hierarchical content tree and metadata filters for scoped AI search (aliased for Admin) |
| `GET` | `/api/Student/modules` | `StudentOrAbove` | Retrieve assigned curriculum tracks for authenticated employee |
| `POST` | `/api/Student/lessons/{id}/complete` | `StudentOrAbove` | Toggle lesson completion status with real-time progress update |
| `GET` | `/api/Student/lessons/{id}/quiz` | `StudentOrAbove` | Retrieve interactive practice quiz questions |
| `POST` | `/api/Student/lessons/{id}/quiz/check-answer` | `StudentOrAbove` | Instant interactive grading with AI explanation disclosure |
| `POST` | `/api/Admin/lessons/{id}/generate-quiz` | `AdminOnly` | Trigger asynchronous 202 job for AI generation of multiple-choice practice quiz |
| `POST` | `/api/Admin/lessons/{id}/generate-summary` | `AdminOnly` | Trigger asynchronous 202 job for AI generation of lesson summary notes |
| `POST` | `/api/Admin/lessons/{id}/retry-ai-ingest` | `AdminOnly` | Reset failed/stalled video ingestion state and re-dispatch ingestion event |
| `POST` | `/api/Admin/ai/cache/clear` | `AdminOnly` | Purge Tier-1 Exact Cache and Tier-2 Semantic Cache in AI engine |
| `GET` | `/api/Admin/analytics/curriculum` | `AdminOnly` | Enterprise-wide curriculum engagement metrics |
| `POST` | `/api/Admin/assignments` | `AdminOnly` | Assign ERP modules to departments with level/type filters |
| `POST` | `/api/Tester/active-version` | `TesterOnly` | Switch working context between ERP release versions |
| `POST` | `/api/Tester/feedback` | `TesterOnly` | Submit structured QA evaluation report (Pass/Fail/Bug) |
| `POST` | `/api/internal/lessons/{id}/ai-status` | `ServiceToken` \| `Bearer` | Webhook callback from AI worker updating video ingestion status, chunks, or errors (HMAC signed) |
| `GET` | `/api/internal/user-permissions/{userId}` | `ServiceToken` | Internal RBAC lookup for Python AI Co-Pilot query scoping |
| `GET` | `/api/internal/lessons/{id}/full-context` | `ServiceToken` | Internal metadata injection for vector embeddings with dual-casing tenant claims |

> 📋 **Full Specification:** For all request/response schemas, DTOs, and error codes, refer to the [REST API Reference](docs/API_REFERENCE.md).

---

## 📊 Verified Performance, Footprint & Hardening

| Metric | Measured Value | Architectural Context |
| :------- | :--------------- | :---------------------- |
| **Element Bundle (`lms-copilot.bundle.js`)** | **`676.3 KB`** (`164.28 KB` transfer) | Dual-IIFE bundle trimmed from `829.3 KB` (no duplicate `zone.js`/`Router`, legacy DOM UI archived). |
| **Host ERP Boot Impact** | **`0 ms`** | Host loads bundle lazily on first copilot click. |
| **Multi-Stage App Container** | `< 185 MB` | Node build artifacts and .NET SDKs stripped; minimal ASP.NET runtime only. |
| **Stateless Auth Validation** | `< 20 ms` | Cryptographic signature + `ErpSso` one-time `jti` check via `IMemoryCache`. |
| **Silent Token Refresh** | `< 120 ms` | Non-blocking token renewal via reactive RxJS mutex interceptor. |
| **Service-to-Service JWT Minting** | `< 1 ms` | In-memory HMAC-SHA256 signature avoiding ClockSkew mismatches. |
| **821-Screen Nav Fast-Path** | `< 5 ms` RAM / `33–41 ms` tool | Deterministic catalog + lexical resolution (0 secondary LLM calls on clear/ambiguous/unknown routes). |
| **PORE Video Re-Ingestion Avoidance** | `0 ms (Instant)` | Re-uses existing vector points via metadata references, saving ~45s of Whisper transcription. |
| **Copilot Filter Tree Projection** | `< 35 ms` | Single-query EF Core SQL projection strictly scoped to student RBAC permissions. |
| **AI Exact/Semantic Cache** | `< 40 ms` | Tier-1 memory cache and Tier-2 Qdrant cosine similarity cache hits. |
| **Readiness Polling Cap** | `Max 5 checks` | Bounded polling (2.5s interval) stops network flooding when AI engine is offline. |
| **.NET Security Test Suite** | **`9 / 9 Passed`** | `LearnDynamicPro.SecurityTests` verifying `ErpSso` isolation and one-time `jti` enforcement. |

---

## 🛠️ Technology Stack

| Category | Technologies |
| :--------- | :------------- |
| **Backend Core** | .NET 10.0, ASP.NET Core Web API, C# 12, xUnit (`LearnDynamicPro.SecurityTests`) |
| **Architecture** | Clean Architecture (Domain, Application, Infrastructure, API), CQRS, Repository Pattern |
| **Database & ORM** | SQL Server 2022, Entity Framework Core 10.0, JSON Column Mappings |
| **Frontend Framework** | Angular 19 (Standalone Components, Signals, Reactive Forms, RxJS, `ar-EG` Web Speech API) |
| **UI Ergonomics** | Vanilla CSS Design System, `@angular/cdk/drag-drop`, `ngx-markdown` |
| **Embedded Integration** | Web Components (`@angular/elements`), Custom Element `<lms-ai-copilot>` (`676.3 KB` Dual-IIFE) |
| **AI Co-Pilot Stack** | Python 3.13, FastAPI, Qdrant Vector DB, BAAI/bge-m3, BM25, Gemini 3.5 Flash-Lite / Groq / Anthropic + Streamable HTTP MCP Client |
| **Security & Auth** | Dual-Token JWT (Access + Refresh), Isolated `ErpSso` + `jti` Replay Guard, `UserSecretsId`, Service Call Tokens, HMAC-SHA256 Webhooks |
| **DevOps & Containers** | Multi-stage Docker, Docker Compose, Non-root `app` User Hardening |

---

## ⚡ Quick Start & Verification

### Option A: Complete Docker Compose Stack (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/MazenDarweesh/DynamicProLearn.git
cd DynamicProLearn

# 2. Configure environment variables / user secrets (no hardcoded compose secrets)
cp .env.example .env

# 3. Launch the full environment (App + SQL Server 2022)
docker compose -f deployment/docker-compose.yml up -d
```

- **Web Application:** `http://localhost:8080`

### Option B: Local Development & Verification

```powershell
# 1. Backend (.NET 10 API + SecurityTests)
dotnet restore
dotnet test LearnDynamicPro.sln --verbosity minimal
dotnet run --project src/LearnDynamicPro.API

# 2. Frontend UI (Angular 19)
cd learn-dynamic-pro-ui
npm install
npm start

# 3. TypeScript Check, Element Bundle Build & Targeted Tests
npx tsc -p tsconfig.element.json --noEmit
npx tsc -p tsconfig.spec.json --noEmit
npx ng test --watch=false --browsers=ChromeHeadless --include="src/app/core/services/erp-automation/erp-navigator.service.spec.ts" --include="src/app/shared/components/copilot-chat/copilot-chat-general-chat.component.spec.ts"
npm run build:element
```

---

## 🗺️ Engineering Roadmap

- [x] Full Clean Architecture implementation in .NET 10 & multi-stage Docker packaging (`< 185MB`)
- [x] Deep-link ERP SSO authentication & Isolated `ErpSsoSettings` + one-time `jti` replay protection (`9/9 SecurityTests`)
- [x] Visual Curriculum Builder (Modules → Units → Lessons) & ERP version-based Tester portal
- [x] Dynamic Hierarchical Co-Pilot Top Filters (`GET /api/student/copilot-filters`) & Cross-Module Multi-Lesson Search (`scope="lessons"`)
- [x] Process Once, Reference Everywhere (PORE) video deduplication & 5-state Ingestion Lifecycle with HMAC-SHA256 webhooks
- [x] Dual-IIFE Web Component `<lms-ai-copilot>` (`hide-header`, `inline`, `sso-token`, `erp-key`) — slimmed to **`676.3 KB`** (`13c900f`)
- [x] Silent 7-day Refresh Token interception & fresh short-lived Service JWT minting
- [x] Purchases v2.5.0 strict Entity Resolver & Executor (Waves 1–3: `ProjectID`, `SafeAccounId`, `POPaidCurrancy` — archived after `13c900f` for MCP Option B-Lite)
- [x] Unified General Chat UI (`POST /v1/erp/chat/stream`), Egyptian Arabic voice input (`0f471dc`), starter prompts, retry append & scroll focus (`2c7096c`)
- [x] Universal 821-screen ERP Bridge navigator hardening (synthetic `screen-<id>` guard, forced nav dispatch `9cdf32d`, primary catalog priority over open tabs `bde4627`)
- [ ] Host ERP Phase 0 PR cleanup & `AllowLegacyErpLogin=false` production cutover ([ERP Copilot Roadmap](docs/ERP_COPILOT_ROADMAP.md))
- [ ] Activate live Dynamic Pro `.NET 9` Streamable HTTP MCP (`MCP_ENABLED=True`, `/c/<code>/mcp`) & run 50-question evaluation (`tests/eval/mcp_eval_set.jsonl`)
- [ ] Multi-tenant database schema isolation per enterprise client

---

## 📚 Documentation Index

- [🗺️ ERP Copilot Roadmap & Living SSOT Checklist](docs/ERP_COPILOT_ROADMAP.md) — Active Phase 0, MCP Option B-Lite, and live verification ledger.
- [🔌 MCP Copilot Integration Blueprint](docs/BLUEPRINT_MCP_COPILOT_INTEGRATION.md) — Streamable HTTP MCP architecture, security boundaries, and 3-track plan.
- [🎨 Angular Frontend & `<lms-ai-copilot>` README](learn-dynamic-pro-ui/README.md) — UI build, Element bundling, and embedding contract.
- [📘 Project Overview & Business Spec](docs/PROJECT_OVERVIEW.md) — Business goals, user personas, and complete functional specification.
- [🏛️ Architecture Blueprint](docs/ARCHITECTURE.md) — System design, sequence diagrams, and security specifications.
- [📡 REST API Reference](docs/API_REFERENCE.md) — Specifications for `.NET 10` endpoints and DTOs.
- [🤝 AI Co-Pilot Handoff Brief](docs/AI_COPILOT_HANDOFF_BRIEF.md) — Coordination guide between `.NET`/Angular and the Python AI engine.
- [🎯 Technical Interview Preparation](docs/INTERVIEW_PREP.md) — Architectural defense questions and system design deep-dives.
- [🐳 Deployment Guide](deployment/DEPLOYMENT_GUIDE.md) — Production deployment instructions and environment variables.
- [📦 Docs Archive](docs/archive/LIVE_SESSION_VIDEO_IMPROVEMENT_PLAN.md) — Completed blueprints & one-off remediation logs ([Form Fill Blueprint](docs/archive/BLUEPRINT_ERP_AI_FORM_FILL.md), [Agent Options](docs/archive/ERP_AI_Agent_Options_2026-10-06.md)).

---

## 👨‍💻 Author

**Mazen Darweesh**  
[GitHub Profile](https://github.com/MazenDarweesh) | [Docker Hub](https://hub.docker.com/r/mazendarweesh/dynamicprolearn) | [LinkedIn](https://linkedin.com/in/mazen-darweesh)

---

*Licensed under the MIT License — Synced via `/sync-docs` on 2026-11-22.*
