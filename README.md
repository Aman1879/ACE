# ACE – Academic & Career Engine

> **Your Academic & Career Journey, One Unified Platform.**
> Dual-Track Workspace (School Classes 3–10 & College Engineering) • MongoDB Atlas Persistence • Gamified Growth • Live Telemetry

ACE is a full-stack academic and career engine engineered to help **School Students (Classes 3–10 CBSE/NCERT)** and **College Students** **LEARN → PRACTICE → TRACK → COMPETE → GROW** inside one cohesive studio environment.

---

## 🌐 Live Deployment

| Service | Host | URL |
|---|---|---|
| **Frontend Web App** | Netlify | [https://acecarrer.netlify.app](https://acecarrer.netlify.app) |
| **Backend REST API** | Render | [https://ace-server-2yme.onrender.com/api](https://ace-server-2yme.onrender.com/api) |
| **API Health Check** | Render | [https://ace-server-2yme.onrender.com/api/health](https://ace-server-2yme.onrender.com/api/health) |

- **Deployment Config:** [netlify.toml](./netlify.toml) (`client/` Vite SPA + `/index.html` fallback rewrite) and [render.yaml](./render.yaml) (`server/` Node web service).

---

## 🌟 Key Highlights & Platform Modules

### 🎒 ACE School Workspace (Classes 3–10 · NCERT/CBSE)
- 🔒 **Strict Single-Class Syllabus Isolation:** Every enrolled student is locked to their own class curriculum (`Class 3` to `Class 10`), enforced server-side across problems, study plans, assessments, and discussions.
- 🧮 **800 Syllabus-Aligned Problems (`100` per Class):** Curated CBSE/NCERT problemset covering Mathematics, Science/EVS/Physics/Chemistry/Biology, English, Hindi, Sanskrit, Social Science, GK, and Computer Science, with a sticky monthly **ACE Attendance Calendar** and live `Solved/100` progress ring.
- 🪙 **Tiered ACE Coin & Daily Habit Rewards:**
  - Problem solves award **`+1 ACE Coin`** (*Easy*), **`+2 ACE Coins`** (*Medium*), and **`+3 ACE Coins`** (*Hard*) plus XP on first solve.
  - Daily tasks reward check-in, attendance marking, daily task creation, and `2 / 5 / 10` problem-solving milestones.
- 🎮 **Subject Brain Games Arcade:** *12-Second Bubble Number Rush*, *Multiplication Rocket*, *Fraction / Science / Hindi Match-Up*, *English Sentence & Tenses Arena*, *Hindi शब्द बनाओ*, and *Computer Code Detective* (+1 Coin per solved round).
- 📚 **Class Study Plans (`/dashboard/study-plan`):** Track ongoing progress across *Essential 50*, *Maths Mastery*, *30 Days Challenge*, *English & Hindi Fluency*, and *Exam Challenge 30*.
- 🎥 **Camera + Fullscreen Proctored Assessments (`/dashboard/assessment`):** Timed mock and subject tests with webcam activation, browser fullscreen lock, automatic submission on Back navigation or fullscreen exit, and instant graded solutions.
- 💬 **Class Discuss Board (`/dashboard/discuss`):** Peer forum to share study notes, vote on answers, search trending class topics, and post inline comments directly beneath any problem.
- ⭐ **My Lists (`/dashboard/lists/favorite`):** Save questions into *Favorite*, *Best Questions*, or custom lists with a live Easy / Medium / Hard progress donut chart.
- 👑 **ACE Premium & Study Cheatsheets (`/dashboard/premium`, `/dashboard/cheatsheets`):** Subscribe (Monthly, Yearly Scholar, or redeem with ACE Coins in the Store) to unlock gated Challenge Questions (`#65–100`), Scholar/Olympiad Mock Exams, and Class 3–10 formula & revision cheatsheets.

### 💻 College Career & Developer Intelligence
- ⚡ **Live Coding Telemetry (`/dashboard/coding`):** Syncs real stats from LeetCode (GraphQL), GitHub (REST API), and Codeforces with cryptographic dossier export.
- 🪪 **Interactive Virtual ID Card, Profile & Image Cropper (`/dashboard/profile`):** Two-column student profile featuring a hanging 3D flip/QR **Virtual Student ID Card**, inline row-based **Edit Profile**, HTML5 Canvas **Crop, Rotate, Zoom & Filter** avatar editor, 3D hexagonal badges showcase, and 12-month activity heatmap.
- 🏆 **3-Scope Class & Global Leaderboard (`/dashboard/leaderboard`):** Compare **My Class Only**, **All School Classes (3–10)**, or **All ACE (School + College)** ranked by XP, ACE Coins, Longest Streaks, or Public Projects.
- 🛍️ **ACE Reward Store (`/dashboard/store`):** Redeem earned ACE Coins for **ACE Official White T-Shirt**, **ACE Black Studio Hoodie**, **ACE Insulated Studio Bottle**, **ACE Architect Diary**, **ACE Architect Cap**, **ACE Explorer Backpack**, **ACE Sticker Pack**, **ACE Scholar Sticker Pack**, **30 Days ACE Premium**, **ACE Pro Badge**, and **Dark Theme**.

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS v3, Framer Motion, Lucide React |
| **Media & QR** | HTML5 Canvas Avatar Crop/Edit Engine, WebRTC Camera API, Fullscreen API, `qrcode` |
| **Networking** | Axios (JWT Bearer Interceptor + Token Sync) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas + Mongoose ODM |
| **Authentication & Security** | JWT, bcryptjs, OTP Email Verification, express-validator, helmet, mongo-sanitize |

---

## 📁 Project Structure

```text
ACE/
├── client/                              # React 18 + Vite Frontend
│   ├── public/
│   │   └── store/                       # Store merchandise studio photography
│   └── src/
│       ├── components/
│       │   ├── auth/                    # Floating AuthOverlayModal & recovery flow
│       │   ├── common/                  # Avatar, HexBadgeShowcase, Modal, ProgressBar
│       │   ├── layout/                  # Navbar, Sidebar (5+More, My Lists, Premium), Footer
│       │   ├── profile/                 # VirtualIdCard (QR + Flip) & AvatarCropModal
│       │   └── school/                  # Attendance calendar, daily tasks & widgets
│       ├── context/                     # AuthContext & AuthModalContext
│       ├── data/                        # Indian institutions & procedural school generators
│       ├── pages/
│       │   ├── landing/                 # Cinematic landing studio + monitor showcase
│       │   ├── auth/                    # Login, Register, Onboarding, Password Reset
│       │   └── dashboard/               # Problems, Study Plan, Assessment, Discuss, Lists,
│       │                                # Cheatsheets, Premium, Store, Leaderboard, Profile, etc.
│       └── services/                    # Axios API clients
├── server/                              # Node.js + Express Backend
│   ├── config/                          # MongoDB Atlas connection (db.js)
│   ├── controllers/                     # auth, profile, school, schoolFeatures, schoolPlus,
│   │                                    # leaderboard, store, coding, gamification, streak
│   ├── middleware/                      # JWT protect, adminOnly, upload, errorHandler
│   ├── models/                          # User, Profile, SchoolQuestion, SchoolAttempt,
│   │                                    # SchoolDiscussion, SchoolQuestionList,
│   │                                    # SchoolAssessmentAttempt, StoreProduct, Badge, etc.
│   ├── routes/                          # REST API route definitions
│   ├── utils/                           # schoolProblemFactory (800 Qs), seed, streakEngine
│   └── server.js                        # Application bootstrapper
└── README.md
```

---

## ⚡ Quick Start & Setup

### Prerequisites
- Node.js v18+ (tested on Node.js v20+ / v24)
- MongoDB Atlas connection URI (or local MongoDB)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Aman1879/ACE.git
cd ACE

cd server
npm install

cd ../client
npm install
```

### 2. Environment Configuration

#### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/ace_db?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7
CLIENT_URL=http://localhost:5173
```

#### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=ACE
```

### 3. Run Development Servers

```bash
# Terminal 1: Backend Server (Port 5000 — automatically seeds 800 problems & store catalog)
cd server
node server.js

# Terminal 2: Frontend Dev Server (Port 5173)
cd client
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API Base:** `http://localhost:5000/api`

---

## 📡 API Reference Summary

### Authentication & Profile (`/api/auth`, `/api/profile`)
- `POST /api/auth/send-verification-code`, `POST /api/auth/verify-code` – Email OTP flow
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/profile/me`, `PUT /api/profile/me`, `POST /api/profile/avatar` – Profile editor & cropped photo upload

### ACE School Platform (`/api/school`)
- `GET  /api/school/workspace`, `POST /api/school/attendance` – Daily tasks, attendance & streak coins
- `GET  /api/school/curriculum`, `GET /api/school/questions`, `POST /api/school/questions/check` – Class-locked 100-question sets & tiered coin rewards
- `POST /api/school/games/session`, `GET /api/school/analytics` – Brain games & weak-topic analytics
- `GET  /api/school/discuss`, `POST /api/school/discuss`, `POST /api/school/discuss/:id/vote`, `POST /api/school/discuss/:id/comments` – Discuss board & problem comments
- `GET  /api/school/study-plans`, `POST /api/school/study-plans/enroll` – Class study plan tracking
- `GET  /api/school/assessments`, `POST /api/school/assessments/start`, `POST /api/school/assessments/submit` – Proctored exam grading
- `GET  /api/school/lists`, `GET /api/school/lists/:listId`, `POST /api/school/lists`, `POST /api/school/lists/:listId/toggle` – My Lists (*Favorite*, *Best Questions*, custom)
- `GET  /api/school/subscription`, `POST /api/school/subscription/subscribe`, `GET /api/school/cheatsheets` – Premium plans & study cheatsheets

### Leaderboard, Coding, Gamification & Store
- `GET  /api/leaderboard` – 3-scope leaderboard (`same_class`, `all_school`, `all_platform`) sorted by `xp | coins | streak | projects`
- `GET  /api/store/products`, `POST /api/store/redeem`, `GET /api/store/orders` – Merchandise, sticker packs, `ACE Pro Badge`, and coin-activated `30 Days ACE Premium`
- `GET  /api/coding`, `POST /api/coding/extract`, `GET /api/gamification/summary`, `GET /api/streak`
- `GET  /api/public/users/:username` – Public scannable profile & portfolio

---

## 👥 Project Credits

- **Repository:** [https://github.com/Aman1879/ACE](https://github.com/Aman1879/ACE)
- **Live App (Netlify):** [https://acecarrer.netlify.app](https://acecarrer.netlify.app)
- **Backend API (Render):** [https://ace-server-2yme.onrender.com/api](https://ace-server-2yme.onrender.com/api)
- **Built with ❤️ for learners from Class 3 to College Engineering.**
