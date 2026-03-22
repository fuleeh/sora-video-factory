"use client";

import { Wifi, WifiOff, Play, Edit3 } from "lucide-react";
import type { Task } from "@/lib/types";

type Props = {
  connected: boolean;
  tasks: Task[];
  onStart: () => void;
  onEdit: () => void;
};

export function Header({ connected, tasks, onStart, onEdit }: Props) {
  const completed = tasks.filter((t) => t.status === "completed").length;
  const running = tasks.filter((t) => t.status === "processing" || t.status === "waiting").length;
  const failed = tasks.filter((t) => t.status === "fail").length;
  const pending = tasks.filter((t) => t.status === "pending" || t.status === "stopped").length;
  const total = tasks.length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const hasWork = pending + failed > 0;

  return (
    <header className="flex-none bg-[#0f0f1e] border-b border-white/[0.04] px-4 md:px-6 py-3 z-50">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold tracking-tight whitespace-nowrap">
            SORA 2 FACTORY
          </span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded border whitespace-nowrap ${
              connected
                ? "bg-green-500/10 text-green-400 border-green-500/20"
                : "bg-red-500/10 text-red-400 border-red-500/20"
            }`}
          >
            {connected ? (
              <span className="inline-flex items-center gap-1">
                <Wifi size={9} /> LIVE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <WifiOff size={9} /> offline
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onEdit}
            className="p-2 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-white/[0.08] transition-colors"
            title="Edit Ideas"
          >
            <Edit3 size={14} />
          </button>

          <button
            onClick={onStart}
            disabled={!hasWork}
            className="px-4 py-1.5 rounded-md text-xs font-bold transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: hasWork
                ? "linear-gradient(135deg, #6366f1, #3b82f6)"
                : undefined,
              border: hasWork ? "none" : "1px solid rgba(255,255,255,0.08)",
              color: hasWork ? "#fff" : "#64748b",
              cursor: hasWork ? "pointer" : "not-allowed",
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Play size={10} fill="currentColor" />
              Start All
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-[10px]">
        <div className="flex items-center gap-3">
          <div className="w-36 md:w-48 h-1 bg-[#1a1a2e] rounded overflow-hidden">
            <div
              className="h-full rounded transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: pct === 100 ? "#22c55e" : "linear-gradient(90deg, #6366f1, #3b82f6)",
              }}
            />
          </div>
          <span className="text-[#475569] whitespace-nowrap tabular-nums">
            {pct}%
          </span>
        </div>

        <div className="flex items-center gap-3">
          {running > 0 && (
            <span className="flex items-center gap-1 text-[#60a5fa]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#60a5fa] animate-pulse" />
              {running} running
            </span>
          )}
          {failed > 0 && (
            <span className="flex items-center gap-1 text-[#f87171]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f87171]" />
              {failed} failed
            </span>
          )}
          {pending > 0 && (
            <span className="flex items-center gap-1 text-[#475569]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#475569]" />
              {pending} pending
            </span>
          )}
          <span className="flex items-center gap-1 text-[#334155]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            {completed}/{total} done
          </span>
        </div>
      </div>
    </header>
  );
}
