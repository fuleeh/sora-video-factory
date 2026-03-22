"use client";

import { useEffect, useState, useCallback } from "react";
import type { Task } from "@/lib/types";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let es: EventSource;
    let reconnectTimeout: ReturnType<typeof setTimeout>;

    const connect = () => {
      es = new EventSource("/api/events");

      es.addEventListener("snapshot", (e) => {
        setTasks(JSON.parse(e.data));
        setConnected(true);
      });

      es.addEventListener("job", (e) => {
        const patch: { id: string } & Partial<Task> = JSON.parse(e.data);
        setTasks((prev) => {
          if (!prev.some((t) => t.id === patch.id)) return prev;
          return prev.map((t) => (t.id === patch.id ? { ...t, ...patch } : t));
        });
      });

      es.onerror = () => {
        setConnected(false);
        es.close();
        reconnectTimeout = setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimeout);
      es?.close();
    };
  }, []);

  const startAll = useCallback(() => {
    return fetch("/api/start", { method: "POST" });
  }, []);

  const stopJob = useCallback((id: string) => {
    return fetch(`/api/stop/${id}`, { method: "POST" });
  }, []);

  const retryJob = useCallback((id: string) => {
    return fetch(`/api/retry/${id}`, { method: "POST" });
  }, []);

  const toggleChecked = useCallback(async (id: string) => {
    const res = await fetch(`/api/checked/${id}`, { method: "POST" });
    const data = await res.json();
    if (data.success) {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, checked: data.checked } : t))
      );
    }
  }, []);

  const downloadVideo = useCallback((id: string) => {
    window.open(`/api/video/${id}`, "_blank");
  }, []);

  return { tasks, connected, startAll, stopJob, retryJob, toggleChecked, downloadVideo };
}
