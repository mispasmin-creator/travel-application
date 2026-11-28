# Google Apps Script Setup Guide (Code.gs)

यह गाइड आपको Google Sheets में Google Apps Script backend सेटअप और डिप्लॉय करने में मदद करेगा।

---

## Step 1: Google Sheet खोलें और Apps Script में जाएं
1. अपना Google Sheet खोलें (Google Drive में एक नया Google Spreadsheet बना सकते हैं)।
2. ऊपर मेन्यू बार में **Extensions** पर क्लिक करें और **Apps Script** चुनें।

---

## Step 2: Code.gs कोड पेस्ट करें
1. Apps Script एडिटर में जो पहले से कोड है उसे डिलीट करें।
2. [`apps-script/Code.gs`](file:///c:/Users/USER/OneDrive/Desktop/Travel%20fms/apps-script/Code.gs) फाइल का पूरा कोड कॉपी करके वहां पेस्ट करें।
3. **Save** (Ctrl + S या डिस्क आइकॉन) पर क्लिक करें।

---

## Step 3: एक क्लिक में शीट्स सेटअप करें (setupSheet Run करें)
1. ऊपर टूलबार में फंक्शन ड्रॉपडाउन में **`setupSheet`** सेलेक्ट करें।
2. **Run** बटन दबाएं।
3. पहली बार रन करने पर Google आपसे **Permissions** (Review permissions) मांगेगा:
   - अपना Google Account चुनें
   - **Advanced** पर क्लिक करें
   - **Go to Untitled project (unsafe)** पर क्लिक करें
   - **Allow** पर क्लिक करें
4. यह ऑटोमैटिकली आपके Google Spreadsheet में:
   - **`FMS`** शीट (पूरे 54 कॉलम हेडर के साथ)
   - **`Users`** शीट (admin, indent_officer, ticket_agent, accounts यूज़र्स और उनकी अनुमतियों के साथ)
   तैयार कर देगा!

---

## Step 4: Web App की तरह Deploy करें (Critical)
1. ऊपर दाईं तरफ नीले **Deploy** बटन पर क्लिक करें और **New deployment** चुनें।
2. गियर आइकॉन (Select type) पर क्लिक करके **Web app** चुनें।
3. सेटिंग्स इस तरह रखें:
   - **Description**: `Travel FMS Backend v1`
   - **Execute as**: `Me (your email address)`
   - **Who has access**: **`Anyone`** ⚠️ (यह चुनना बहुत ज़रूरी है ताकि वेब ऐप बिना Google Login ब्लॉक के काम कर सके)
4. **Deploy** पर क्लिक करें।
5. आपको **Web app URL** मिलेगा जो इस तरह दिखता है:
   `https://script.google.com/macros/s/AKfycb.../exec`
6. इस URL को कॉपी कर लें।

---

## Step 5: Web App URL को React ऐप में जोड़ें
आप 2 तरीकों से URL जोड़ सकते हैं:

### तरीका 1: सीधे UI से (सबसे आसान)
- React ऐप में ऊपर दाएँ कोने में स्थित **Backend Settings** (या Connection Status बटन) पर क्लिक करें।
- अपना Web App URL पेस्ट करें और **Save & Test Connection** दबाएं!

### तरीका 2: `.env` फाइल में
- प्रोजेक्ट के `.env` फाइल में पेस्ट करें:
  ```env
  VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
  ```
