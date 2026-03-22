import { NextRequest, NextResponse } from "next/server";
import { getTask, updateJob } from "@/lib/state";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const task = getTask(id);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const newChecked = !task.checked;
  updateJob(id, { checked: newChecked });

  return NextResponse.json({ success: true, checked: newChecked });
}
