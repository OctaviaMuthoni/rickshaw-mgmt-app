# 🛺 TukTrack — Rickshaw Fleet Management System

A Vue 3 + Firebase web application for managing a single-owner rickshaw fleet.
Records M-Pesa remittances and expenses, auto-extracts payment data from SMS,
and provides real-time P&L, deficit, and performance reports.

---

## Features

| Module | Description |
|---|---|
| **Dashboard** | Live fleet overview — revenue, expenses, net profit, performance per vehicle |
| **Remittances** | Paste M-Pesa SMS → auto-extracts date, amount, transaction code; computes deficit/surplus |
| **Expenses** | Log maintenance, legal, fuel, insurance costs per vehicle; optional M-Pesa parsing |
| **Reports** | P&L table, bar/doughnut charts, deficit drill-down, date & plate filters |
| **Settings** | Add rickshaws, operators, manage holidays (half-remit days) |

### Business Rules
- **Sunday** — no remittance expected (zero)
- **Holiday** — half daily remittance expected
- **Normal day** — full daily remittance
- Deficit = expected − paid (when underpaid)
- Surplus = paid − expected (when overpaid)

---

## Quick Start

### 1. Prerequisites
- Node.js ≥ 18
- A Firebase project (free Spark plan works)

### 2. Install dependencies
```bash
npm install
```

### 3. Create your Firebase project
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → follow the wizard
3. Enable **Firestore Database** (Start in test mode, then apply rules later)
4. Enable **Authentication** → Sign-in providers → **Email/Password** (or Google)

### 4. Configure Firebase credentials
Open `src/firebase.js` and replace the placeholder values:

```js
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
}
```

You find these values in:
**Firebase Console → Project Settings → Your apps → Web app → SDK setup and configuration**

### 5. Deploy Firestore security rules
Install Firebase CLI and deploy:
```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # choose your project
firebase deploy --only firestore:rules
```

### 6. Run locally
```bash
npm run dev
```
Open http://localhost:5173

### 7. Build for production
```bash
npm run build
# Deploy the dist/ folder to Firebase Hosting, Netlify, or Vercel
```

---

## Firestore Collections

| Collection | Description |
|---|---|
| `rickshaws` | Vehicle records — plate, daily_remit, operator |
| `operators` | Driver records — name, phone, national_id |
| `remittances` | M-Pesa payments — amount, date, deficit, surplus |
| `expenses` | Costs — category, description, amount |
| `holidays` | Half-remit dates |

The app auto-seeds demo data (3 rickshaws, 3 operators, Kenya 2026 holidays)
on first run if the database is empty.

---

## M-Pesa SMS Formats Supported

**Incoming (operator pays owner):**
```
SHJ1234ABC Confirmed. You have received Ksh700 from JOHN KAMAU 0712345678 on 20/5/26 at 8:00 AM
```

**Outgoing (owner pays expense):**
```
SHJ9001AAA Confirmed. Ksh1500 sent to TYRE CENTRE 0700000001 on 18/5/26 at 2:00 PM
```

The parser extracts:
- Transaction code (10-char alphanumeric)
- Amount (Ksh/KES/Kes prefix)
- Date (DD/MM/YY or DD/MM/YYYY format)

---

## Project Structure

```
rickshaw-mgmt/
├── index.html
├── vite.config.js
├── package.json
├── firestore.rules
└── src/
    ├── main.js
    ├── App.vue               ← shell + sidebar
    ├── firebase.js           ← ⚠ PUT YOUR CREDENTIALS HERE
    ├── assets/main.css
    ├── router/index.js
    ├── stores/main.js        ← Pinia + Firestore realtime
    ├── utils/mpesa.js        ← SMS parser + business logic
    └── views/
        ├── Dashboard.vue
        ├── Remittance.vue
        ├── Expenses.vue
        ├── Reports.vue
        └── Settings.vue
```

---

## Customisation

| What | Where |
|---|---|
| Daily remit amount per rickshaw | Settings → Rickshaws (or directly in Firestore) |
| Add/remove holidays | Settings → Holidays |
| Change colour theme | `src/assets/main.css` CSS variables at top |
| Add more expense categories | `src/views/Expenses.vue` category select + badge map |

---

*Built with Vue 3, Pinia, Vue Router, Firebase Firestore, Chart.js*
