# ✅ قائمة التحقق قبل النشر — Pre-Deploy Release Checklist

> **المشروع:** DynamicProLearn + LMS AI Co-Pilot + DynamicPro ERP Integration  
> **الغرض:** قائمة تحقق تفاعلية خطوة بخطوة لفريق النشر وفريق الـ ERP لإطلاق النظام على بيئة الإنتاج بأمان تام.  
> **ملاحظة:** البنود المعلّمة بـ `[x]` تم التحقق منها في الكود المصدري الحالي، والبنود المعلّمة بـ `[ ]` هي خطوات تنفيذية مطلوبة من فريق التشغيل / الـ DevOps / الـ ERP عند الإطلاق.

---

## 1. تحضير الكود وإصدارات Git (Code & Git Release Prep)

- [ ] **دمج فرع واجهة الكوبيلوت في `DynamicProLearn`:** دمج `feat/copilot-general-chat-ui` إلى `main` بعد مراجعة الكود والتأكد من عدم وجود ملفات `.env` أو أسرار متعقبة (`git status`).
- [ ] **دمج فرع محرك الذكاء الاصطناعي في `LMS_CO_Pilot`:** دمج `feat/general-chat-stream` إلى `master` بعد مراجعة الكود والتحقق من `.gitignore`.
- [ ] **اعتماد ودمج تعديلات مستودع الـ ERP (`Machine 2`):** عمل `commit` ودمج فرع `feat/ai-and-lms-copilot-integrated` (تم عمل commit أساس برقم `8d1a3fb87` + تعديل مهلة الـ bundle إلى `30000ms` واجتياز اختبار E2E الحي بين الجهازين، مع التحقق مسبقاً من نجاح `dotnet build BackEnd/ERPWebApi/ERPWebApi.csproj -c Release --no-restore` بـ `0 Error(s)` ونجاح `npx ng build --configuration=production` بـ `Exit 0`).
- [ ] **إنشاء وسوم الإصدار (Git Tags):** إنشاء Tag موحد للإصدار في المستودعين (مثال: `v2.5.0-prod` أو `release-2026-12`) قبل بناء صور Docker.
- [ ] **تشغيل اختبارات `DynamicProLearn` الخلفية بعد الدمج:** التأكد من نجاح `dotnet test LearnDynamicPro.sln` (تم التحقق مسبقاً على فرع العمل: `9 / 9 Passed` في `LearnDynamicPro.SecurityTests`).
- [ ] **تشغيل اختبارات واجهة Angular بعد الدمج:** التأكد من نجاح `npx tsc -p tsconfig.element.json --noEmit` و`npx tsc -p tsconfig.spec.json --noEmit` و`npx ng test --watch=false --browsers=ChromeHeadless` (تم التحقق مسبقاً: `133 SUCCESS`).
- [ ] **تشغيل اختبارات `LMS_CO_Pilot` بعد الدمج:** التأكد من نجاح `.venv/Scripts/python.exe -m pytest tests/unit/ -v` داخل مستودع `LMS_CO_Pilot` (تم التحقق مسبقاً: `167 passed`).

---

## 2. تجهيز محرك الذكاء الاصطناعي (`LMS_CO_Pilot` Production Prep)

- [x] **وجود كتالوجات شاشات الـ ERP الستة في جذر المستودع:** تم التحقق من وجود `pages.json`, `menumaster.json`, `modul.json`, `Listsetups.json`, `pageAttribute.json`, `pdetail.json` في جذر `LMS_CO_Pilot` بالإضافة إلى `src/data/forms_metadata.json` و`src/data/screens_metadata.json`.
- [x] **تضمين الكتالوجات ومجلد السجلات في `LMS_CO_Pilot/Dockerfile`:** تم تحديث `Dockerfile` لنسخ الملفات الستة (`pages.json`, `menumaster.json`, `modul.json`, `Listsetups.json`, `pageAttribute.json`, `pdetail.json`) إلى `/app/` بصلاحية `appuser:appuser` مع إنشاء `/app/logs` وربط `logs_data:/app/logs` في `docker-compose.yml`.
- [x] **تحصين متغيرات البيئة في `LMS_CO_Pilot/docker-compose.yml` و`.env.example`:** تمت إزالة الأسرار الثابتة وإلزام `POSTGRES_PASSWORD`, `SERVICE_TOKEN`, `LMS_WEBHOOK_SECRET`, `JWT_SECRET`, `CORS_ORIGINS`, `GRAFANA_ADMIN_PASSWORD` مع ربط المنافذ الداخلية (`5432`, `6333`, `6334`, `9090`, `9093`, `3001`) بـ `127.0.0.1`.
- [ ] **ترقية مفتاح Gemini إلى الباقة المدفوعة (Paid Tier):** استبدال مفتاح التجربة المجانية بمفتاح `GEMINI_API_KEY` مدفوع (Pay-as-you-go) لتفادي حدود `429 RESOURCE_EXHAUSTED` أثناء معالجة الفيديوهات والمحادثات المتزامنة (تم دعم إعادة المحاولة التلقائية لـ 3 محاولات في `gemini_retry.py` لحالات `503`/`429` العابرة).
- [ ] **إنشاء ملف `.env` للإنتاج في `LMS_CO_Pilot`:** نسخ `LMS_CO_Pilot/.env.example` إلى `.env` وتعبئة جميع الأسرار القوية:
  - [ ] `API_PORT=8000`
  - [ ] `CHAT_LLM_PROVIDER=google` و`CHAT_LLM_MODEL=` (يعتمد على `GEMINI_MODEL`)
  - [ ] `GEMINI_API_KEY` (Paid Tier) و`GEMINI_MODEL=gemini-3.5-flash-lite`
  - [ ] `GROQ_API_KEY` (مطلوب في إعدادات `Settings`) و`ANTHROPIC_API_KEY=""` (اختياري)
  - [ ] `JWT_SECRET` (مطابق تماماً لـ `DynamicProLearn`)
  - [ ] `SERVICE_TOKEN` (مطابق تماماً لـ `AI_SERVICE_TOKEN` في `DynamicProLearn`)
  - [ ] `LMS_WEBHOOK_SECRET` (مطابق تماماً لـ `AI_WEBHOOK_SECRET` في `DynamicProLearn`)
  - [ ] `POSTGRES_USER=postgres`, `POSTGRES_PASSWORD`, `POSTGRES_DB=lms_co_pilot`
  - [ ] `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD`
  - [ ] `CORS_ORIGINS` (نطاقات الإنتاج الفعلية فقط مثل `https://lms.company.com,https://erp.company.com`)
  - [ ] `ALLOWED_HOSTS` (مضبوط على النطاق الفعلي أو `*` خلف Nginx)
- [x] **تعطيل أدوات MCP الحية مبدئياً (`MCP_ENABLED=false`):** تم التأكد من أن `MCP_ENABLED=false` افتراضياً في `config.py` و`docker-compose.yml` و`.env.example` لمنع أي اختلاق لبيانات فواتير حية حتى ربط خادم MCP لاحقاً.
- [ ] **نسخ احتياطي أولي لقواعد البيانات والمتجهات:** أخذ نسخة احتياطية من PostgreSQL (`pg_dump`) ولقطات Qdrant (`learning_content` و`erp_decisions`) وتجهيز وحدة التخزين الدائمة `model_cache`.

---

## 3. تجهيز منصة التعلم (`DynamicProLearn` Production Prep)

- [x] **بناء حزمة Web Component المدمجة (`lms-copilot.bundle.js`) في `deployment/Dockerfile`:** تم تحديث Stage 1 (`frontend-builder`) لتشغيل `RUN npm run build:element` قبل `RUN npm run build -- --configuration production` بحيث تُبنى الحزمة حديثاً داخل `wwwroot/` (الحجم الحالي المتحقق منه: `677.6 KB` / `693,828` bytes، أقل من ميزانية `800 KB`).
- [x] **دعم عناوين الإنتاج و`sso-token` في واجهة الكوبيلوت (`lms-ui`):**
  - [x] تحديث `copilot-network.config.ts`: اشتقاق `${parsed.origin}/ai` في `detectDefaultAiUrl()` واشتقاق `parsed.origin` في `detectDefaultBackendUrl()` تلقائياً عند تضمين `lms-copilot.bundle.js` من نطاق إنتاج غير محلي، مع الحفاظ على `localhost:8000` و`.devtunnels.ms`.
  - [x] دعم سمتي `sso-token` و`ssoToken` في `copilot-host-bridge.helper.ts` و`copilot-chat.component.ts` (مع `MutationObserver` وحارس `!this.isAuthenticating`).
- [x] **التحقق من إعدادات الإنتاج في `Program.cs`:**
  - [x] تفعيل `app.UseForwardedHeaders()` (`ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto` مع تفريغ `KnownIPNetworks` و`KnownProxies`) للعمل خلف Nginx/Cloudflare.
  - [x] ربط `app.UseHttpsRedirection()` بإعداد `UseHttpsRedirection` (`false` افتراضياً داخل الحاوية HTTP:8080 لمنع Redirect Loops).
  - [x] تقييد سياسة CORS `"AllowAngularApp"` في غير بيئة التطوير عبر `Cors:AllowedOrigins` / `Cors__AllowedOrigins` (مع `Log.Warning` دون فتح Wildcard مع Credentials إذا كانت فارغة).
- [x] **التحقق من تفعيل فحص `jti` ومنع الدخول القديم في `TokenService.cs` و`appsettings.json`:** تم التحقق من `ErpSso:MaxTokenLifetimeMinutes = 5` و`AllowLegacyErpLogin = false` ورفض إعادة استخدام `jti`.
- [x] **ربط `AiCoPilot__WebhookSecret` و`127.0.0.1:1433` في `deployment/docker-compose.yml`:** تمت إضافة `AiCoPilot__WebhookSecret`, `Cors__AllowedOrigins`, `UseHttpsRedirection` وتقييد منفذ SQL Server على `127.0.0.1:1433:1433`.
- [ ] **إنشاء `deployment/.env` للإنتاج:** نسخ `deployment/.env.example` إلى `deployment/.env` وتعبئة:
  - [ ] `IMAGE_TAG=latest` و`APP_PORT=8080`
  - [ ] `MSSQL_SA_PASSWORD` (كلمة مرور قوية لـ SQL Server)
  - [ ] `JWT_SECRET` (>= 32 حرفاً، مطابق لـ `LMS_CO_Pilot`)
  - [ ] `ERP_SSO_SECRET` (>= 32 حرفاً، مشترك حصرياً مع `LMSController` في نظام ERP)
  - [ ] `ALLOW_LEGACY_ERP_LOGIN=false`
  - [ ] `AI_BASE_URL=http://lms_copilot_api:8000`
  - [ ] `AI_SERVICE_TOKEN` (مطابق لـ `SERVICE_TOKEN` في `LMS_CO_Pilot`)
  - [ ] `AI_WEBHOOK_SECRET` (مطابق لـ `LMS_WEBHOOK_SECRET` في `LMS_CO_Pilot`)
  - [ ] `AI_WEBHOOK_URL=http://lms_copilot_api:8000/v1/webhooks/lesson-updated`
  - [ ] `CORS_ALLOWED_ORIGINS` (نطاق LMS ونطاق ERP في الإنتاج مفصولين بفاصلة)
  - [ ] `USE_HTTPS_REDIRECTION=false`
- [ ] **التحقق من SQL Server 2022 (`dynamicprolearn-db`):** التأكد من جاهزية `mssql_data` وتطبيق Migrations عبر `DatabaseSeeder.SeedAsync` وأخذ نسخة احتياطية `.bak`.

---

## 4. بناء ورفع صور Docker أو النقل دون إنترنت (Docker Hub & Offline `.tar`)

### الخيار أ: عبر Docker Hub
- [ ] تسجيل الدخول على Docker Hub (`docker login`).
- [ ] بناء ورفع صورة `DynamicProLearn`:
  - `docker build -t mazendarweesh/dynamicprolearn:latest -f deployment/Dockerfile .`
  - `docker push mazendarweesh/dynamicprolearn:latest`
- [ ] بناء ورفع صورة `LMS_CO_Pilot`:
  - `docker build -t mazendarweesh/lms-copilot:latest -f Dockerfile .`
  - `docker push mazendarweesh/lms-copilot:latest`

### الخيار ب: عبر ملفات `.tar` (للخوادم المعزولة / Offline)
- [ ] حفظ الصورتين: `docker save -o dynamicprolearn.tar mazendarweesh/dynamicprolearn:latest` و`docker save -o lms-copilot.tar mazendarweesh/lms-copilot:latest`.
- [ ] نقل ملفات `.tar` و`docker-compose.yml` و`.env` و`nginx.conf` إلى الخادم عبر `scp`.
- [ ] تحميل الصور على الخادم: `docker load -i dynamicprolearn.tar` و`docker load -i lms-copilot.tar`.

### تشغيل الحاويات بالترتيب الصحيح
- [ ] التأكد من وجود شبكة `dynamicprolearn-network` (تشغيل `DynamicProLearn` أولاً عبر `docker compose -f deployment/docker-compose.yml --env-file deployment/.env up -d` أو إنشاؤها بـ `docker network create dynamicprolearn-network`).
- [ ] تشغيل حزمة `LMS_CO_Pilot` عبر `docker compose up -d`.

---

## 5. البروكسي العكسي، شهادة TLS، والجدار الناري (Reverse Proxy, TLS & Firewall)

- [x] **إنشاء قالب `deployment/nginx.conf`:** تم إنشاء القالب الجاهز بتوجيه `/` إلى `http://dynamicprolearn-app:8080` و`/ai/` إلى `http://lms_copilot_api:8000/`.
- [ ] **مراجعة وتطبيق `deployment/nginx.conf` على الخادم:** استبدال `lms.example.com` بنطاق الإنتاج الفعلي ومسارات الشهادات (وفي حال تشغيل Nginx على المضيف خارج شبكة Docker، اربط `APP_PORT`/`API_PORT` بـ `127.0.0.1` ووجّه upstreams إلى `127.0.0.1:8080` و`127.0.0.1:8000`).
- [ ] **التحقق من إعدادات بث SSE في Nginx:**
  - [x] `proxy_http_version 1.1;` و`proxy_set_header Connection "";`
  - [x] `proxy_buffering off;` و`proxy_cache off;`
  - [x] `proxy_read_timeout 120s;` و`proxy_send_timeout 120s;`
  - [x] تمرير ترويسات `X-Forwarded-Proto`, `X-Forwarded-For`, `X-Real-IP`, `X-Forwarded-Host`, `Host`.
- [ ] **تفعيل HTTPS/TLS:** تثبيت شهادة SSL/TLS صالحة (Let's Encrypt أو شهادة المؤسسة) وإعادة توجيه المنفذ `80` إلى `443`.
- [ ] **إغلاق المنافذ الداخلية على `127.0.0.1` وفي الجدار الناري:**
  - [x] SQL Server (`127.0.0.1:1433:1433`) مقيد بـ `127.0.0.1` في `DynamicProLearn/deployment/docker-compose.yml`.
  - [x] PostgreSQL (`127.0.0.1:5432:5432`), Qdrant (`127.0.0.1:6333:6333`, `127.0.0.1:6334:6334`), Prometheus (`127.0.0.1:9090:9090`), Alertmanager (`127.0.0.1:9093:9093`), Grafana (`127.0.0.1:3001:3000`) مقيدة بـ `127.0.0.1` في `LMS_CO_Pilot/docker-compose.yml`.
  - [ ] التحقق في جدار الحماية (UFW / Security Group) من إغلاق `8080`, `8000`, وجميع منافذ البنية التحتية عن الإنترنت العام (وفتح `443`/`80` فقط).

---

## 6. تكامل نظام DynamicPro ERP — Machine 2 (Host ERP Integration)

- [x] **تنظيف وتجهيز الكود على ERP (`feat/ai-and-lms-copilot-integrated`):** إزالة أي روابط `devtunnels.ms` أو `localhost` fallback في الإنتاج، وحذف `u`/`p` والمستخدم التجريبي `"support"` واستبدال `'Test_Screen_01'` بـ `'DEFAULT_SCREEN'`.
- [x] **تحديث تضمين الحزمة وسمات `<lms-ai-copilot>` في `lms-copilot.component.html` / `.ts`:** القراءة من `CopilotBundleUrl` / `BackLMSCopilot` / `UrlLMSCopilot`، مع إضافة `use-unified-chat="true"` و`[attr.sso-token]` و`inline="true" hide-header="true"` (متوافق مع نافذة `.ai-chat-window--lms` والحزمة `lms-copilot.bundle.js`).
- [x] **التحقق من توقيع ERP SSO JWT في `LMSController.cs`:** مضبوط على `ERP_SSO_SECRET` / `ExternalServices:LmsSsoSigningKey` (>= 32 بايت، بدون fallback لـ `SigningKey`) مع `alg: HS256`, `iss: "ERPSystemAPI"`, `aud: "DynamicProLearn"`, `token_type: "erp_sso"`, `jti: Guid`, `unique_name` مفردة، و`exp` 5 دقائق.
- [x] **التحقق من تفعيل جسر `window.DynamicERP` (`v2.5.0`) منذ الإقلاع (`base.component.ts`, `pages.service.ts`):** يدعم `getCapabilities()`, `getActiveScreen()`, `listUserPages()`, `navigateToScreen(screenId)`, و`getFreshSsoToken()` مع تحقق الصلاحيات الصارم (`pageAuthArray`).
- [x] **عدم وجود شرائط تشخيص SQL للمستخدمين:** تم التحقق من خلو الجداول من أي Debug SQL Banners وإخفاء عرض الـ SQL داخل الشات (`*ngIf="msg.sql && msg.showSql"`).
- [ ] **ضبط إعدادات الإنتاج الفعلية على خادم الـ ERP (Machine 2 عند الإطلاق):**
  - [ ] تعبئة `BackLMSCopilot` (`https://<LMS_DOMAIN>`), `UrlLMSCopilot` (`https://<LMS_DOMAIN>/ai`), و`CopilotBundleUrl` (`https://<LMS_DOMAIN>/lms-copilot.bundle.js`).
  - [ ] ضبط `ERP_SSO_SECRET` (>= 32 حرفاً) متطابقاً حرفياً مع `DynamicProLearn/deployment/.env`.
  - [ ] إضافة `https://<YOUR_ERP_PROD_ORIGIN>` إلى `CORS_ALLOWED_ORIGINS` (في `DynamicProLearn/deployment/.env`) و`CORS_ORIGINS` (في `LMS_CO_Pilot/.env`).
  - [ ] إذا فُرض `Content-Security-Policy` على مستوى IIS/Reverse Proxy، إضافة `https://<LMS_DOMAIN>` إلى `script-src` و`connect-src`.

---

## 7. اختبارات ما بعد النشر (Post-Deploy Verification & Smoke Tests)

- [ ] **فحص حالة الحاويات:** `docker ps` يظهر جميع الحاويات `healthy` / `Up`.
- [ ] **فحص صحة `DynamicProLearn`:** `GET https://<LMS_DOMAIN>/api/health` يعيد `200 OK` (`{"status":"ok","service":"LearnDynamicPro.API"}`).
- [ ] **فحص جاهزية `LMS_CO_Pilot`:** `GET https://<LMS_DOMAIN>/ai/ready` يعيد `200 OK` (`"ready": true`).
- [ ] **اختبار ERP SSO + منع إعادة التشغيل (`jti` Replay):**
  - [ ] `POST /api/Auth/erp-login` بتوكن `ssoToken` صالح يعيد `200 OK` مع `token` و`refreshToken`.
  - [ ] إعادة إرسال نفس التوكن بنفس الـ `jti` يعيد `401 Unauthorized`.
- [ ] **اختبار الدردشة الموحدة عبر SSE:** `POST https://<LMS_DOMAIN>/ai/v1/erp/chat/stream` يبث أحداث `token` و`done` فورياً دون تجميع (Buffering) من Nginx، ويعيد `sources` لأسئلة الدروس و`nav_action` لطلبات فتح الشاشات.
- [ ] **اختبار Webhook بين .NET وPython:** تعديل أو حفظ درس في LMS والتحقق من نجاح `POST /v1/webhooks/lesson-updated` في اللوج (`[WebhookDispatcher] OK`).
- [ ] **فحص المراقبة:** التحقق من `/metrics` ووصول البيانات إلى Prometheus (`127.0.0.1:9090`) وGrafana (`127.0.0.1:3001`).

---

## 8. سجل التحقق الحي بين الجهازين (Cross-Device E2E Verification Log — 2026-12-13)

تم تنفيذ اختبار تكامل حي كامل (`Cross-Device E2E`) بين جهاز الـ **ERP (Machine 2)** على `http://localhost:5000` وحاويات **Docker (Machine 1)** عبر Microsoft DevTunnel (`8080` / `8000`) وفحص جميع السجلات، وكانت النتيجة **نجاح 100% بدون أي أخطاء (`0 Errors / 0 Exceptions`)**:

| الاختبار / المكون | الحالة | الدليل المرصود في السجلات (`/app/logs/erp_sessions/` وDocker Logs) |
| :--- | :---: | :--- |
| **صحة الحاويات والربط** | ✅ ناجح | جميع الحاويات الـ 8 شغالة (`Up` / `healthy`) بدون أي إعادة تشغيل غير متوقعة. |
| **ERP SSO + CORS (`localhost:5000`)** | ✅ ناجح | `POST /api/Auth/erp-login` أعاد `200 OK` وحظر إعادة استخدام نفس الـ `jti` (`401`)، و`GET /api/student/copilot-filters` أعاد `200 OK`. |
| **مسح الكاش من الأدمن** | ✅ ناجح | `POST /api/admin/ai/cache/clear` -> `POST /v1/admin/cache/clear` (`200 OK`) مسح الـ Exact Cache وQdrant `semantic_cache`. |
| **البحث الهجين في الدروس (Hybrid RAG)** | ✅ ناجح | استعلام `"فاتورة مبيعات"` -> بحث Qdrant في `182ms` + Rerank في `0.18ms` + إرجاع `5` مصادر + الحفظ في `semantic_cache`. |
| **جسر التنقل (`window.DynamicERP`)** | ✅ ناجح | `DynamicERP.listScreens()` رجّع `821` شاشة؛ طلب `"شاشة فواتير المشتريات"` طابق `pageId=289` مباشرة (`0 LLM calls`) و`navigateToScreen(289) = true` و`getActiveScreen()` أكد `Purchases`. |
| **سؤال متابعة عام داخل الشاشة** | ✅ ناجح | سؤال `"اشرحلي الفرق بين الفاتورة النقدية والآجلة ببساطة"` من شاشة `Purchases` بثّ الاستجابة عبر SSE (`TTFT: 1283ms`, الإجمالي `2.57s`). |
| **المراقبة والتتبع (Observability)** | ✅ ناجح | كتابة آثار الجلسات بصيغة JSONL في `/app/logs/erp_sessions/` (`trc_7bm3xo`, `trc_r38wc4`, `trc_twtsoj`) وسحب `/metrics` عبر Prometheus بـ `200 OK`. |

**ملاحظات فنية رُصدت وتأكدت أثناء التجربة:**
1. **مهلة تحميل الحزمة (`Bundle Timeout`):** تم رفع مهلة تحميل `lms-copilot.bundle.js` في ملف `lms-copilot.component.ts` داخل مشروع الـ ERP من `5000ms` إلى `30000ms` لتفادي الانقطاع عند أول تحميل عبر الشبكة/الإنترنت.
2. **تطابق أسماء المستخدمين:** يجب وجود قيمة `dbo.Employee.LMSUsername` (أو `Username`) الخاصة بموظف الـ ERP داخل جدول `Users` في `DynamicProLearnDb` (تم تعديل مستخدم التجربة إلى `admin` فنجح الدخول فوراً).
