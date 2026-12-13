# 📘 دليل مسؤول نظام DynamicPro ERP — الوضع الحالي، التكامل، وما بعد التسليم

> **مُوجّه إلى:** المطور أو المهندس المسؤول عن مستودع وتشغيل **DynamicPro ERP (Machine 2)** فقط.  
> **الهدف:** تفهم بسرعة وبوضوح إيه اللي اتعمل جوه الـ ERP، إزاي بيتكلم مع سيرفر الـ LMS/AI، إيه المطلوب منك وقت الـ Deploy للإنتاج، وإزاي تحل أي مشكلة أو تفصل المساعد بأمان لو احتجت.  
> *(ملف تفصيلات السيرفرات وDocker بالكامل عند فريق DevOps / LMS في `TEAM_HANDOFF_DEPLOY_AND_INTEGRATION_GUIDE.md` و`PRE_DEPLOY_CHECKLIST.md`.)*

---

## 1. ملخص الوضع الحالي (الصورة الكبيرة ببساطة)

نظام **DynamicPro ERP** لا يُشغّل بداخله أي موديلات ذكاء اصطناعي أو Python أو قواعد بيانات متجهات (Vector DB). كل الشغل الثقيل بيحصل على سيرفر **LMS & AI** المنفصل.  
دور الـ **ERP** كله هو **3 حاجات فقط**:
1. إصدار توكن دخول مؤقت آمن (صلاحيته <= 5 دقائق) للموظف اللي فاتح الـ ERP عبر `LMSController.cs`.
2. تحميل واجهة المساعد الخفيفة `<lms-ai-copilot>` من رابط الإنتاج (`lms-copilot.bundle.js`).
3. توفير جسر المتصفح `window.DynamicERP` (`v2.5.0`) عشان المساعد يعرف الشاشة الحالية ويتنقل فقط للشاشات اللي الموظف معاه صلاحية عليها.

```mermaid
flowchart LR
    subgraph ERP["سيرفر ومتصفح الـ ERP (مسؤوليتك)"]
        ERPNet["LMSController.cs (.NET)\nيوقّع ssoToken (HS256, 5m)"]
        ERPUI["Angular ERP + جسر window.DynamicERP\n(يفحص pageAuthArray قبل أي تنقل)"]
        Widget["وسم <lms-ai-copilot>\n(محمّل من سيرفر الـ LMS)"]
        ERPNet -->|"ssoToken"| ERPUI
        ERPUI --- Widget
    end

    subgraph LMS["سيرفر الـ LMS & AI (مسؤولية فريق LMS/DevOps)"]
        Nginx["Nginx HTTPS Reverse Proxy"]
        DPL["DynamicProLearn (.NET + Angular)\nيتحقق من ssoToken + jti\nويسلّم lms-copilot.bundle.js"]
        AI["LMS_CO_Pilot (Python AI + Qdrant)\nبحث الدروس + اقتراح التنقل SSE"]
        Nginx --> DPL
        Nginx -->|"/ai/"| AI
    end

    Widget -->|"HTTPS: تحميل Bundle + Auth SSO"| Nginx
    Widget -->|"HTTPS SSE: الدردشة الذكية"| Nginx
```

**حالة الاختبار:** تم بالفعل اختبار الربط الحي الكامل (`Cross-Device E2E`) بين جهاز الـ ERP على `http://localhost:5000` وسيرفر الـ LMS/AI في Docker، والـ 4 اختبارات نجحت **100% بدون أي أخطاء (`0 Errors`)**.

---

## 2. التعديلات الموجودة في مستودع الـ ERP (`feat/ai-and-lms-copilot-integrated`)

كل التعديلات الخاصة بالتكامل مجمّعة في **5 ملفات فقط** على برانش `feat/ai-and-lms-copilot-integrated`:

| الملف | الوظيفة والتعديلات المطبّقة |
| :--- | :--- |
| `BackEnd/ERPWebApi/Controllers/LMSController.cs` | قراءة روابط الإنتاج (`BackLMSCopilot`, `UrlLMSCopilot`, `CopilotBundleUrl`) بدون `devtunnels.ms` أو fallback محلي في الإنتاج؛ إزالة المستخدم التجريبي `"support"` ليعتمد على `LMSUsername` أو `Username` الفعلي؛ توقيع JWT بـ `ERP_SSO_SECRET` (أو `ExternalServices:LmsSsoSigningKey` بطول >= 32 حرف بدون Fallback لمفتاح الـ ERP) وبالقيم الثابتة: `alg=HS256`, `iss="ERPSystemAPI"`, `aud="DynamicProLearn"`, `token_type="erp_sso"`, `jti` فريد، `unique_name` مفردة، `exp=5m`. |
| `FrontEnd/src/app/shared/masterComponents/lms-copilot/lms-copilot.component.html` | تضمين `<lms-ai-copilot>` بسمة `use-unified-chat="true"`، وتمرير `[attr.sso-token]` و`[attr.active-screen-key]`، واستبدال `'Test_Screen_01'` بـ `'DEFAULT_SCREEN'`، مع `inline="true" hide-header="true"` (لاحتوائه داخل نافذة المساعد `.ai-chat-window--lms`)، وبدون تمرير `u` أو `p`. |
| `FrontEnd/src/app/shared/masterComponents/lms-copilot/lms-copilot.component.ts` | تحميل `lms-copilot.bundle.js` من `CopilotBundleUrl` (أو `<BackLMSCopilot>/lms-copilot.bundle.js`) بمهلة `30000ms` (30 ثانية) بدون fallback محلي في `environment.production`، والربط مع جسر `window.DynamicERP`. |
| `FrontEnd/src/app/shared/services/pages.service.ts` | توحيد جسر `window.DynamicERP` (`v2.5.0`): `getCapabilities()`, `getActiveScreen()`, `listUserPages()`, و`navigateToScreen(screenId)` مع التحقق الصارم من صلاحيات المستخدم (`pageAuthArray`, `ShowData !== false`, `Disable !== true`). |
| `FrontEnd/src/app/layout/base/base.component.ts` | تفعيل جسر `window.DynamicERP` (`v2.5.0`) منذ إقلاع الـ ERP ودعم `getFreshSsoToken()`. |

*(تم التحقق سابقاً أيضاً من خلو واجهة الـ ERP من أي شرائط Debug SQL للمستخدمين، وإخفاء SQL في الشات عبر `*ngIf="msg.sql && msg.showSql"`.)*

---

## 3. مين مسؤول عن إيه؟ (توزيع المسؤوليات)

| مسؤوليتك أنت (فريق DynamicPro ERP) | مسؤولية فريق LMS / DevOps |
| :--- | :--- |
| - دمج فرع `feat/ai-and-lms-copilot-integrated` بعد مراجعة آخر تعديلات الاختبار والتأكد من نظافة الـ config.<br>- وضع إعدادات الإنتاج الـ 4 في بيئة الـ ERP خارج Git.<br>- إرسال Origin الـ ERP النهائي (`https://<erp-domain>`) لفريق LMS لإضافته في CORS.<br>- التأكد أن `dbo.Employee.LMSUsername` (أو `Username`) متزامن مع أسماء المستخدمين في `DynamicProLearnDb`.<br>- صيانة صلاحيات الشاشات في `pageAuthArray` وجسر `window.DynamicERP`. | - تشغيل وصيانة Docker، SQL Server، PostgreSQL، Qdrant، والذكاء الاصطناعي.<br>- توفير HTTPS/TLS عبر Nginx وملف `lms-copilot.bundle.js`.<br>- إضافة Origin الـ ERP في `CORS_ALLOWED_ORIGINS` و`CORS_ORIGINS`.<br>- إدارة مفاتيح Gemini/Groq، التقييم بـ Ragas، ومراقبة Prometheus/Grafana. |

---

## 4. اللي مطلوب منك وقت الـ Deploy للإنتاج (Go-Live Checklist للـ ERP)

1. **إغلاق فرع الـ ERP ودمجه:**
   - تأكد من عمل `commit` لتعديل مهلة الـ `30000ms` في `lms-copilot.component.ts` وأي تنظيف متبقي بعد التجربة.
   - تأكد إن قاعدة البيانات المحلية/Git مفيهاش أي روابط `devtunnels.ms` أو أسرار اختبار ثابتة.
   - اعمل Merge لفرع `feat/ai-and-lms-copilot-integrated` في فرع الإنتاج المعتمد للـ ERP، واتأكد من نجاح `dotnet build -c Release` و`ng build --configuration=production`.
2. **ضبط الإعدادات الـ 4 على خادم الـ ERP (خارج Git — في `Environment Variables` أو `appsettings.Production.json` المحمي):**
   - `BackLMSCopilot` = `https://<LMS_PROD_DOMAIN>`
   - `UrlLMSCopilot` = `https://<LMS_PROD_DOMAIN>/ai`
   - `CopilotBundleUrl` = `https://<LMS_PROD_DOMAIN>/lms-copilot.bundle.js`
   - `ERP_SSO_SECRET` (أو `ExternalServices:LmsSsoSigningKey`) = **نفس القيمة الحرفية** (>= 32 حرفاً) المضبوطة في `DynamicProLearn/deployment/.env`.
3. **تنسيق CORS مع فريق LMS/DevOps:**
   - ابعتلهم رابط الـ Origin الفعلي للـ ERP في الإنتاج (مثال: `https://erp.company.com`) عشان يضيفوه في `CORS_ALLOWED_ORIGINS` و`CORS_ORIGINS`.
4. **مراجعة `Content-Security-Policy` (لو موجود في IIS / Reverse Proxy):**
   - الكود نفسه لا يفرض CSP مقيد؛ لكن لو السيرفر بيضيف Header الـ `Content-Security-Policy`، لازم تضيف `<LMS_PROD_DOMAIN>` داخل `script-src` (لتحميل الـ Bundle) و`connect-src` (لطلبات الـ API والـ SSE).
5. **مزامنة أسماء المستخدمين:**
   - تأكد أن كل موظف يستخدم المساعد له `LMSUsername` (أو `Username`) موجود فعلاً في جدول `Users` داخل `DynamicProLearnDb`، وإلا المساعد هيظهر مخفي (`showCopilot = false`) أو الدخول التلقائي هيرفضه.

---

## 5. إيه اللي بيحصل يومياً وقت التشغيل (Runtime Flow)

1. الموظف بيفتح الـ ERP -> `LMSController.cs` يتأكد أن الموظف له `LMSUsername`/`Username` صالح ويوقّع `ssoToken` (صلاحيته 5 دقائق وفيه `jti` يستخدم مرة واحدة فقط).
2. Angular الـ ERP يقرأ `CopilotBundleUrl` ويحمّل `lms-copilot.bundle.js` من سيرفر الـ LMS (بمهلة 30 ثانية) ويعرض وسم `<lms-ai-copilot>`.
3. أول ما الودجت يشتغل، يبعت `ssoToken` إلى `POST /api/Auth/erp-login` على الـ LMS فيرجع له `JWT` + `Refresh Token` (ولو الـ `jti` اتبعت مرتين بيترفض بـ `401 Unauthorized`).
4. الموظف يفتح الشات -> الجسر `window.DynamicERP` يبعت الشاشة الحالية `getActiveScreen()` وقائمة الشاشات المصرح بها للموظف `listUserPages()` إلى الـ AI Engine via SSE.
5. لو المستخدم طلب فتح شاشة (مثل *"افتحلي شاشة فواتير المشتريات"*), الـ AI بيرجع `nav_action`، والـ ERP نفسه هو اللي بينفذ `navigateToScreen(pageId)` **بعد** ما يتأكد من `pageAuthArray`.

---

## 6. الأمان والتعطيل الآمن (Safe Fallback / Kill-Switch)

- **لو سيرفر الـ LMS أو الـ AI وقع لأي سبب:** نظام الـ ERP **لا يتأثر نهائياً**. أقصى ما يحدث هو فشل تحميل `lms-copilot.bundle.js` أو فشل طلب الشات داخل نافذة المساعد فقط، وشاشات الـ ERP كلها تشتغل بشكل طبيعي 100%.
- **لو حبيت توقف ظهور المساعد مؤقتاً من غير ما تعدّل كود:** فرّغ قيمة `CopilotBundleUrl` / `BackLMSCopilot` من إعدادات السيرفر أو ارجع لنقطة الـ `showCopilot = false` عند غياب التوكن/الإعدادات، وبعدها شاشات الـ ERP تكمل من غير تحميل الودجت.

---

## 7. أشهر الأعطال وحلها السريع (Quick Troubleshooting)

| العرض / المشكلة | السبب الغالب | الحل السريع |
| :--- | :--- | :--- |
| أيقونة المساعد مش ظاهرة خالص | `LMSUsername`/`Username` فاضي، أو `CopilotBundleUrl` مش مضبوط أو حصل Timeout (> 30s) | راجع Response endpoint بتاع `LMSController` وافتح تبويب Console/Network للتأكد من تحميل `lms-copilot.bundle.js` (`200 OK`). |
| خطأ `401 Unauthorized` على `/api/Auth/erp-login` | عدم تطابق `ERP_SSO_SECRET`، أو اختلاف `iss`/`aud`/`token_type`، أو فرق وقت > 5 دقايق بين السيرفرين، أو الاسم غير موجود في `DynamicProLearnDb`، أو إعادة استخدام `jti` | طابق `ERP_SSO_SECRET` حرفياً مع فريق LMS، اتأكد من مزامنة ساعة السيرفر (NTP)، وتأكد إن `LMSUsername` موجود في `DynamicProLearnDb.Users`. |
| خطأ CORS في الـ Console | Origin الـ ERP (`https://erp.company.com`) مش مضاف في الـ LMS/AI | ابعت Origin الـ ERP الدقيق لفريق LMS يضيفه في `CORS_ALLOWED_ORIGINS` و`CORS_ORIGINS` ويعيد تشغيل الحاويات. |
| المساعد موجود بس بيرفض فتح شاشة معينة | الشاشة مش متاحة في `pageAuthArray` أو `ShowData === false` أو `Disable === true` | ده سلوك أمان مقصود؛ راجع صلاحية الموظف على الشاشة في نظام الـ ERP. |
| المتصفح بيمنع تحميل السكربت أو الشات (`CSP Error`) | تفعيل `Content-Security-Policy` من IIS/Nginx الـ ERP بدون سماح لنطاق الـ LMS | أضف `https://<LMS_PROD_DOMAIN>` في `script-src` و`connect-src`. |

---

## 8. إيه اللي جاي بعدين (ملاحظة مستقبلية عن MCP)

محرك الذكاء الاصطناعي بيحتوي على طبقة اختيارية متطورة لقراءة بيانات حية من الـ ERP (**MCP Read-Only Tools**)، لكنها **معطلة تماماً حالياً (`MCP_ENABLED=false`)** ومش بتشتغل ولا بتتصل بأي Endpoint جوه الـ ERP. لو الإدارة قررت تفعيلها في مرحلة قادمة، هيتطلب وقتها تفعيل خادم MCP وOAuth 2.0/PKCE بالتنسيق المشترك بين الفريقين — ولحد ما ده يحصل، **مفيش أي تعديل مطلوب على الـ ERP بخصوصها**.
