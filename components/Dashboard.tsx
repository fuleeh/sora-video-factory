"use client";

import { useState, useEffect } from "react";
import { useTasks } from "@/hooks/useTasks";
import { Header } from "./Header";
import { IdeaList } from "./IdeaList";
import { IdeasEditor } from "./IdeasEditor";

export default function Dashboard() {
  const { tasks, connected, startAll, stopJob, retryJob, toggleChecked, downloadVideo } =
    useTasks();
  const [editorOpen, setEditorOpen] = useState(false);
  const [ideasContent, setIdeasContent] = useState("");

  useEffect(() => {
    fetch("/api/ideas")
      .then((r) => r.json())
      .then((data) => {
        if (data.ideas) {
          setIdeasContent(
            data.ideas
              .map((i: { p1: string; p2: string }) => `${i.p1} | ${i.p2}`)
              .join("\n")
          );
        }
      });
  }, []);


  return (
    <div className="flex flex-col h-[100dvh] bg-[#0d0d18] text-[#e2e8f0] overflow-hidden">
      <Header
        connected={connected}
        tasks={tasks}
        onStart={startAll}
        onEdit={() => setEditorOpen(true)}
      />

      <IdeaList
        tasks={tasks}
        onStop={stopJob}
        onRetry={retryJob}
        onToggleChecked={toggleChecked}
        onDownload={downloadVideo}
      />

      <IdeasEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        content={ideasContent}
        onChange={setIdeasContent}
      />
    </div>
  );
}
