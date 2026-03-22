import { NextRequest, NextResponse } from "next/server";
import { getTask, isJobRunning } from "@/lib/state";
import { stopGeneration } from "@/lib/generator";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const task = getTask(id);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  if (!isJobRunning(id)) {
    return NextResponse.json({ error: "Job is not running" }, { status: 400 });
  }

  stopGeneration(id);

  return NextResponse.json({ status: "stopped", id });
}
