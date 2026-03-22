import { NextResponse } from "next/server";
import { getCurrentTasks } from "@/lib/state";

export async function GET() {
  const tasks = getCurrentTasks();
  return NextResponse.json(tasks);
}
