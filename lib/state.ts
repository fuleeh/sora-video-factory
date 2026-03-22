import fs from "fs";
import path from "path";
import { JobState, Task } from "./types";
import { readIdeasFile, initJobState, slugify } from "./ideas";

const STATUS_FILE = path.join(process.cwd(), "tasks_status.json");
const DOWNLOAD_DIR = path.join(process.cwd(), "public", "downloads");

let jobsState: Record<string, JobState> = {};
let sseClients: Set<ReadableStreamDefaultController<Uint8Array>> = new Set();

function loadState(): void {
  try {
    if (fs.existsSync(STATUS_FILE)) {
      const raw = fs.readFileSync(STATUS_FILE, "utf-8");
      jobsState = JSON.parse(raw);
    }
  } catch {
    jobsState = {};
  }
}

function saveState(): void {
  fs.writeFileSync(STATUS_FILE, JSON.stringify(jobsState, null, 2), "utf-8");
}

function persistState(): void {
  saveState();
  broadcastSSE();
}

function broadcastSSE(): void {
  const tasks = getCurrentTasks();
  const data = `event: snapshot\ndata: ${JSON.stringify(tasks)}\n\n`;
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);

  for (const client of sseClients) {
    try {
      client.enqueue(encoded);
    } catch {
      sseClients.delete(client);
    }
  }
}

function broadcastJob(jobId: string): void {
  const task = getTask(jobId);
  if (!task) return;
  const data = `event: job\ndata: ${JSON.stringify(task)}\n\n`;
  const encoder = new TextEncoder();
  const encoded = encoder.encode(data);

  for (const client of sseClients) {
    try {
      client.enqueue(encoded);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function getCurrentTasks(): Task[] {
  const ideas = readIdeasFile();
  const tasks: Task[] = [];

  for (const idea of ideas) {
    const existing = jobsState[idea.id];
    const videoPath = path.join(DOWNLOAD_DIR, `${idea.id}.mp4`);
    const videoExists = fs.existsSync(videoPath);

    if (videoExists && existing) {
      tasks.push({
        id: idea.id,
        p1: existing.p1,
        p2: existing.p2,
        status: "completed",
        task_id: existing.task_id,
        attempt: existing.attempt,
        progress: 100,
        reason: existing.reason,
        created_at: existing.created_at,
        completed_at: existing.completed_at,
        checked: existing.checked,
      });
    } else if (existing) {
      tasks.push({
        id: idea.id,
        p1: existing.p1,
        p2: existing.p2,
        status: existing.status,
        task_id: existing.task_id,
        attempt: existing.attempt,
        progress: existing.progress,
        reason: existing.reason,
        created_at: existing.created_at,
        completed_at: existing.completed_at,
        checked: existing.checked,
      });
    } else {
      tasks.push({
        id: idea.id,
        p1: idea.p1,
        p2: idea.p2,
        status: "pending",
        task_id: null,
        attempt: 0,
        progress: 0,
        reason: "",
        created_at: new Date().toISOString(),
        completed_at: null,
        checked: false,
      });
    }
  }

  return tasks;
}

export function getTask(jobId: string): Task | null {
  const tasks = getCurrentTasks();
  return tasks.find((t) => t.id === jobId) || null;
}

export function updateJob(jobId: string, updates: Partial<JobState>): void {
  if (!jobsState[jobId]) {
    const ideas = readIdeasFile();
    const idea = ideas.find((i) => i.id === jobId);
    jobsState[jobId] = initJobState(idea?.p1 || "", idea?.p2 || "");
  }
  jobsState[jobId] = { ...jobsState[jobId], ...updates };
  persistState();
  broadcastJob(jobId);
}

export function getJobState(jobId: string): JobState | null {
  return jobsState[jobId] || null;
}

export function setJobState(jobId: string, state: JobState): void {
  jobsState[jobId] = state;
  persistState();
}

export function addSSEClient(controller: ReadableStreamDefaultController<Uint8Array>): void {
  sseClients.add(controller);
}

export function removeSSEClient(controller: ReadableStreamDefaultController<Uint8Array>): void {
  sseClients.delete(controller);
}

export function canStartJob(jobId: string): boolean {
  const job = jobsState[jobId];
  const videoPath = path.join(DOWNLOAD_DIR, `${jobId}.mp4`);
  const videoExists = fs.existsSync(videoPath);

  if (videoExists) return false;
  if (!job) return true;
  if (job.status === "completed") return false;
  if (job.status === "processing" || job.status === "waiting") return false;
  return true;
}

export function isJobRunning(jobId: string): boolean {
  const job = jobsState[jobId];
  if (!job) return false;
  return job.status === "processing" || job.status === "waiting";
}

export function stopJob(jobId: string): void {
  const job = jobsState[jobId];
  if (!job) return;
  if (job.status === "processing" || job.status === "waiting") {
    job.status = "stopped";
    persistState();
    broadcastJob(jobId);
  }
}

export function getDownloadDir(): string {
  return DOWNLOAD_DIR;
}

loadState();
