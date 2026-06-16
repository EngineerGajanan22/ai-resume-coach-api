# AI Resume & Interview Coach 🤖

A production-ready AI SaaS application built with React, Node.js, Express, MongoDB, and OpenAI GPT-4o.

## 🚀 Features

- **Resume Upload** — PDF upload with text extraction (pdf-parse)
- **AI Resume Analyzer** — ATS Score, Skills, Missing Keywords, Suggestions (GPT-4o)
- **Semantic Job Matching** — Vector embeddings + cosine similarity (OpenAI Embeddings)
- **AI Interview Coach** — Chat-based, scored feedback per answer (GPT-4o)
- **JWT Authentication** — Secure register/login with bcrypt
- **Dark Mode UI** — Glassmorphism, animations, Tailwind CSS

## 📁 Project Structure

```
GenAi-Resume-Builder/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/      # Route logic (auth, resume, ai, interview, job)
│   ├── middleware/       # Auth guard, multer upload
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express router definitions
│   ├── services/        # AI service layer (OpenAI)
│   ├── uploads/         # PDF storage
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/  # Reusable UI & layout
    │   ├── context/     # React Auth context
    │   ├── pages/       # All page components
    │   └── services/    # Axios API client
    └── index.html
```

## ⚙️ Setup

### 1. Install Dependencies

```bash
# Install backend deps
cd backend && npm install

# Install frontend deps
cd frontend && npm install
```

### 2. Configure Environment

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/ai-resume-coach
JWT_SECRET=your-super-secret-key-minimum-32-chars
JWT_EXPIRES_IN=7d
OPENAI_API_KEY=sk-your-openai-api-key
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Run Development Servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

### 4. Seed Job Database

After both servers are running:
1. Register/Login in the app
2. Go to **Job Match** page
3. Click **"Seed Jobs"** button (populates 8 sample job descriptions with embeddings)

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/resume/upload` | Upload PDF resume |
| GET | `/api/resume` | List user resumes |
| DELETE | `/api/resume/:id` | Delete resume |
| POST | `/api/ai/analyze` | AI resume analysis |
| POST | `/api/ai/match-jobs` | Semantic job matching |
| POST | `/api/interview/start` | Start interview session |
| POST | `/api/interview/answer` | Submit answer + get feedback |
| GET | `/api/interview/sessions` | List past sessions |
| GET | `/api/jobs` | List job descriptions |
| POST | `/api/jobs/seed` | Seed sample jobs |

## 🚀 Deployment

- **Frontend** → Vercel: set `VITE_API_URL` to your backend URL
- **Backend** → Render: set all env vars in dashboard
- **Database** → MongoDB Atlas (free tier available)

## 🔑 Required API Keys

1. **OpenAI API Key** — [platform.openai.com](https://platform.openai.com)
2. **MongoDB Atlas** — [cloud.mongodb.com](https://cloud.mongodb.com)
