import { JobState } from "./types";

export function canStartJob(
  jobId: string,
  jobsState: Record<string, JobState>,
  videoExists: (id: string) => boolean
): boolean {
  const job = jobsState[jobId];
  if (videoExists(jobId)) return false;
  if (!job) return true;
  if (job.status === "completed") return false;
  if (job.status === "processing" || job.status === "waiting") return false;
  return true;
}

export function isJobRunning(jobId: string, jobsState: Record<string, JobState>): boolean {
  const job = jobsState[jobId];
  if (!job) return false;
  return job.status === "processing" || job.status === "waiting";
}

export function buildPrompt(p1: string, p2: string, basePrompt: string): string {
  if (!basePrompt) throw new Error("BASE_PROMPT is not set");
  return basePrompt.replace("{p1}", p1).replace("{p2}", p2);
}

export function getBackoffDelay(attempt: number, baseDelay = 20): number {
  const delay = baseDelay * Math.pow(1.5, Math.min(attempt - 1, 4));
  return Math.min(delay, 60000);
}

export function slugify(text: string): string {
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z\s]/g, "");
  return normalized
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join("_");
}
