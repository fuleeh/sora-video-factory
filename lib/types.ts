export type JobStatus =
  | "pending"
  | "processing"
  | "waiting"
  | "completed"
  | "fail"
  | "stopped";

export interface JobState {
  p1: string;
  p2: string;
  status: JobStatus;
  task_id: string | null;
  attempt: number;
  progress: number;
  reason: string;
  created_at: string;
  completed_at: string | null;
  checked: boolean;
}

export type Task = {
  id: string;
  p1: string;
  p2: string;
  status: JobStatus;
  task_id: string | null;
  attempt: number;
  progress: number;
  reason: string;
  created_at: string;
  completed_at: string | null;
  checked: boolean;
};
