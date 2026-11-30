# EduHire Portal — Express.js + MySQL Backend

Express.js + TypeScript + MySQL backend for the EduHire Institution & Teacher Hiring Portal.

## Setup

1. Copy `.env.example` to `.env` and fill in your MySQL credentials and `JWT_SECRET`:
   ```powershell
   Copy-Item .env.example .env
   ```

2. Import the MySQL schema into your MySQL server:
   ```powershell
   mysql -u root -p < src/db/schema.sql
   ```

3. Install dependencies (if not already installed) and start the dev server:
   ```powershell
   npm install
   npm run dev
   ```

4. Build for production:
   ```powershell
   npm run build
   npm start
   ```

## Key Endpoints

- `GET /api/health` — Server & MySQL health check
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/institutions/me`, `PUT /api/institutions/me`
- `GET /api/institution/jobs`, `GET /api/institution/jobs/metrics`, `POST /api/institution/jobs`, `PUT /api/institution/jobs/:id`, `PATCH /api/institution/jobs/:id/status`, `POST /api/institution/jobs/:id/duplicate`, `DELETE /api/institution/jobs/:id`
- `GET /api/institution/jobs/:id/applicants`, `PATCH /api/institution/applications/:id/status`
- `GET /api/teachers/me`, `PUT /api/teachers/me`
- `GET /api/jobs`, `GET /api/jobs/:id`, `POST /api/jobs/:id/apply`
- `GET /api/teacher/applications`

Open job postings are closed by the scheduled `closeExpiredJobPostings`
function when their deadline is reached. Job reads and application submissions
also reconcile expired postings, and submissions are rejected after the
deadline.
