import { NextRequest, NextResponse } from "next/server";
import { getTask, canStartJob, isJobRunning, updateJob, getDownloadDir } from "@/lib/state";
import { runGeneration } from "@/lib/generator";
import fs from "fs";
import path from "path";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const task = getTask(id);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const videoPath = path.join(getDownloadDir(), `${id}.mp4`);
  if (fs.existsSync(videoPath)) {
    return NextResponse.json({ error: "Video already exists, will not retry" }, { status: 400 });
  }

  if (isJobRunning(id)) {
    return NextResponse.json({ error: "Job is already running" }, { status: 400 });
  }

  if (!canStartJob(id)) {
    return NextResponse.json({ error: "Cannot retry this job" }, { status: 400 });
  }

  updateJob(id, { status: "pending", attempt: 0, reason: "" });

  runGeneration(id, task.p1, task.p2).catch((e) => {
    console.error(`[${id}] Unhandled error:`, e);
  });

  return NextResponse.json({ status: "retrying", id });
}
