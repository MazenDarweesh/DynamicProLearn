# 🚀 دليل النشر السريع — Deploy Runbook (`DynamicProLearn` + `LMS_CO_Pilot` + `ERP`)

> **مُوجّه إلى:** مهندس الـ **Deploy / DevOps** المسؤول عن تشغيل سيرفر الـ LMS والـ AI وربطه مع سيرفر **DynamicPro ERP**.  
> **الهدف:** خطوات عملية مختصرة وجاهزة للتنفيذ من الصفر حتى اختبار التشغيل الكامل في الإنتاج.

---

## 1. المتطلبات قبل البدء (Pre-requisites)

تأكد من توفر الآتي على سيرفر الإنتاج:
- **Docker** + **Docker Compose v2** (`docker compose version`).
- **Nginx / Reverse Proxy** بشهادة **HTTPS/TLS** صالحة.
- **نطاقان HTTPS:** نطاق للمنصة والـ AI (`https://<LMS_DOMAIN>`)، ونطاق للـ ERP (`https://<ERP_DOMAIN>`).
- **مفاتيح الذكاء الاصطناعي:**
  - `GEMINI_API_KEY` (يُفضّل الباقة المدفوعة **Paid Tier** لتفادي حدود `429`)، مع `GEMINI_MODEL=gemini-3.5-flash-lite`.
  - `GROQ_API_KEY`.
- **صورتا Docker جاهزتان:**
  - `mazendarweesh/dynamicprolearn:latest`
  - `mazendarweesh/lms-copilot:latest`

---

## 2. توليد وتطابق الأسرار المشتركة (Shared Secrets Alignment)

ولّد 4 مفاتيح عشوائية قوية (طول كل واحد >= 32 حرفاً):

```bash
openssl rand -hex 32
```

**هذه الـ 4 أسرار يجب أن تتطابق حرفياً بين الأنظمة حسب الجدول:**

| السر | `DynamicProLearn` (`deployment/.env`) | `LMS_CO_Pilot` (`.env`) | `DynamicPro ERP` (خادم الـ ERP) |
| :--- | :--- | :--- | :--- |
| **سر JWT العام** | `JWT_SECRET` | `JWT_SECRET` | — |
| **توكن الخدمة الداخلي** | `AI_SERVICE_TOKEN` | `SERVICE_TOKEN` | — |
| **سر توقيع الويب هوك** | `AI_WEBHOOK_SECRET` | `LMS_WEBHOOK_SECRET` | — |
| **سر الدخول الموحد (SSO)** | `ERP_SSO_SECRET` | — | `ERP_SSO_SECRET` (أو `ExternalServices:LmsSsoSigningKey`) |

---

## 3. ملفات البيئة المطلوبة (`.env`) على السيرفر

### أولاً: `DynamicProLearn/deployment/.env`
انسخ القالب `deployment/.env.example` إلى `deployment/.env` واضبط القيم الأساسية التالية:

```env
IMAGE_TAG=latest
APP_PORT=8080

# أضف نطاق الـ LMS ونطاق الـ ERP مفصولين بفاصلة
CORS_ALLOWED_ORIGINS=https://<LMS_DOMAIN>,https://<ERP_DOMAIN>
# اتركه false خلف Nginx (Nginx ينهي HTTPS)
USE_HTTPS_REDIRECTION=false

MSSQL_SA_PASSWORD=<كلمة_مرور_قوية_لـ_SQL_Server>

JWT_SECRET=<سر_JWT_المشترك_32+_حرف>
JWT_ISSUER=DynamicProLearn
JWT_AUDIENCE=DynamicProLearnClient
JWT_EXPIRY_MINUTES=60

ERP_SSO_SECRET=<سر_ERP_SSO_المطابق_للـ_ERP_32+_حرف>
ERP_SSO_ISSUER=ERPSystemAPI
ERP_SSO_AUDIENCE=DynamicProLearn
ERP_SSO_MAX_LIFETIME_MINUTES=5
ALLOW_LEGACY_ERP_LOGIN=false

AI_BASE_URL=http://lms_copilot_api:8000
AI_SERVICE_TOKEN=<نفس_SERVICE_TOKEN>
AI_WEBHOOK_URL=http://lms_copilot_api:8000/v1/webhooks/lesson-updated
AI_WEBHOOK_SECRET=<نفس_LMS_WEBHOOK_SECRET>
```

### ثانياً: `LMS_CO_Pilot/.env`
انسخ القالب `.env.example` إلى `.env` واضبط القيم الأساسية التالية:

```env
PROJECT_NAME="LMS AI Co-Pilot"
ENVIRONMENT="production"
API_PORT=8000

CHAT_LLM_PROVIDER="google"
CHAT_LLM_MODEL=""
GEMINI_API_KEY="<مفتاح_Gemini_المدفوع>"
GEMINI_MODEL="gemini-3.5-flash-lite"
GROQ_API_KEY="<مفتاح_Groq>"
ANTHROPIC_API_KEY=""

POSTGRES_USER="postgres"
POSTGRES_PASSWORD="<كلمة_مرور_قوية_لـ_PostgreSQL>"
POSTGRES_DB="lms_co_pilot"
DATABASE_URL="postgresql://postgres:<نفس_كلمة_مرور_PostgreSQL>@localhost:5432/lms_co_pilot"

QDRANT_URL="http://localhost:6333"
QDRANT_API_KEY=""
QDRANT_COLLECTION="learning_content"

LMS_BASE_URL="http://dynamicprolearn-app:8080"
SERVICE_TOKEN="<نفس_AI_SERVICE_TOKEN>"
LMS_WEBHOOK_SECRET="<نفس_AI_WEBHOOK_SECRET>"
JWT_SECRET="<نفس_JWT_SECRET>"
JWT_ALGORITHM="HS256"
CORS_ORIGINS="https://<LMS_DOMAIN>,https://<ERP_DOMAIN>"
ALLOWED_HOSTS="*"

# معطّل افتراضياً حتى التفعيل لاحقاً
MCP_ENABLED=false

GRAFANA_ADMIN_USER="admin"
GRAFANA_ADMIN_PASSWORD="<كلمة_مرور_قوية_لـ_Grafana>"

SEMANTIC_CACHE_ENABLED=true
EXACT_CACHE_ENABLED=true
INTENT_ROUTER_ENABLED=true
RERANKER_MODEL_NAME="miniReranker_arabic_v1"
RATE_LIMIT_ENABLED=true
MOCK_LMS=false
METRICS_ENABLED=true
```

---

## 4. تشغيل الحاويات بالترتيب الصحيح (Startup Order)

> ⚠️ **مهم:** يجب تشغيل `DynamicProLearn` **أولاً** لأنه ينشئ شبكة `dynamicprolearn-network` التي ينضم إليها `LMS_CO_Pilot`.

*(في حالة السيرفر المعزول بدون إنترنت، حمّل الصور أولاً بـ `docker load -i dynamicprolearn.tar` و`docker load -i lms-copilot.tar`.)*

```bash
# 1) سحب الصور (إذا كان متصلاً بـ Docker Hub)
docker pull mazendarweesh/dynamicprolearn:latest
docker pull mazendarweesh/lms-copilot:latest

# 2) تشغيل DynamicProLearn أولاً (ينشئ الشبكة و SQL Server و التطبيق :8080)
cd /opt/dynamicprolearn
docker compose -f deployment/docker-compose.yml --env-file deployment/.env up -d

# 3) تشغيل LMS_CO_Pilot ثانياً (API :8000 و Postgres و Qdrant و Prometheus و Grafana)
cd /opt/lms-copilot
docker compose --env-file .env up -d
```

---

## 5. إعداد Nginx (HTTPS + SSE) والجدار الناري (Firewall)

1. استخدم القالب الجاهز `deployment/nginx.conf` واستبدل `lms.example.com` بـ `<LMS_DOMAIN>` ومسار شهادة SSL:
   - المسار `/` ➔ `http://dynamicprolearn-app:8080`
   - المسار `/ai/` ➔ `http://lms_copilot_api:8000/`
   - *(لو Nginx مثبّت على السيرفر نفسه خارج شبكة Docker: اربط `APP_PORT`/`API_PORT` بـ `127.0.0.1` في Compose، وعدّل upstreams في `nginx.conf` إلى `127.0.0.1:8080` و`127.0.0.1:8000`.)*
2. **تأكد من وجود إعدادات SSE التالية على `/ai/` في Nginx (موجودة بالفعل في `deployment/nginx.conf`):**
   ```nginx
   proxy_http_version 1.1;
   proxy_set_header Connection "";
   proxy_buffering off;
   proxy_cache off;
   proxy_read_timeout 120s;
   proxy_send_timeout 120s;
   ```
3. **الجدار الناري (Firewall / UFW / Security Group):**
   - افتح للخارج: **`443`** (و **`80`** للتحويل إلى `443`) فقط.
   - أغلق للخارج: **`8080`**, **`8000`**, وجميع منافذ قواعد البيانات والمراقبة (`1433`, `5432`, `6333`, `9090`, `3001` المربوطة أصلاً على `127.0.0.1`).

---

## 6. الربط مع سيرفر الـ ERP (الإعدادات الـ 4 فقط)

زوّد فريق أو خادم **DynamicPro ERP** بالقيم الـ 4 التالية (خارج Git):

1. `BackLMSCopilot`: `https://<LMS_DOMAIN>`
2. `UrlLMSCopilot`: `https://<LMS_DOMAIN>/ai`
3. `CopilotBundleUrl`: `https://<LMS_DOMAIN>/lms-copilot.bundle.js`
4. `ERP_SSO_SECRET` (أو `ExternalServices:LmsSsoSigningKey`): **نفس السر الموجود في `DynamicProLearn/deployment/.env`**

**نقطتان إلزاميتان من جهة الـ ERP:**
- لو خادم الـ ERP (IIS / Proxy) يفرض `Content-Security-Policy`، أضف `https://<LMS_DOMAIN>` في `script-src` و`connect-src`.
- اسم المستخدم في الـ ERP (`dbo.Employee.LMSUsername` أو `Username`) لازم يكون موجوداً في جدول `Users` داخل قاعدة بيانات `DynamicProLearnDb`.

---

## 7. اختبار التشغيل السريع بعد الـ Deploy (5 دقائق)

```bash
# 1) كل الحاويات (8 حاويات) Up / healthy
docker ps

# 2) صحة منصة DynamicProLearn وحزمة الودجت
curl -f https://<LMS_DOMAIN>/api/health
curl -I https://<LMS_DOMAIN>/lms-copilot.bundle.js

# 3) جاهزية محرك الذكاء الاصطناعي
curl -f https://<LMS_DOMAIN>/ai/ready
```

**الاختبار النهائي من داخل متصفح الـ ERP (`https://<ERP_DOMAIN>`):**
1. تظهر أيقونة المساعد وتفتح النافذة بدون أخطاء.
2. يسجّل الدخول تلقائياً (SSO) بدون إظهار شاشة Login.
3. اسأل سؤالاً عن درس فتظهر الإجابة متدفقة (SSE) مع روابط الدقائق والثواني.
4. اكتب: **"افتحلي شاشة فواتير المشتريات"** فيفتح الشاشة تلقائياً داخل الـ ERP.
