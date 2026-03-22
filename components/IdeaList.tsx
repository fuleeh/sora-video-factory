"use client";

import type { Task } from "@/lib/types";
import { IdeaRow } from "./IdeaRow";

type Props = {
  tasks: Task[];
  onStop: (id: string) => void;
  onRetry: (id: string) => void;
  onToggleChecked: (id: string) => void;
  onDownload: (id: string) => void;
};

const SORT_ORDER: Record<string, number> = {
  processing: 0,
  waiting: 0,
  fail: 1,
  stopped: 2,
  pending: 3,
  completed: 4,
};

export function IdeaList({
  tasks,
  onStop,
  onRetry,
  onToggleChecked,
  onDownload,
}: Props) {
  if (tasks.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-[#475569]">
        <p className="text-sm mb-2">No ideas found.</p>
        <p className="text-xs text-[#334155]">
          Click the{" "}
          <span className="inline-flex items-center gap-1 align-middle">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </span>{" "}
          button to add ideas: <code className="text-[#60a5fa]">Question | Answer</code>
        </p>
      </div>
    );
  }

  const sorted = [...tasks].sort(
    (a, b) => (SORT_ORDER[a.status] ?? 2) - (SORT_ORDER[b.status] ?? 2)
  );

  return (
    <div className="flex-1 overflow-y-auto">
      {sorted.map((task, index) => (
        <IdeaRow
          key={task.id}
          task={task}
          index={index + 1}
          onStop={onStop}
          onRetry={onRetry}
          onToggleChecked={onToggleChecked}
          onDownload={onDownload}
        />
      ))}
    </div>
  );
}
