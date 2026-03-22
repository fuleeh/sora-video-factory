import { NextResponse } from "next/server";
import { getCurrentTasks, canStartJob, updateJob, isJobRunning } from "@/lib/state";
import { readIdeasFile } from "@/lib/ideas";
import { runGeneration } from "@/lib/generator";

const STAGGER_DELAY = 15000;

export async function POST() {
  const ideas = readIdeasFile();
  const started: string[] = [];
  const skipped: string[] = [];

  for (let i = 0; i < ideas.length; i++) {
    const { id, p1, p2 } = ideas[i];

    if (!canStartJob(id)) {
      skipped.push(id);
      continue;
    }

    if (isJobRunning(id)) {
      skipped.push(id);
      continue;
    }

    updateJob(id, {
      status: "pending",
      attempt: 0,
      reason: "",
    });

    const delay = i * STAGGER_DELAY;
    const capturedId = id;
    const capturedP1 = p1;
    const capturedP2 = p2;

    setTimeout(() => {
      runGeneration(capturedId, capturedP1, capturedP2).catch((e) => {
        console.error(`[${capturedId}] Unhandled error:`, e);
      });
    }, delay);

    started.push(id);
  }

  return NextResponse.json({ started, skipped, total: ideas.length });
}
