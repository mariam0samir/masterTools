# ربط الطلبات والرسايل بالإيميل و Google Sheet

كل طلب أو رسالة من الموقع بيروح لحاجتين مع بعض:
1. **Google Form ← Google Sheet**: الطلب بيتسجّل في سطر، وجوجل بيبعتلك إيميل «رد جديد». مجاني ومن غير حد.
2. **EmailJS**: إيميل فيه تفاصيل الطلب كاملة. أول 200 في الشهر مجانًا.
   لو الـ 200 خلصوا، الإيميل بيتبعت بـ FormSubmit (`VITE_FORM_EMAIL`)، والطلب برضه متسجّل في الشيت.

---

## الجزء الأول: Google Form (حوالي 5 دقايق)
1. ادخلي https://forms.google.com بحساب `mastertools012@gmail.com` ← **Blank form**، وسمّيه «طلبات MASTER TOOLS».
2. اعملي **8 أسئلة** نوعها **Short answer** (وخلي «المنتجات» و«الرسالة» **Paragraph**)، ومش Required:
   `نوع الطلب` · `رقم الطلب` · `الاسم` · `الموبايل` · `العنوان` · `المنتجات` · `الإجمالي` · `الرسالة`
3. تاب **Responses**:
   - **Link to Sheets** ← **Create** (ده الشيت اللي الطلبات هتتسجّل فيه)
   - النقط التلاتة ⋮ ← **Get email notifications for new responses**
4. النقط التلاتة اللي فوق خالص ⋮ ← **Get pre-filled link**، واكتبي في كل خانة الكلمة دي بالظبط:

   | السؤال | اكتبي |
   |---|---|
   | نوع الطلب | `type` |
   | رقم الطلب | `order` |
   | الاسم | `name` |
   | الموبايل | `phone` |
   | العنوان | `address` |
   | المنتجات | `products` |
   | الإجمالي | `total` |
   | الرسالة | `message` |

   ← **Get link** ← **COPY LINK**
5. في `.env` (وفي Vercel):
   ```
   VITE_GFORM=اللينك اللي نسختيه
   ```

---

## الجزء التاني: EmailJS (حوالي 5 دقايق)
1. اعملي حساب مجاني على https://www.emailjs.com
2. **Email Services ← Add New Service ← Gmail ← Connect Account** (اختاري `mastertools012@gmail.com`) ← **Create Service**
   ← انسخي **Service ID** (زي `service_xxxxx`)
3. **Email Templates ← Create New Template**:
   - **Subject**: `{{subject}}`
   - **Content**: دوسي **Edit Content ← Code Editor** وامسحي اللي فيه والصقي:
     ```
     {{{html}}}
     ```
     (تلات أقواس — مهمين)
   - على اليمين: **To Email** = `mastertools012@gmail.com` · **Reply To** = `{{reply_to}}`
   - **Save** ← انسخي **Template ID** (زي `template_xxxxx`)
4. **Account ← General ← Public Key** ← انسخيه
5. في `.env` (وفي Vercel):
   ```
   VITE_EMAILJS_SERVICE=service_xxxxx
   VITE_EMAILJS_TEMPLATE=template_xxxxx
   VITE_EMAILJS_KEY=المفتاح
   ```

---

بعد ما تعدّلي `.env`: في التيرمينال `Ctrl+C` وبعدين `npm run dev`.
وفي Vercel: Settings ← Environment Variables ← زوّدي نفس الأسماء ← Redeploy.
