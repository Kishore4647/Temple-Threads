# Temple Threads

Modern & traditional mobile-first e-commerce web application for **Temple Threads** — featuring handcrafted designer & flower hair clips alongside heritage and office-wear sarees.

## Tech Stack
- **Backend**: FastAPI + SQLAlchemy (local SQLite by default; PostgreSQL-ready via `DATABASE_URL`)
- **Frontend**: React + Vite

## Project Structure
- `backend/` — FastAPI server, SQLAlchemy models, database seeding (`seed.py`), and static product assets (`static/flowers/`, `static/sarees/`, `static/uploads/`)
- `frontend/` — Mobile-first React + Vite storefront and `/admin` studio
- `demo_images/` — Handcrafted flower clip sample images
- `temple_threads_logo.png` — Brand logo & tri-color palette source (Deep Temple Green, Antique Gold, Warm Ivory)

## Running Locally

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` for the storefront and `http://127.0.0.1:5173/admin` for the Admin Studio (default PIN: `1234`).
