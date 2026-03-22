# Sora 2 Factory

Generate videos from ideas using the Sora AI API. Paste ideas separated by `|`, and the app generates interview-style videos with a reporter asking questions and an elderly man answering.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
SORA_API_KEY=your_kie_api_key_here
BASE_PROMPT=Your full prompt template. Use {p1} where the question goes and {p2} where the answer goes.
```

Your `BASE_PROMPT` is stored only in `.env.local` and is never exposed to the browser or committed to git.

### 3. Add ideas

Edit `ideas.txt` in the project root, one idea per line:

```
Question here | Answer here
Another question | Another answer
```

Or use the in-app editor (click the pencil icon in the header) to paste ideas directly.

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How It Works

### Architecture

The app is a pure Next.js application (no backend server needed):

```
ideas.txt              ← source of ideas (question | answer)
tasks_status.json      ← persisted job status
public/downloads/      ← generated video files
```

**API routes:**
- `GET /api/ideas` — read ideas from `ideas.txt`
- `POST /api/ideas` — save ideas to `ideas.txt`
- `GET /api/tasks` — get all tasks with their current status
- `POST /api/start` — start all pending jobs (with 15s stagger between each)
- `POST /api/retry/[id]` — retry a single failed job
- `POST /api/stop/[id]` — stop a running job
- `POST /api/checked/[id]` — toggle the checkbox flag on a job
- `GET /api/events` — SSE stream of real-time job status updates
- `GET /api/video/[id]` — download the generated video

### Generation Flow

Each idea gets its own job:

1. `p1` (question) and `p2` (answer) are injected into `BASE_PROMPT`
2. A task is submitted to the Sora API (`/jobs/createTask`)
3. The app polls the task status (`/jobs/queryTask`) every 10 seconds
4. On `success`: the video is downloaded to `public/downloads/{job_id}.mp4`
5. On `fail` or stall (450s with no state change): automatically retries with exponential backoff (20s → 30s → 45s → 67s → 101s, capped)
6. Retry continues indefinitely until success or manual stop

### Key Logic Guarantees

- **p1/p2 captured at spawn time** — stored in `tasks_status.json` per job, never re-read from `ideas.txt` mid-generation
- **No duplicate runs** — a job cannot start if it already has a video file or is currently processing/waiting
- **Error visibility** — every failure stores a `reason` field shown in the UI
- **State persistence** — `tasks_status.json` survives server restarts

### UI

- Full-screen, mobile-friendly layout
- Color-coded left border per row: gray (pending), blue (processing/waiting), green (completed), red (failed)
- Checkbox flag per idea (click to toggle)
- Real-time updates via SSE (no page refresh needed)
- Progress bar while job is running
- Timestamp on completed jobs
- Download button on completed jobs

## Testing

```bash
npm test        # run tests once
npm run test:watch  # run tests in watch mode
```

Tests cover the core business logic (`lib/logic.ts`):
- Guard conditions (`canStartJob`, `isJobRunning`)
- Prompt building (`buildPrompt`)
- Backoff delay calculation (`getBackoffDelay`)
- Slug generation (`slugify`)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests |
