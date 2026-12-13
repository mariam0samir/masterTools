# ربط الفورمز بـ Google (مجاني)

كل طلب أو رسالة من الموقع:
- بيوصلك **إيميل** على Gmail بتاعك
- وبيتسجّل **سطر في Google Sheet** (صفحة «الطلبات» وصفحة «الرسائل»)

## الخطوات (مرة واحدة بس)
1. ادخلي على Google Sheets بحساب `mastertools012@gmail.com` واعملي شيت جديد اسمه **MASTER TOOLS — الطلبات**.
2. من فوق: **Extensions ← Apps Script**.
3. امسحي الكود اللي في الصفحة، والصقي كل محتوى ملف `Code.gs` اللي هنا، واضغطي **Save** (أيقونة الديسك).
4. من القايمة اللي فوق اختاري الدالة **testSetup** واضغطي **Run**:
   - هيطلب صلاحيات ← **Review permissions** ← اختاري الحساب
   - لو ظهر «Google hasn't verified this app» ← **Advanced** ← **Go to … (unsafe)** ← **Allow**
     (ده طبيعي لأنه سكريبت إنتي اللي عاملاه)
   - المفروض يوصلك إيميل «تجربة MASTER TOOLS» ويظهر سطر في صفحة «الرسائل».
5. **Deploy ← New deployment**:
   - النوع (الترس): **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** ← انسخي **Web app URL** (بيبدأ بـ `https://script.google.com/macros/s/…/exec`)
6. حطي اللينك في `.env`:
   ```
   VITE_GOOGLE_SCRIPT=https://script.google.com/macros/s/…/exec
   ```
   وفي Vercel ← Settings ← Environment Variables بنفس الاسم، وبعدين Redeploy.

## لو عدّلتي الكود بعدين
**Deploy ← Manage deployments ← ✏️ ← Version: New version ← Deploy** (اللينك بيفضل زي ما هو).
