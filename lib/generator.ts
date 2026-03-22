import fs from "fs";
import path from "path";
import {
  updateJob,
  canStartJob,
  isJobRunning,
  getDownloadDir,
} from "./state";
import { apiPost, apiGet, downloadFile } from "./http";
import { buildPrompt, getBackoffDelay } from "./logic";

function getApiKey(): string {
  const key = process.env.SORA_API_KEY;
  if (!key) throw new Error("SORA_API_KEY is not set");
  return key;
}

const BASE_URL = "https://api.kie.ai/api/v1";
const MAX_RETRIES = 999;
const POLL_INTERVAL = 10;
const STALL_TIMEOUT = 450;

const STOP_SIGNALS: Record<string, boolean> = {};

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function submitTask(
  prompt: string
): Promise<{ taskId: string } | { error: string; code?: number }> {
  const data = await apiPost(
    `${BASE_URL}/jobs/createTask`,
    {
      model: "sora-2-text-to-video",
      input: {
        prompt,
        aspect_ratio: "portrait",
        n_frames: "15",
        remove_watermark: true,
      },
    },
    getApiKey()
  ) as { code: number; msg?: string; data?: { taskId: string } };

  if (data.code !== 200) {
    return { error: data.msg || `API error ${data.code}`, code: data.code };
  }

  return { taskId: data.data!.taskId };
}

async function queryTask(taskId: string): Promise<{
  state: string;
  progress: number;
  resultJson?: string;
  failMsg?: string;
} | { error: string; code?: number }> {
  const data = await apiGet(
    `${BASE_URL}/jobs/queryTask?taskId=${taskId}`,
    getApiKey()
  ) as {
    code: number;
    msg?: string;
    data?: {
      state: string;
      progress?: string;
      pct?: string;
      resultJson?: string;
      failMsg?: string;
    };
  };

  if (data.code !== 200) {
    return { error: data.msg || `Poll error ${data.code}`, code: data.code };
  }

  return {
    state: data.data!.state,
    progress: parseInt(data.data!.progress || data.data!.pct || "0", 10),
    resultJson: data.data!.resultJson,
    failMsg: data.data!.failMsg,
  };
}

async function downloadVideo(url: string, jobId: string): Promise<void> {
  const downloadDir = getDownloadDir();
  if (!fs.existsSync(downloadDir)) {
    fs.mkdirSync(downloadDir, { recursive: true });
  }
  const buffer = await downloadFile(url);
  const filePath = path.join(downloadDir, `${jobId}.mp4`);
  fs.writeFileSync(filePath, Buffer.from(buffer));
}

export async function runGeneration(
  jobId: string,
  p1: string,
  p2: string
): Promise<void> {
  if (!canStartJob(jobId)) {
    console.log(
      `[${jobId}] Cannot start: already completed, running, or video exists`
    );
    return;
  }

  if (isJobRunning(jobId)) {
    console.log(`[${jobId}] Already running, skipping`);
    return;
  }

  STOP_SIGNALS[jobId] = false;

  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    if (STOP_SIGNALS[jobId]) {
      updateJob(jobId, { status: "stopped", reason: "Manually stopped" });
      return;
    }

    attempt++;
    updateJob(jobId, {
      status: "processing",
      task_id: null,
      attempt,
      progress: 0,
      reason: "",
    });

    const basePrompt = process.env.BASE_PROMPT;
    if (!basePrompt) {
      updateJob(jobId, {
        status: "fail",
        reason: "BASE_PROMPT is not set in environment variables",
        attempt,
      });
      return;
    }

    const submitResult = await submitTask(buildPrompt(p1, p2, basePrompt));

    if ("error" in submitResult) {
      updateJob(jobId, {
        status: "fail",
        reason: submitResult.error,
        attempt,
      });

      if (STOP_SIGNALS[jobId]) {
        updateJob(jobId, { status: "stopped", reason: "Manually stopped" });
        return;
      }

      await sleep(getBackoffDelay(attempt));
      continue;
    }

    const taskId = submitResult.taskId;
    updateJob(jobId, {
      status: "waiting",
      task_id: taskId,
      attempt,
      progress: 0,
    });

    let lastState: string | null = null;
    let lastProgress = 0;
    let lastStateChange = Date.now();
    let pollSuccess = false;

    while (true) {
      if (STOP_SIGNALS[jobId]) {
        updateJob(jobId, { status: "stopped", reason: "Manually stopped" });
        return;
      }

      await sleep(POLL_INTERVAL * 1000);

      const elapsed = (Date.now() - lastStateChange) / 1000;
      if (elapsed > STALL_TIMEOUT) {
        updateJob(jobId, {
          status: "fail",
          reason: `Stalled at "${lastState}" for ${Math.round(elapsed)}s — retrying`,
          attempt,
        });
        break;
      }

      const pollResult = await queryTask(taskId);

      if ("error" in pollResult) {
        continue;
      }

      const { state, progress, resultJson, failMsg } = pollResult;

      if (state !== lastState || progress !== lastProgress) {
        lastState = state;
        lastProgress = progress;
        lastStateChange = Date.now();
      }

      if (state !== "success") {
        updateJob(jobId, {
          status: state as "processing" | "waiting",
          task_id: taskId,
          attempt,
          progress,
        });
      }

      if (state === "success") {
        if (!resultJson) {
          updateJob(jobId, {
            status: "fail",
            reason: "Success state but no result URL",
            attempt,
          });
          break;
        }

        try {
          const resultData = JSON.parse(resultJson);
          const resultUrls: string[] = resultData.resultUrls || [];

          if (!resultUrls[0]) {
            throw new Error("No video URL in result");
          }

          await downloadVideo(resultUrls[0], jobId);

          const completed_at = new Date().toISOString();
          updateJob(jobId, {
            status: "completed",
            progress: 100,
            completed_at,
          });

          pollSuccess = true;
        } catch (e) {
          const errMsg = e instanceof Error ? e.message : String(e);
          updateJob(jobId, {
            status: "fail",
            reason: `Download failed: ${errMsg}`,
            attempt,
          });
        }
        break;
      }

      if (state === "fail") {
        updateJob(jobId, {
          status: "fail",
          reason: failMsg || "Generation failed",
          attempt,
        });
        break;
      }
    }

    if (pollSuccess) {
      return;
    }

    await sleep(getBackoffDelay(attempt));
  }

  updateJob(jobId, {
    status: "fail",
    reason: "Max retries exceeded",
  });
}

export function stopGeneration(jobId: string): void {
  STOP_SIGNALS[jobId] = true;
}

export function resetStopSignal(jobId: string): void {
  STOP_SIGNALS[jobId] = false;
}
