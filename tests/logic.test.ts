import { describe, it, expect } from "vitest";
import { canStartJob, isJobRunning, buildPrompt, getBackoffDelay, slugify } from "@/lib/logic";
import { JobState } from "@/lib/types";

const makeJob = (status: JobState["status"]): JobState => ({
  p1: "q",
  p2: "a",
  status,
  task_id: null,
  attempt: 0,
  progress: 0,
  reason: "",
  created_at: new Date().toISOString(),
  completed_at: null,
  checked: false,
});

const noVideo = () => false;
const withVideo = () => true;

describe("canStartJob", () => {
  it("should return false when video already exists", () => {
    const state: Record<string, JobState> = {};
    expect(canStartJob("job1", state, withVideo)).toBe(false);
  });

  it("should return true when job does not exist and no video", () => {
    const state: Record<string, JobState> = {};
    expect(canStartJob("new_job", state, noVideo)).toBe(true);
  });

  it("should return false when job status is completed", () => {
    const state: Record<string, JobState> = { job1: makeJob("completed") };
    expect(canStartJob("job1", state, noVideo)).toBe(false);
  });

  it("should return false when job status is processing", () => {
    const state: Record<string, JobState> = { job1: makeJob("processing") };
    expect(canStartJob("job1", state, noVideo)).toBe(false);
  });

  it("should return false when job status is waiting", () => {
    const state: Record<string, JobState> = { job1: makeJob("waiting") };
    expect(canStartJob("job1", state, noVideo)).toBe(false);
  });

  it("should return true when job status is pending", () => {
    const state: Record<string, JobState> = { job1: makeJob("pending") };
    expect(canStartJob("job1", state, noVideo)).toBe(true);
  });

  it("should return true when job status is fail", () => {
    const state: Record<string, JobState> = { job1: makeJob("fail") };
    expect(canStartJob("job1", state, noVideo)).toBe(true);
  });

  it("should return true when job status is stopped", () => {
    const state: Record<string, JobState> = { job1: makeJob("stopped") };
    expect(canStartJob("job1", state, noVideo)).toBe(true);
  });
});

describe("isJobRunning", () => {
  it("should return false when job does not exist", () => {
    const state: Record<string, JobState> = {};
    expect(isJobRunning("nonexistent", state)).toBe(false);
  });

  it("should return true when status is processing", () => {
    const state: Record<string, JobState> = { job1: makeJob("processing") };
    expect(isJobRunning("job1", state)).toBe(true);
  });

  it("should return true when status is waiting", () => {
    const state: Record<string, JobState> = { job1: makeJob("waiting") };
    expect(isJobRunning("job1", state)).toBe(true);
  });

  it("should return false when status is completed", () => {
    const state: Record<string, JobState> = { job1: makeJob("completed") };
    expect(isJobRunning("job1", state)).toBe(false);
  });

  it("should return false when status is fail", () => {
    const state: Record<string, JobState> = { job1: makeJob("fail") };
    expect(isJobRunning("job1", state)).toBe(false);
  });

  it("should return false when status is pending", () => {
    const state: Record<string, JobState> = { job1: makeJob("pending") };
    expect(isJobRunning("job1", state)).toBe(false);
  });
});

describe("buildPrompt", () => {
  it("should replace {p1} with question text", () => {
    const prompt = buildPrompt("What is love?", "It is caring.", "Q: {p1} A: {p2}");
    expect(prompt).toContain("What is love?");
  });

  it("should replace {p2} with answer text", () => {
    const prompt = buildPrompt("What is love?", "It is caring.", "Q: {p1} A: {p2}");
    expect(prompt).toContain("It is caring.");
  });

  it("should throw if basePrompt is empty", () => {
    expect(() => buildPrompt("q", "a", "")).toThrow("BASE_PROMPT is not set");
  });

  it("should handle special characters in p1 and p2", () => {
    const prompt = buildPrompt("What? \"Why?\"", "It's \"complicated\".", "Q: {p1} A: {p2}");
    expect(prompt).toContain("What? \"Why?\"");
    expect(prompt).toContain("It's \"complicated\".");
  });

  it("should handle unicode/special characters", () => {
    const prompt = buildPrompt("Miért süt?", "Mert finom.", "Q: {p1} A: {p2}");
    expect(prompt).toContain("Miért süt?");
    expect(prompt).toContain("Mert finom.");
  });
});

describe("getBackoffDelay", () => {
  it("should return base delay for first attempt", () => {
    expect(getBackoffDelay(1)).toBe(20);
  });

  it("should increase delay exponentially", () => {
    expect(getBackoffDelay(2)).toBe(30);
    expect(getBackoffDelay(3)).toBe(45);
    expect(getBackoffDelay(4)).toBe(67.5);
    expect(getBackoffDelay(5)).toBe(101.25);
  });

  it("should cap at 60 seconds", () => {
    expect(getBackoffDelay(16)).toBe(101.25);
    expect(getBackoffDelay(999)).toBe(101.25);
  });

  it("should use custom base delay", () => {
    expect(getBackoffDelay(1, 10)).toBe(10);
    expect(getBackoffDelay(2, 10)).toBe(15);
  });
});

describe("slugify", () => {
  it("should lowercase and join first 3 words", () => {
    expect(slugify("Miért süt otthon kenyeret")).toBe("miert_sut_otthon");
  });

  it("should remove special characters", () => {
    expect(slugify("Hello! How are you?")).toBe("hello_how_are");
  });

  it("should strip hungarian diacritics", () => {
    expect(slugify("á é í ó ö ő ú ü ű")).toBe("a_e_i");
  });

  it("should handle short text", () => {
    expect(slugify("Hi")).toBe("hi");
  });

  it("should be stable for same input", () => {
    const input = "Miért süt otthon kenyeret?";
    expect(slugify(input)).toBe(slugify(input));
  });

  it("should handle empty string", () => {
    expect(slugify("")).toBe("");
  });
});
