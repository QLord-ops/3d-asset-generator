# 3D Asset Generator

A full-stack system for generating website-ready 3D assets using AI. Includes a **Telegram bot** and **web dashboard** for creating, managing, and previewing 3D models in GLB format.

## Features

### Core
- **Text-to-3D**: Describe what you want and get a 3D model
- **Image-to-3D**: Upload an image to generate a 3D model
- **Multiple Styles**: Abstract, Futuristic, Realistic, Low Poly, Product Render
- **Web Optimization**: Automatic file size, polycount, and format validation
- **Embed Code**: Ready-to-use Model Viewer, Three.js, and React Three Fiber code

### Telegram Bot
- `/start` - Welcome message and registration
- `/create <prompt>` - Generate a 3D model (supports `[style]` prefix)
- `/status <job_id>` - Check job status
- `/myjobs` - List recent jobs
- `/help` - Show available commands and styles

### Web Dashboard
- User registration and login
- Job creation with style selector
- Interactive 3D model preview (Google Model Viewer)
- File download (GLB format)
- Copy embed code (Model Viewer / Three.js / React Three Fiber)
- Regenerate button for new variations

### Admin Dashboard
- Job monitoring and management
- Failed job tracking
- API usage statistics
- User quota management

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | Next.js 14 (App Router), Tailwind CSS |
| Backend | Next.js API Routes |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js (Credentials) |
| Telegram Bot | Telegraf |
| 3D Generation | Meshy API |
| 3D Preview | Google Model Viewer |
| Job Processing | Database-backed polling worker |

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌────────────┐
│  Telegram    │────▶│  Next.js App     │────▶│  Meshy API │
│  Bot         │     │  (API + Web)     │     │  (AI 3D)   │
└─────────────┘     └──────────────────┘     └────────────┘
                           │
                    ┌──────┴──────┐
                    │             │
              ┌─────▼─────┐ ┌────▼──────┐
              │ PostgreSQL │ │  Storage   │
              │ (Prisma)   │ │ (Local/S3) │
              └───────────┘ └───────────┘
                    │
              ┌─────▼─────┐
              │  Worker    │
              │ (Polling)  │
              └───────────┘
```

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Meshy API key ([meshy.ai](https://www.meshy.ai))
- Telegram Bot token (from [@BotFather](https://t.me/BotFather))

### 1. Clone and Install

```bash
git clone <repo-url>
cd 3d-asset-generator
npm install
```

### 2. Environment Variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_SECRET` - Random secret for sessions (generate with `openssl rand -base64 32`)
- `NEXTAUTH_URL` - Your app URL (e.g., `http://localhost:3000`)
- `MESHY_API_KEY` - Your Meshy API key
- `TELEGRAM_BOT_TOKEN` - Your Telegram bot token

### 3. Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# (Optional) Seed admin user
npx tsx prisma/seed.ts
```

### 4. Run the Application

You need to run three processes:

```bash
# Terminal 1: Next.js web app
npm run dev

# Terminal 2: Telegram bot
npm run bot:dev

# Terminal 3: Job processing worker
npm run worker:dev
```

The web app will be available at `http://localhost:3000`.

### 5. Create Storage Directories

```bash
mkdir -p storage/models storage/thumbnails
mkdir -p public/uploads/models public/uploads/thumbnails
```

## Production Deployment

### Build

```bash
npm run build
```

### Run

```bash
# Start Next.js
npm start

# Start bot (separate process)
npm run bot

# Start worker (separate process)
npm run worker
```

### Environment

For production, make sure to set:
- `NEXT_PUBLIC_APP_URL` to your production domain
- `TELEGRAM_WEBHOOK_URL` for webhook mode (instead of polling)
- `ADMIN_EMAILS` for initial admin access

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| GET | `/api/jobs` | List user's jobs |
| POST | `/api/jobs` | Create new job |
| GET | `/api/jobs/[id]` | Get job details |
| DELETE | `/api/jobs/[id]` | Cancel/delete job |
| POST | `/api/jobs/[id]/regenerate` | Regenerate job |
| POST | `/api/webhook/meshy` | Meshy webhook |
| GET | `/api/admin/jobs` | Admin: list all jobs |
| GET | `/api/admin/users` | Admin: list users |
| PATCH | `/api/admin/users` | Admin: update user |
| GET | `/api/admin/usage` | Admin: usage stats |

## Job Processing Flow

1. User submits prompt (via Telegram or web)
2. Job created in database with `PENDING` status
3. Worker picks up job, sends to Meshy API
4. Worker polls Meshy for completion (every 10s)
5. On success: downloads GLB + thumbnail, runs optimization checks
6. Saves files and updates job status to `COMPLETED`
7. On failure: retries up to 3 times, then marks as `FAILED`

## License

MIT
