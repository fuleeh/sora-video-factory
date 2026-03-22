import { NextRequest, NextResponse } from "next/server";
import { readIdeasFile, writeIdeasFile, slugify } from "@/lib/ideas";
import { getCurrentTasks, updateJob, getJobState } from "@/lib/state";

export async function GET() {
  const ideas = readIdeasFile();
  const tasks = getCurrentTasks();

  return NextResponse.json({ ideas, tasks });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content }: { content: string } = body;

    if (typeof content !== "string") {
      return NextResponse.json({ error: "content is required" }, { status: 400 });
    }

    const lines = content
      .split("\n")
      .filter((line) => line.trim() && line.includes("|"));

    const newIdeas = lines.map((line) => {
      const [p1, p2] = line.split("|").map((s) => s.trim());
      return { id: slugify(p1), p1, p2 };
    });

    for (const idea of newIdeas) {
      const existing = getJobState(idea.id);
      if (!existing) {
        updateJob(idea.id, {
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

    writeIdeasFile(newIdeas.map((i) => ({ p1: i.p1, p2: i.p2 })));

    return NextResponse.json({ success: true, count: newIdeas.length });
  } catch (e) {
    const err = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: err }, { status: 500 });
  }
}
