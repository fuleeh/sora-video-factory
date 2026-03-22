import fs from "fs";
import path from "path";
import { JobState } from "./types";

export const IDEAS_FILE = path.join(process.cwd(), "ideas.txt");

export function readIdeasFile(): Array<{ id: string; p1: string; p2: string }> {
  if (!fs.existsSync(IDEAS_FILE)) return [];

  const content = fs.readFileSync(IDEAS_FILE, "utf-8");
  const lines = content.split("\n").filter((line) => line.trim() && line.includes("|"));

  return lines.map((line) => {
    const [p1, p2] = line.split("|").map((s) => s.trim());
    const id = slugify(p1);
    return { id, p1, p2 };
  });
}

export function writeIdeasFile(ideas: Array<{ p1: string; p2: string }>): void {
  const content = ideas.map((idea) => `${idea.p1} | ${idea.p2}`).join("\n");
  fs.writeFileSync(IDEAS_FILE, content, "utf-8");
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

export function initJobState(p1: string, p2: string): JobState {
  return {
    p1,
    p2,
    status: "pending",
    task_id: null,
    attempt: 0,
    progress: 0,
    reason: "",
    created_at: new Date().toISOString(),
    completed_at: null,
    checked: false,
  };
}
