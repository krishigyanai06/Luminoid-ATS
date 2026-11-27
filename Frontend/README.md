# Luminoid ATS

Rule-based Applicant Tracking System for searching, indexing, and ranking PDF, DOC, and DOCX resumes.

## Features

- Recruiter JD/keyword search with ranked resumes.
- Skill dictionary with synonym matching.
- Keyword matching, fuzzy matching, and TF-IDF-style cosine similarity.
- Basic experience, location, and education extraction.
- MongoDB-backed parsed resume index with content-hash-based incremental indexing.
- Existing filename search, file-type filters, pagination, preview, and downloads.
- No AI or embeddings in v1.

## Architecture

`Frontend (React/Vite) → Backend (Express) → Resume filesystem + MongoDB index`

The filesystem remains the source for downloading original resume files. MongoDB stores extracted text, structured fields, skills, indexing status, timestamps, and content hashes.

## Backend setup

```bash
cd Backend
npm install
npm run dev
```

Required `.env` values:

```env
PORT=5000
JWT_SECRET=replace-with-a-long-random-secret
RESUME_DIRECTORY=/absolute/path/to/resumes
ALLOWED_ORIGIN=http://localhost:5173
MAX_PAGE_SIZE=100
TRUST_PROXY=1
```

Enable durable indexing with MongoDB:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=luminoid_ats
INDEX_ON_STARTUP=true
```

`MONGO_URL` is also supported for compatibility with existing deployments.

When MongoDB is configured, startup indexing parses new or changed resumes only. Indexing can also be triggered manually:

```http
POST /api/resumes/index/rebuild
GET  /api/resumes/index/status
```

JWT signup and login are backed by MongoDB:

```http
POST /api/auth/signup
Content-Type: application/json
```

```json
{
  "username": "recruiter",
  "email": "recruiter@example.com",
  "password": "change-this-password"
}
```

Login with the created account:

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "identifier": "recruiter",
  "password": "change-this-password"
}
```

Send the returned token on protected requests:

```http
Authorization: Bearer <token>
```

## ATS ranking API

```http
POST /api/resumes/match
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{
  "query": "Required: React, Node.js, AWS. Preferred: Docker. 5 years experience.",
  "page": 1,
  "limit": 20,
  "type": ""
}
```

The response includes a `matchScore` from 0–100, matched skills, missing required skills, and score details.

## Frontend setup

```bash
cd Frontend
npm install
npm run dev
```

For local development, create `Frontend/.env` from `.env.example` and set the backend URL:

```env
VITE_API_URL=http://localhost:5000
```

The API URL is a deployment setting, not a login or signup field. It is read from `VITE_API_URL` at build time.

When running the frontend locally, the Vite proxy forwards `/api` and `/health`
to `http://localhost:5000` by default. If the backend is hosted elsewhere,
create `Frontend/.env.local` with a complete backend URL:

```env
VITE_API_PROXY_TARGET=http://your-backend-host:5000
```

Do not use placeholders such as `http://[IP_ADDRESS]`; square brackets make the
URL invalid unless they contain a valid IPv6 address. Restart Vite after changing
this file. Configure the login API URL in the UI as the frontend URL when using
the proxy (for example, `http://localhost:5173`).

## Production notes

For larger deployments, add a background job queue, object storage, OCR for scanned PDFs, centralized logging/metrics, multi-tenant authorization, audit logs, and Elasticsearch/OpenSearch.
