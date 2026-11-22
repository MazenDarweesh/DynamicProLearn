# 🎨 LearnDynamicProUi (Angular 19 & `<lms-ai-copilot>` Element)

Frontend SPA and embeddable Angular Elements Web Component (`<lms-ai-copilot>`) for **DynamicProLearn** and **DynamicPro ERP**.

- **Angular CLI / Core:** `19.2.27` (Standalone Components, Signals, `OnPush` Copilot header)
- **Element Bundle:** `public/lms-copilot.bundle.js` (**`676.3 KB`** raw Dual-IIFE bundle, **`0 ms`** ERP host boot overhead when lazy-loaded)
- **TypeScript:** `~5.7.2` (`tsc` clean across `tsconfig.element.json` and `tsconfig.spec.json`)

---

## ✨ Key Capabilities

1. **Multi-Role LMS Portals:** Admin curriculum builder & ingestion lifecycle monitor, Student track player & Top Filter Bar, and Tester versioned QA workbench.
2. **Unified General Chat Widget (`app-copilot-chat`):**
   - Streams via `POST /v1/erp/chat/stream` with live tool badges (`search_lms_lessons`, `navigate_erp_screen`), starter prompt chips, answer provenance badges, and No-MCP status banner (`mcpEnabled`).
   - **Egyptian Arabic Voice Input (`ar-EG`):** Web Speech API dictation button with auto-submit on final transcript (`0f471dc`).
   - **Deferred Source Citations & Clean Retry:** Interactive video timestamps (`[1] (01:23)`), no misleading citations on negative/general turns, and retried earlier turns appended at the bottom with automatic post-render scroll focus (`2c7096c`).
3. **Universal 821-Screen ERP Bridge Navigator (`window.DynamicERP` v2.5.0):**
   - Prioritizes `bridge.listScreens()` primary operational modules before DOM elements and excludes `.dp-hdr__tab` open tabs from shadowing numeric catalog IDs (`bde4627`).
   - Rejects post-refresh synthetic `screen-<id>` placeholders without titles and forces explicit chat/chip navigation dispatch (`9cdf32d`).
   - Renders interactive disambiguation chips (`ask`) when user requests span multiple screens.
4. **Silent JWT Refresh & Phase 0 ERP SSO:**
   - Automatic `401` interception across HTTP and SSE requests plus `sso-token` element attribute support (`ErpSso` isolated JWT flow).

---

## 🔌 Embedding `<lms-ai-copilot>` in Host ERP

The bundler (`scripts/bundle-element.js`) wraps polyfills and main element code in isolated Dual-IIFE scopes without `Router` providers so it never collides with the host ERP runtime.

```html
<lms-ai-copilot
  erp-key="Sales Types"
  sso-token="<SHORT_LIVED_ERP_SSO_JWT>"
  hide-header="true"
  inline="true">
</lms-ai-copilot>
<script src="/assets/lms-copilot.bundle.js"></script>
```

Expected host bridge contract (`window.DynamicERP`):
- `listScreens()`
- `getActiveScreen()`
- `navigateToScreen(screenIdOrKey)`
- `getCapabilities()`

---

## 📂 Key Copilot Source Modules

| Path | Purpose |
| :--- | :--- |
| `src/app/shared/components/copilot-chat/` | Unified chat UI, starter prompts, markdown rendering, voice input, ask chips, feedback & retry handling |
| `src/app/core/services/ai-copilot/` | `CopilotService`, `CopilotSearchStreamService` (SSE parser for `/v1/erp/chat/stream` & `/v1/search/stream`), network config |
| `src/app/core/services/erp-automation/erp-navigator.service.ts` | Screen navigation dispatch, readiness wait, fallback clarifying chips |
| `src/app/core/services/erp-automation/navigator/nav-candidate-scanner.ts` | Primary catalog prioritization, open-tab shadowing guard, synthetic placeholder check |
| `src/app/core/services/erp-automation/erp-bridge.service.ts` | Safe `window.DynamicERP` wrapper and telemetry event recording |

---

## 🛠️ Commands

```powershell
# Development server (http://localhost:4200 with proxy.conf.json)
npm start

# Production SPA build
npm run build

# Rebuild standalone <lms-ai-copilot> bundle -> public/lms-copilot.bundle.js (676.3 KB)
npm run build:element

# Strict TypeScript verification
npx tsc -p tsconfig.element.json --noEmit
npx tsc -p tsconfig.spec.json --noEmit

# Targeted Copilot Chat + ERP Navigator Karma tests (19 / 19 SUCCESS)
npx ng test --watch=false --browsers=ChromeHeadless `
  --include="src/app/core/services/erp-automation/erp-navigator.service.spec.ts" `
  --include="src/app/shared/components/copilot-chat/copilot-chat-general-chat.component.spec.ts"
```

---

*Synced via `/sync-docs` on 2026-11-22.*
