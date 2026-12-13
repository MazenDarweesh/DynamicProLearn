# 📘 دليل التسليم والنشر والتكامل الشامل — Team Handoff, Deploy & Integration Guide

> **الجمهور المستهدف:** فريق الـ DevOps / البنية التحتية، فريق DynamicProLearn (.NET + Angular)، فريق LMS_CO_Pilot (Python AI)، وفريق DynamicPro ERP (Machine 2).  
> **الحالة عند التسليم:** تم توحيد الدردشة العامة الذكية، البحث الدلالي في الدروس (Hybrid RAG)، والتنقل الذكي لشاشات الـ ERP عبر واجهة `<lms-ai-copilot>`، مع إبقاء تكامل **MCP Live Data** معطلاً افتراضياً (`MCP_ENABLED=false`) إلى حين ربط بيئة الشركة بالـ OAuth 2.1.

---

## 1. المعمارية العامة وخريطة المستودعات والفروع

### 1.1 مخطط البنية التحتية والتدفق (System Architecture)

```mermaid
flowchart TB
    subgraph M2["Machine 2: DynamicPro ERP Host"]
        ERPUI["DynamicPro ERP Angular Host\nwindow.DynamicERP v2.5.0"]
        ERPCtrl["LMSController.cs (.NET)\nHS256 erp_sso + jti"]
        Widget["<lms-ai-copilot>\n(lms-copilot.bundle.js)"]
        ERPUI --> Widget
        ERPCtrl -->|"ssoToken (<=5m)"| ERPUI
    end

    subgraph M1["Machine 1: LMS & AI Production Server (Docker)"]
        Nginx["Nginx Reverse Proxy\nTLS 443 + SSE No-Buffering"]
        subgraph NetLMS["dynamicprolearn-network"]
            DPL["dynamicprolearn-app\n(.NET 10 + Angular SPA :8080)"]
            MSSQL[("dynamicprolearn-db\nSQL Server 2022 :1433 [127.0.0.1]")]
            AI["lms_copilot_api\n(FastAPI + LangGraph :8000)"]
        end
        subgraph NetAI["copilot_net"]
            PG[("lms_copilot_db\nPostgreSQL 16 :5432 [127.0.0.1]")]
            Qdrant[("lms_copilot_qdrant\nVector DB :6333 [127.0.0.1]")]
            Prom["Prometheus :9090\nGrafana :3001 [127.0.0.1]"]
        end

        Nginx -->|"/"| DPL
        Nginx -->|"/ai/"| AI
        DPL <-->|"EF Core"| MSSQL
        DPL <-->|"Service Call / Webhook HMAC"| AI
        AI <--> PG
        AI <--> Qdrant
        Prom --> AI
    end

    Widget -->|"HTTPS /api/Auth/erp-login"| Nginx
    Widget -->|"HTTPS SSE /ai/v1/erp/chat/stream"| Nginx
    AI -->|"HTTPS Gemini / Groq API"| ExtLLM["External LLM Providers\n(Paid Gemini / Groq)"]
```

### 1.2 خريطة المستودعات والفروع النشطة (Repository & Branch Map)

| النظام | المسار / المستودع | فرع التطوير النشط | فرع الإنتاج الهدف | الدور الأساسي |
| :--- | :--- | :--- | :--- | :--- |
| **DynamicProLearn** | `e:\Mazen\DynamicProLearn` | `feat/copilot-general-chat-ui` | `main` | منصة التعلم (.NET 10 + Angular 19) + بناء حزمة `<lms-ai-copilot>` (`public/lms-copilot.bundle.js`) + التحقق من `ERP SSO`. |
| **LMS_CO_Pilot** | `e:\Mazen\EgyDynamic\LMS_CO_Pilot` | `feat/general-chat-stream` | `master` | محرك الذكاء الاصطناعي (`FastAPI` + `LangGraph` + `Qdrant` + `PostgreSQL`) ونقطة البث الموحدة `POST /v1/erp/chat/stream`. |
| **DynamicPro ERP (Machine 2)** | مستودع الـ ERP المضيف | `feat/ai-and-lms-copilot-integrated` | فرع الإنتاج لدى فريق ERP | استضافة `<lms-ai-copilot>` (في 5 ملفات محدّثة: `LMSController.cs`, `lms-copilot.component.*`, `pages.service.ts`, `base.component.ts`)، وتوفير `window.DynamicERP` (`v2.5.0`)، وتوقيع `ssoToken`. تمت مطابقته وبناء Release/Production بنجاح (`0 Error(s)`). |

---

## 2. دليل دمج الفروع، بناء صور Docker، والنقل للخادم

### 2.1 دمج الفروع وإنشاء وسوم الإصدار (Git Merge & Tagging)

> ⚠️ **تنبيه:** لا تقم بالدمج إلا بعد التأكد من نظافة `git status` ونجاح الاختبارات الآلية في كلا المستودعين.

```bash
# 1. مستودع DynamicProLearn: دمج feat/copilot-general-chat-ui -> main
cd e:\Mazen\DynamicProLearn
git fetch origin
git checkout main
git pull origin main
git merge --no-ff feat/copilot-general-chat-ui -m "release: merge unified copilot chat UI and production deployment config"
git tag -a v2.5.0-prod -m "DynamicProLearn + Copilot Widget v2.5.0 Production Release"
git push origin main --tags

# 2. مستودع LMS_CO_Pilot: دمج feat/general-chat-stream -> master
cd e:\Mazen\EgyDynamic\LMS_CO_Pilot
git fetch LMS_Co_Pilot
git checkout master
git pull LMS_Co_Pilot master
git merge --no-ff feat/general-chat-stream -m "release: merge unified general chat stream and production hardening"
git tag -a v2.5.0-prod -m "LMS_CO_Pilot Unified Chat Production Release"
git push LMS_Co_Pilot master --tags
```

### 2.2 الخيار الأول: البناء والرفع عبر Docker Hub

تستخدم الملفات أسماء الصور الرسمية التالية:
- `mazendarweesh/dynamicprolearn`
- `mazendarweesh/lms-copilot`

```bash
# تسجيل الدخول إلى Docker Hub
docker login

# 1. بناء ورفع DynamicProLearn (يبني Angular SPA + lms-copilot.bundle.js + .NET 10)
cd e:\Mazen\DynamicProLearn
docker build -t mazendarweesh/dynamicprolearn:v2.5.0 -t mazendarweesh/dynamicprolearn:latest -f deployment/Dockerfile .
docker push mazendarweesh/dynamicprolearn:v2.5.0
docker push mazendarweesh/dynamicprolearn:latest

# 2. بناء ورفع LMS_CO_Pilot (ينسخ src/ + الكتالوجات الستة *.json)
cd e:\Mazen\EgyDynamic\LMS_CO_Pilot
docker build -t mazendarweesh/lms-copilot:v2.5.0 -t mazendarweesh/lms-copilot:latest -f Dockerfile .
docker push mazendarweesh/lms-copilot:v2.5.0
docker push mazendarweesh/lms-copilot:latest
```

### 2.3 الخيار الثاني: النقل بدون إنترنت عبر أرشيف `.tar` (Offline Transfer)

إذا كان خادم الإنتاج معزولاً عن Docker Hub أو الإنترنت:

```bash
# 1. تصدير الصور من جهاز البناء
docker save -o dynamicprolearn-v2.5.0.tar mazendarweesh/dynamicprolearn:latest
docker save -o lms-copilot-v2.5.0.tar mazendarweesh/lms-copilot:latest

# 2. نقل الصور وملفات التشغيل إلى الخادم
scp dynamicprolearn-v2.5.0.tar user@prod-server:/opt/dynamicprolearn/
scp lms-copilot-v2.5.0.tar user@prod-server:/opt/lms-copilot/
scp e:\Mazen\DynamicProLearn\deployment\docker-compose.yml user@prod-server:/opt/dynamicprolearn/
scp e:\Mazen\DynamicProLearn\deployment\nginx.conf user@prod-server:/opt/dynamicprolearn/
scp e:\Mazen\EgyDynamic\LMS_CO_Pilot\docker-compose.yml user@prod-server:/opt/lms-copilot/
scp -r e:\Mazen\EgyDynamic\LMS_CO_Pilot\monitoring user@prod-server:/opt/lms-copilot/
```

ثم على خادم الإنتاج:

```bash
docker load -i /opt/dynamicprolearn/dynamicprolearn-v2.5.0.tar
docker load -i /opt/lms-copilot/lms-copilot-v2.5.0.tar
```

### 2.4 ترتيب التشغيل على الخادم (Startup Order)

يعتمد `LMS_CO_Pilot/docker-compose.yml` على الشبكة الخارجية `dynamicprolearn-network` التي ينشئها `DynamicProLearn/deployment/docker-compose.yml`:

```bash
# أولاً: تشغيل DynamicProLearn (ينشئ شبكة dynamicprolearn-network + SQL Server)
cd /opt/dynamicprolearn
docker compose --env-file .env up -d

# ثانياً: تشغيل LMS_CO_Pilot (ينضم تلقائياً إلى dynamicprolearn-network)
cd /opt/lms-copilot
docker compose --env-file .env up -d
```

---

## 3. مصفوفة توحيد الأسرار ومتغيرات البيئة (Secrets Alignment Matrix)

يجب أن تتطابق الأسرار المشتركة **حرفياً** بين الأنظمة الثلاثة. في `.NET Core` تُستخدم الشرطة السفلية المزدوجة `__` في متغيرات البيئة لتجاوز مفاتيح `appsettings.json` (مثل `JwtSettings__Secret` تتجاوز `JwtSettings:Secret`).

| السر / الإعداد | في `DynamicProLearn` (`deployment/.env`) | في `LMS_CO_Pilot` (`.env`) | في `DynamicPro ERP` (Machine 2) | ملاحظات التطابق والأمان |
| :--- | :--- | :--- | :--- | :--- |
| **سر JWT الأساسي** | `JWT_SECRET` ➔ `JwtSettings__Secret` | `JWT_SECRET` | — | **يجب أن يتطابقا حرفياً** (>= 32 حرفاً). يُستخدم للتحقق من توكنات المستخدمين واتصالات `.NET -> Python`. |
| **توكن الخدمة الداخلي** | `AI_SERVICE_TOKEN` ➔ `AiCoPilot__ServiceToken` | `SERVICE_TOKEN` | — | **يجب أن يتطابقا حرفياً**. يُرسل في `Authorization: Bearer` و`X-Service-Token` عند طلب `/api/internal/...`. |
| **سر توقيع الويب هوك** | `AI_WEBHOOK_SECRET` ➔ `AiCoPilot__WebhookSecret` | `LMS_WEBHOOK_SECRET` | — | **يجب أن يتطابقا حرفياً**. توقيع `HMAC-SHA256` (`X-Signature-256` + `X-Timestamp` خلال 300 ثانية). |
| **سر توقيع ERP SSO** | `ERP_SSO_SECRET` ➔ `ErpSso__Secret` | — | `ERP_SSO_SECRET` (Env/Config) أو `ExternalServices:LmsSsoSigningKey` (في `LMSController.cs`) | **يجب أن يتطابقا حرفياً** (>= 32 بايت)، ويكون **مختلفاً** عن `JWT_SECRET` (تم إلغاء أي Fallback لمفتاح الـ ERP). |
| **روابط الـ LMS والـ AI على ERP** | `https://<LMS_DOMAIN>` | `/ai` خلف Nginx | `BackLMSCopilot`, `UrlLMSCopilot`, `CopilotBundleUrl` (في إعدادات الـ ERP) | تشير إلى `https://<LMS_DOMAIN>` و`https://<LMS_DOMAIN>/ai` و`<LMS_DOMAIN>/lms-copilot.bundle.js` بدون أي fallback محلي في الإنتاج. |
| **مُصدر ومُستقبل SSO** | `ERP_SSO_ISSUER=ERPSystemAPI` / `ERP_SSO_AUDIENCE=DynamicProLearn` | — | `iss="ERPSystemAPI"` / `aud="DynamicProLearn"` | مع `ERP_SSO_MAX_LIFETIME_MINUTES=5` و`ALLOW_LEGACY_ERP_LOGIN=false`. |
| **قواعد البيانات** | `MSSQL_SA_PASSWORD` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | — | كلمات مرور قوية؛ `DATABASE_URL` في Compose يُبنى منها تلقائياً. |
| **مفاتيح الذكاء الاصطناعي** | — | `GEMINI_API_KEY` (Paid), `GROQ_API_KEY`, `ANTHROPIC_API_KEY` | — | `GEMINI_MODEL=gemini-3.5-flash-lite`، `CHAT_LLM_PROVIDER=google`. |
| **بيانات Grafana** | — | `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD` | — | لا تترك أبداً القيمة الافتراضية `admin`. |
| **منافذ التشغيل** | `APP_PORT=8080` | `API_PORT=8000` | — | يمكن تقييدهما بـ `127.0.0.1` إذا كان Nginx على المضيف. |
| **CORS والـ Hosts** | `CORS_ALLOWED_ORIGINS` ➔ `Cors__AllowedOrigins` | `CORS_ORIGINS`, `ALLOWED_HOSTS` | ترويسات `CSP` | يجب تضمين `https://<LMS_DOMAIN>` و`https://<ERP_DOMAIN>` في كليهما. |
| **التوجيه الآمن خلف Proxy** | `USE_HTTPS_REDIRECTION=false` | `--proxy-headers --forwarded-allow-ips *` | — | `false` داخل Docker HTTP:8080 لأن Nginx ينهي TLS. |
| **وضع MCP والمزود** | — | `CHAT_LLM_PROVIDER=google`, `MCP_ENABLED=false` | — | `CHAT_LLM_MODEL` فارغ يعتمد على `GEMINI_MODEL`. |

---

## 4. الشبكات، البروكسي العكسي، البث الحي SSE، والجدار الناري

### 4.1 مسارات Nginx وبث Server-Sent Events (SSE)

تعمل الدردشة الموحدة (`POST /v1/erp/chat/stream`) والبحث المتدفق (`POST /v1/search/stream`) عبر بروتوكول **SSE**. إذا قام Nginx بعمل Buffering للاستجابة، فلن تظهر الكلمات للمستخدم لحظياً وقد تنقطع الجلسة.

في ملف `deployment/nginx.conf`:
- المسار `/` يوجه إلى `http://dynamicprolearn-app:8080` (واجهة LMS + `.NET API` + ملف الحزمة `/lms-copilot.bundle.js`).
- المسار `/ai/` يوجه إلى `http://lms_copilot_api:8000/` (لاحظ الشرطة المائلة `/` في نهاية `proxy_pass` لإزالة البادئة `/ai` وتمرير `/v1/...` أو `/ready`).
- **ملاحظة نشر Nginx:** يفترض القالب تشغيل Nginx داخل شبكة `dynamicprolearn-network`؛ أما إذا كان Nginx مثبتاً مباشرة على نظام المضيف (Host OS)، فقم بربط منافذ التطبيق والـ AI بـ `127.0.0.1` وعدّل `upstream` في `nginx.conf` إلى `127.0.0.1:8080` و`127.0.0.1:8000`.
- إعدادات SSE الإلزامية على `/ai/`:
  ```nginx
  proxy_http_version 1.1;
  proxy_set_header Connection "";
  proxy_buffering off;
  proxy_cache off;
  proxy_read_timeout 120s;
  proxy_send_timeout 120s;
  ```
- يضيف FastAPI تلقائياً الترويسات `Cache-Control: no-cache` و`X-Accel-Buffering: no` مع `ping=15` heartbeat كل 15 ثانية لمنع قطع الاتصال من البروكسي.

### 4.2 HTTPS و `ForwardedHeaders`

- ينهي Nginx اتصال **TLS/HTTPS** على المنفذ `443` ويمرر الترويسات `X-Forwarded-For` و`X-Forwarded-Proto` و`X-Forwarded-Host` إلى الحاويات عبر HTTP الداخلي (`8080` و`8000`).
- في `LearnDynamicPro.API/Program.cs`: تم تفعيل `app.UseForwardedHeaders()` (`ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto` مع تفريغ `KnownIPNetworks` و`KnownProxies`) وربط `app.UseHttpsRedirection()` بالمتغير `UseHttpsRedirection` (يُضبط على `false` داخل Docker خلف Nginx لمنع الحلقات اللانهائية `Too Many Redirects`).

### 4.3 إغلاق المنافذ (Firewall & Loopback Lockdown)

يتم ربط جميع قواعد البيانات وأدوات المراقبة على `127.0.0.1` فقط في `docker-compose.yml`:
- `127.0.0.1:1433:1433` (SQL Server)
- `127.0.0.1:5432:5432` (PostgreSQL)
- `127.0.0.1:6333:6333` & `127.0.0.1:6334:6334` (Qdrant)
- `127.0.0.1:9090:9090` (Prometheus)
- `127.0.0.1:9093:9093` (Alertmanager)
- `127.0.0.1:3001:3000` (Grafana)

على جدار الحماية (UFW / Cloud Security Group): افتح فقط المنفذ `443` (و`80` لإعادة التوجيه إلى `443`)، وأغلق المنافذ `8080`, `8000`, `1433`, `5432`, `6333`, `9090`, `3001` من الخارج.

---

## 5. دليل التكامل الكامل مع نظام DynamicPro ERP (Machine 2)

### 5.1 تضمين حزمة الودجت (`<lms-ai-copilot>`)

في مشروع الـ ERP Angular Host (`FrontEnd/src/index.html` أو عبر Lazy Loader عند فتح المساعد):

```html
<!-- تحميل الحزمة المجمعة من خادم الإنتاج (ممنوع استخدام devtunnels.ms في الإنتاج) -->
<script src="https://lms.company.com/lms-copilot.bundle.js" defer></script>
```

استخدام العنصر المخصص داخل قالب نافذة المساعد في الـ ERP:

```html
<lms-ai-copilot
  api-url="https://lms.company.com/ai"
  backend-url="https://lms.company.com"
  [attr.sso-token]="erpSsoToken"
  [attr.erp-key]="currentScreenKey"
  [attr.active-screen-key]="currentScreenKey"
  inline="true"
  hide-header="true"
  use-unified-chat="true">
</lms-ai-copilot>
```

**السمات المدعومة في `CopilotChatComponent` (`copilot-host-bridge.helper.ts`):**
- `api-url` (`apiUrl`): عنوان محرك الذكاء الاصطناعي (مثل `https://lms.company.com/ai`). في حال عدم تمريره، يشتق `CopilotNetworkService.detectDefaultAiUrl()` العنوان تلقائياً من `<script src=".../lms-copilot.bundle.js">` ليصبح `${parsed.origin}/ai` في الإنتاج (ويبقي `http://localhost:8000` على `localhost`/`127.0.0.1`).
- `backend-url` (`backendUrl`): عنوان منصة .NET (`https://lms.company.com`). في حال عدم تمريره عند تضمين الحزمة من نطاق مختلف عن نطاق الـ ERP، يشتق `CopilotNetworkService.detectDefaultBackendUrl()` قيمة `parsed.origin` تلقائياً ويمررها إلى `authService.setBackendUrl(...)`.
- `sso-token` (`ssoToken`): توكن JWT قصير العمر صادر من `LMSController` على خادم الـ ERP (يُقرأ عبر `readHostElementAttributes` ويُراقَب عبر `MutationObserver` مع حارس `!this.isAuthenticating` لمنع تكرار طلب `erpLogin`).
- `erp-key` / `active-screen-key` / `active-screen` / `lms-page-id`: مفتاح الشاشة الحالية أو رقم الصفحة لربط الشرح والسياق.
- `inline="true"` / `hide-header="true"`: الموضع المعتمد حالياً عند التضمين داخل نافذة الـ ERP القابلة للتحريك (`.ai-chat-window--lms`)، ومتوافق تماماً مع الحزمة المدمجة `lms-copilot.bundle.js`. تم أيضاً استبدال `'Test_Screen_01'` بالقيمة `'DEFAULT_SCREEN'`، وإزالة المستخدم الاحتياطي `"support"` ليعتمد على `LMSUsername`/`Username` الفعلي فقط (وإلا يخفي المكون بـ `showCopilot = false`).
- `use-unified-chat` (`useUnifiedChat`): افتراضياً `true` لتشغيل نقطة البث الموحدة `POST /v1/erp/chat/stream`.
- `allow-legacy-action-mode` (`allowLegacyActionMode`): افتراضياً `false` (إخفاء زر التنفيذ القديم بالـ DOM).

### 5.2 متطلبات `LMSController.cs` لإصدار توكن ERP SSO (على Machine 2)

يتحقق `TokenService.ValidateErpSsoToken` في `DynamicProLearn` من الشروط التالية بصرامة (**يرفض أي توكن يخالفها**):
1. سر التوقيع (`ERP_SSO_SECRET`) بطول **>= 32 حرفاً** وخوارزمية **`HS256`** (بدون fallback إلى `JWT_SECRET`).
2. `iss` = `"ERPSystemAPI"`، `aud` = `"DynamicProLearn"`.
3. Claim `"token_type"` = `"erp_sso"`.
4. Claim `"jti"` فريد غير فارغ (يُخزّن في `IMemoryCache` لمنع إعادة استخدام نفس التوكن — Replay Protection).
5. مدة الصلاحية `exp` لا تتجاوز **5 دقائق** (`MaxTokenLifetimeMinutes = 5`).
6. اسم المستخدم في `sub` أو `unique_name` أو `username` مطابق لمستخدم موجود في جدول `Users` داخل `DynamicProLearn`.

```csharp
// نموذج مرجعي لتوليد ssoToken داخل LMSController.cs في مشروع ERP (Machine 2)
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

public string GenerateLmsSsoToken(string erpUsername, string erpSsoSecret)
{
    var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(erpSsoSecret));
    var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
    var now = DateTime.UtcNow;

    var claims = new List<Claim>
    {
        new(JwtRegisteredClaimNames.Sub, erpUsername),
        new(JwtRegisteredClaimNames.UniqueName, erpUsername),
        new("token_type", "erp_sso"),
        new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
    };

    var token = new JwtSecurityToken(
        issuer: "ERPSystemAPI",
        audience: "DynamicProLearn",
        claims: claims,
        notBefore: now.AddSeconds(-30),
        expires: now.AddMinutes(3), // يجب ألا يتجاوز 5 دقائق
        signingCredentials: creds
    );

    return new JwtSecurityTokenHandler().WriteToken(token);
}
```

### 5.3 عقد جسر المتصفح `window.DynamicERP` (`v2.5.0`)

يعتمد `<lms-ai-copilot>` في التنقل ومعرفة الشاشة الحالية على الكائن العام `window.DynamicERP` (`erp-bridge.models.ts`):

| الدالة | التوقيع / المخرجات المتوقعة | الاستخدام داخل الكوبيلوت |
| :--- | :--- | :--- |
| `getCapabilities()` | `{ contractVersion: '2.5.0', supportedScreens?: number[] }` | التحقق من توافق نسخة الجسر (`>= 2.5.0`). |
| `getActiveScreen()` | `{ pageId: number, pageName: string, screenKey?: string, title?: string }` | معرفة الشاشة المفتوحة حالياً وإرسالها مع سياق الدردشة. |
| `navigateToScreen(screenNameOrId)` | `Promise<unknown> \| unknown` | تنفيذ حدث `nav_action` (`decision: "go"`) وفتح الشاشة للمستخدم. |
| `listScreens()` أو `listUserPages()` | `Array<{ pageId?, pageName, title, screenKey?, module? }>` | تمرير الشاشات المصرح بها للمستخدم (`pageAuthArray`, `ShowData !== false`, `Disable !== true`) كـ `candidates`. |
| `getFreshSsoToken()` | `Promise<string \| null>` | استدعاء توكن ERP SSO جديد قصير العمر عند الحاجة لإعادة المصادقة داخل الجسر المفعّل منذ الإقلاع (`base.component.ts`). |

### 5.4 ترويسات Content Security Policy (CSP) وإخفاء شريط تشخيص SQL

1. **ترويسات CSP على خادم ERP (Machine 2):** أكد فريق الـ ERP أن التطبيق لا يفرض رأس `Content-Security-Policy` مقيداً في الكود حالياً؛ لكن في حال تفعيله مستقبلاً عبر IIS/Reverse Proxy، يجب إضافة نطاق الـ LMS إلى `script-src` و`connect-src` (لتمكين تحميل الحزمة وبث SSE):
   ```http
   Content-Security-Policy: default-src 'self'; script-src 'self' https://lms.company.com; connect-src 'self' https://lms.company.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://lms.company.com;
   ```
2. **شريط تشخيص SQL التجريبي (Debug SQL Banner):** تم التحقق في كود الـ ERP من عدم وجود أي شريط تشخيصي للـ SQL فوق الجداول، وإخفاء عرض الـ SQL داخل الشات (`*ngIf="msg.sql && msg.showSql"`). كما تم إيقاف تمرير `u` و`p` والمستخدم التجريبي `"support"` في الإنتاج.

---

## 6. النسخ الاحتياطي وترحيل البيانات (Data Migration & Backup Procedures)

### 6.1 قاعدة بيانات SQL Server (`dynamicprolearn-db`)

```bash
# أخذ نسخة احتياطية .bak داخل الحاوية ثم نسخها للمضيف
docker exec dynamicprolearn-db /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -No -C \
  -Q "BACKUP DATABASE [DynamicProLearnDb] TO DISK = N'/var/opt/mssql/DynamicProLearnDb_$(date +%F).bak' WITH NOFORMAT, INIT, COMPRESSION"

docker cp dynamicprolearn-db:/var/opt/mssql/DynamicProLearnDb_$(date +%F).bak /opt/backups/
```

### 6.2 قاعدة بيانات PostgreSQL (`lms_copilot_db`)

```bash
# تصدير نسخة مضغوطة (تشمل جداول التغذية الراجعة، تدقيق القرارات، وتاريخ LangGraph)
docker exec -t lms_copilot_db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -F c -f /tmp/lms_copilot.dump
docker cp lms_copilot_db:/tmp/lms_copilot.dump /opt/backups/lms_copilot_$(date +%F).dump
```

### 6.3 لقطات Qdrant Vector DB (`learning_content` و`erp_decisions`)

```bash
# إنشاء Snapshot لمجموعة الدروس ومجموعة ذاكرة قرارات الـ ERP (على 127.0.0.1:6333)
curl -X POST "http://127.0.0.1:6333/collections/learning_content/snapshots"
curl -X POST "http://127.0.0.1:6333/collections/erp_decisions/snapshots"

# تنزيل اللقطات أو نسخ مجلد qdrant_data عبر rsync بعد إيقاف الحاوية مؤقتاً
```

### 6.4 الحفاظ على ذاكرة النماذج (`model_cache`)

تُخزَّن نماذج الـ Embeddings والـ Reranker (`miniReranker_arabic_v1` عبر `HF_HOME=/app/.model_cache`) داخل الـ Volume الدائم `model_cache`.  
- **مهم:** لا تحذف `model_cache` عند الترقية (`docker compose down` بدون `-v`).  
- في الخوادم المعزولة دون إنترنت، انسخ محتوى `.model_cache` من بيئة البناء إلى الـ Volume `model_cache` قبل أول تشغيل حتى يعمل `/ready` دون انتظار تنزيل النماذج من HuggingFace.

---

## 7. البنود المفتوحة، القرارات المعلقة، والتنبيهات التشغيلية

1. **ترقية باقة Gemini API إلى Paid Tier:**  
   حساب Gemini المجاني يفرض حدود RPM/RPD منخفضة تسبب `503`/`429`. تم إضافة إعادة محاولة (Exponential Backoff، بحد أقصى 3 محاولات) في التوليد، لكن الإنتاج يتطلب ربط `GEMINI_API_KEY` بحساب مدفوع.
2. **إتمام ترحيل ERP SSO وإلغاء `guest_erp_user` و`u`/`p`:**  
   - حالياً يقبل `/v1/erp/chat/stream` و`/v1/search/stream` الطلبات غير الموثقة بسياق `guest_erp_user` (`get_optional_user`)، كما يوجد مسار قديم لـ `u`/`p` يظل معطلاً في الإنتاج (`AllowLegacyErpLogin=false`).  
   - **المطلوب لاحقاً:** بعد التأكد من عمل `ssoToken` عبر `LMSController` في كل شاشات الـ ERP، يتم حذف فرع `u`/`p` من `AuthService.cs` ومراجعة تشديد `get_current_user` بدلاً من `guest_erp_user` إذا تقرر منع الوصول المجهول.
3. **تفعيل عميل MCP ذي الـ 12 أداة لاحقاً (`MCP_ENABLED=false` حالياً):**  
   تم بناء الأساس البرمجي في `src/services/erp_copilot/mcp/` (`oauth_store.py` بتشفير Fernet معزول لكل `(tenant_id, user_id)` و`client_factory.py` بـ 12 أداة قراءة فقط في `DEFAULT_READONLY_TOOL_ALLOWLIST` مع حظر دائم لأدوات التعديل `commit_entry`, `commit_report_designer`, `commit_word_template`, `restore_word_template`).  
   لتفعيله مستقبلاً عند ربط خادم `.NET 9 MCP Server`:
   - استكمل مسارات OAuth Callback و`POST /v1/erp/mcp/commit` (وفق `BLUEPRINT_MCP_COPILOT_INTEGRATION.md`).
   - ولّد مفتاح تشفير Fernet صالح:
     ```bash
     python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
     ```
   - اضبط المتغيرات التالية في `LMS_CO_Pilot/.env`:
     ```env
     MCP_ENABLED=true
     MCP_BASE_URL=https://erp.company.com/c/{tenant}/mcp
     MCP_OAUTH_CLIENT_ID=<ERP_MCP_CLIENT_ID>
     MCP_OAUTH_REDIRECT_URI=https://lms.company.com/ai/v1/erp/mcp/oauth/callback
     MCP_TOKEN_ENCRYPTION_KEY=<GENERATED_FERNET_KEY>
     MCP_READ_PAGE_MAX_CHARS=12000
     ```
4. **ملاحظة التوسع الأفقي لـ `IMemoryCache` الخاص بـ `jti`:**  
   يخزن `TokenService.cs` قيم `jti` المستخدمة في `IMemoryCache` داخل ذاكرة الحاوية الواحدة. يعمل هذا بكفاءة تامة على حاوية واحدة (`dynamicprolearn-app`). إذا تقرر مستقبلاً تشغيل **أكثر من نسخة (Multi-Replica)** من `DynamicProLearn` خلف Load Balancer، يجب استبدال `IMemoryCache` بـ **Redis (`IDistributedCache`)** لمنع إعادة استخدام `jti` عبر نسختين مختلفتين.
5. **تحديث كتالوجات الـ ERP الستة دورياً:**  
   تعتمد خرائط الـ 821 شاشة على `pages.json`, `menumaster.json`, `modul.json`, `Listsetups.json`, `pageAttribute.json`, `pdetail.json`. عند إضافة شاشات أو قوائم جديدة في الـ ERP، حدّث هذه الملفات وشغّل:
   ```bash
   python scripts/compile_ground_truth_catalog.py --compile
   ```
   ثم أعد بناء صورة `mazendarweesh/lms-copilot`.
6. **المراقبة والتقييم (Prometheus / Grafana & Ragas):**  
   - لوحة Grafana جاهزة تلقائياً في `monitoring/grafana/dashboards/lms_copilot_dashboard.json` (تعمل على `http://127.0.0.1:3001`؛ استخدم نفق SSH للوصول لها بأمان: `ssh -L 3001:127.0.0.1:3001 user@prod-server`).  
   - **ملاحظة مهمة:** في `monitoring/prometheus.yml`، الـ target الافتراضي هو `host.docker.internal:8000` (للتطوير المحلي). في بيئة الإنتاج داخل Docker، يمكن تعديله إلى `lms_copilot_api:8000` عبر `copilot_net`.
   - لتقييم جودة الإجابات دورياً بعد تحديث الدروس أو البرومبتات:
     ```bash
     # تقييم Ragas للـ RAG
     uv run python scripts/run_rag_eval.py --limit 20
     # التحقق من بنك أسئلة الـ ERP (50 سؤالاً)
     ls tests/eval/mcp_eval_set.jsonl
     ```
7. **مراقبة حجم حزمة الـ Widget (`< 800 KB`):**  
   الحجم الحالي المتحقق منه لملف `learn-dynamic-pro-ui/public/lms-copilot.bundle.js` هو **`677.6 KB` (`693,828` bytes)**. تحقق بعد أي تعديل على Angular Element من بقائه دون حد `800 KB` حتى يظل التحميل الفوري داخل الـ ERP سريعاً.

---

## 8. أوامر التحقق السريع بعد النشر (Post-Deploy Smoke Tests)

```bash
# 1. فحص صحة DynamicProLearn و جاهزية LMS_CO_Pilot
curl -fsS https://lms.company.com/api/health
curl -fsS https://lms.company.com/ai/health
curl -fsS https://lms.company.com/ai/ready

# 2. اختبار الدردشة الموحدة عبر SSE (تأكد من ظهور token و done فوراً بدون buffering)
curl -N -X POST https://lms.company.com/ai/v1/erp/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "query": "افتحلي شاشة فاتورة المشتريات",
    "history": [],
    "thread_id": "smoke-test-1",
    "candidates": [
      {"pageId": 289, "pageName": "Purchases", "screenKey": "purchases", "title": "فاتورة مشتريات"}
    ]
  }'

# 3. اختبار ERP SSO Token (بدّل <SSO_JWT> بتوكن صالح من LMSController)
curl -i -X POST https://lms.company.com/api/Auth/erp-login \
  -H "Content-Type: application/json" \
  -d '{"ssoToken":"<SSO_JWT>","erpKey":"purchases"}'
# أعد تشغيل نفس الطلب فوراً: يجب أن يعيد 401 Unauthorized بسبب حماية jti!

# 4. فحص مقاييس Prometheus داخلياً من الخادم
curl -fsS http://127.0.0.1:8000/metrics | head -n 20
```
