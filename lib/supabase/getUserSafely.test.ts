import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { getUserSafely } from "./getUserSafely";

// Silence the logger's console output for the timeout test below --
// asserting it fires is done via a spy, not by reading stdout.
vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("@sentry/nextjs", () => ({
  captureMessage: vi.fn(),
  captureException: vi.fn(),
}));

function fakeSupabase(getUserImpl: () => Promise<{ data: { user: unknown } }>) {
  return { auth: { getUser: getUserImpl } } as never;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("getUserSafely", () => {
  it("returns the real user when getUser() resolves quickly", async () => {
    const supabase = fakeSupabase(() =>
      Promise.resolve({ data: { user: { id: "real-user" } } })
    );

    const promise = getUserSafely(supabase);
    // getUser() resolves on its own microtask queue -- no timer to advance.
    const result = await promise;
    expect(result.data.user).toEqual({ id: "real-user" });
  });

  it("falls back to a null user once the timeout elapses, without waiting for getUser()", async () => {
    const supabase = fakeSupabase(
      () => new Promise(() => {}) // never resolves -- simulates the observed multi-second+ hang
    );

    const promise = getUserSafely(supabase);
    await vi.advanceTimersByTimeAsync(15000);
    const result = await promise;
    expect(result.data.user).toBeNull();
  });

  it("logs a warning and reports to Sentry when the timeout branch is the one that actually wins", async () => {
    const { logger } = await import("@/lib/logger");
    const Sentry = await import("@sentry/nextjs");
    const supabase = fakeSupabase(() => new Promise(() => {}));

    const promise = getUserSafely(supabase);
    await vi.advanceTimersByTimeAsync(15000);
    await promise;

    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("timed out"),
      expect.any(Object)
    );
    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      expect.stringContaining("timed out"),
      expect.objectContaining({ level: "warning" })
    );
  });

  it("does not log anything when getUser() wins the race", async () => {
    const { logger } = await import("@/lib/logger");
    const supabase = fakeSupabase(() =>
      Promise.resolve({ data: { user: { id: "real-user" } } })
    );

    await getUserSafely(supabase);
    expect(logger.warn).not.toHaveBeenCalled();
  });
});
