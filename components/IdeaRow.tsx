"use client";

import type { Task } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { RotateCcw, SquareStop, Download, Square, SquareCheck, Clock, AlertTriangle } from "lucide-react";
import { formatDistanceToNow } from "@/lib/utils";

type Props = {
  task: Task;
  index: number;
  onStop: (id: string) => void;
  onRetry: (id: string) => void;
  onToggleChecked: (id: string) => void;
  onDownload: (id: string) => void;
};

const STATUS_COLORS: Record<string, string> = {
  completed: "#22c55e",
  success: "#22c55e",
  waiting: "#a78bfa",
  processing: "#60a5fa",
  fail: "#f87171",
  stopped: "#94a3b8",
  pending: "#475569",
};

const STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  success: "Completed",
  waiting: "Waiting for Sora",
  processing: "Processing",
  fail: "Failed",
  stopped: "Stopped",
  pending: "Pending",
};

export function IdeaRow({ task, index, onStop, onRetry, onToggleChecked, onDownload }: Props) {
  const isRunning = task.status === "processing" || task.status === "waiting";
  const isDone = task.status === "completed";
  const isFailed = task.status === "fail";
  const dotColor = STATUS_COLORS[task.status] ?? "#475569";
  const statusLabel = STATUS_LABELS[task.status] ?? task.status;

  return (
    <div className="relative px-4 md:px-6 py-4 flex items-start gap-4 border-b border-white/[0.03] hover:bg-white/[0.015] transition-colors">
      <button
        onClick={() => onToggleChecked(task.id)}
        className="flex-none mt-1 w-5 text-[#2a2a3e] hover:text-[#64748b] transition-colors"
        title={task.checked ? "Unflag" : "Flag as done"}
      >
        {task.checked ? (
          <SquareCheck size={16} className="text-green-400" strokeWidth={2.5} />
        ) : (
          <Square size={16} strokeWidth={1.5} />
        )}
      </button>

      <div
        className="flex-none w-1 self-stretch rounded-full mt-1"
        style={{ backgroundColor: dotColor, minHeight: 36 }}
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] font-mono text-[#334155]">#{index}</span>
          <span
            className="text-[10px] font-bold tracking-widest uppercase"
            style={{ color: dotColor }}
          >
            {statusLabel}
          </span>
          {task.attempt > 0 && (
            <span className="text-[9px] text-[#334155]">
              attempt {task.attempt}
            </span>
          )}
          {isFailed && (
            <span className="inline-flex items-center gap-1 text-[9px] text-red-400/60">
              <AlertTriangle size={9} />
              retrying...
            </span>
          )}
        </div>

        <div className="flex items-start gap-3 mb-3">
          <span className="text-[10px] font-bold text-[#60a5fa] mt-0.5 shrink-0">Q</span>
          <p className="text-[13px] text-[#cbd5e1] leading-relaxed">{task.p1}</p>
        </div>

        <div className="flex items-start gap-3">
          <span className="text-[10px] font-bold text-[#64748b] mt-0.5 shrink-0">A</span>
          <p className="text-[13px] text-[#64748b] italic leading-relaxed">{task.p2}</p>
        </div>

        {isFailed && task.reason && (
          <div className="mt-3 p-2.5 bg-red-500/5 border border-red-500/15 rounded-md">
            <div className="flex items-center gap-1.5 mb-1">
              <AlertTriangle size={10} className="text-red-400/60 shrink-0" />
              <span className="text-[10px] font-semibold text-red-400/80">Error</span>
            </div>
            <p className="text-[11px] text-red-400/50 leading-relaxed">{task.reason}</p>
          </div>
        )}

        {isRunning && (
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-0.5 bg-[#1a1a2e] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${task.progress}%`,
                  background: "linear-gradient(90deg, #6366f1, #3b82f6)",
                }}
              />
            </div>
            <span className="text-[9px] text-[#475569] tabular-nums shrink-0">
              {task.progress}%
            </span>
          </div>
        )}

        <div className="flex items-center gap-4 mt-3 text-[9px] text-[#2a2a3e]">
          {task.created_at && (
            <span className="flex items-center gap-1">
              <Clock size={9} />
              created {formatDistanceToNow(task.created_at)}
            </span>
          )}
          {task.completed_at && (
            <span className="flex items-center gap-1">
              <Clock size={9} />
              done {formatDistanceToNow(task.completed_at)}
            </span>
          )}
          {task.task_id && (
            <span className="font-mono truncate max-w-[120px] md:max-w-[200px]" title={task.task_id}>
              {task.task_id}
            </span>
          )}
        </div>
      </div>

      <div className="flex-none flex flex-col items-end gap-2 min-w-[70px]">
        <StatusBadge status={task.status} />

        {isDone && (
          <button
            onClick={() => onDownload(task.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-semibold bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-colors"
          >
            <Download size={10} />
            Download
          </button>
        )}

        {isRunning && (
          <button
            onClick={() => onStop(task.id)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <SquareStop size={9} />
            Stop
          </button>
        )}

        {(isFailed || task.status === "stopped") && (
          <button
            onClick={() => onRetry(task.id)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-white/[0.04] border border-white/[0.08] text-[#94a3b8] hover:bg-white/[0.08] transition-colors"
          >
            <RotateCcw size={9} />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
