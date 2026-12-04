import { afterEach, describe, expect, it, vi } from "vitest";
import { createLimiter, hashPassword, verifyPassword } from "./auth";

describe("passwords", () => {
  it("accepts the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterz", hash)).toBe(false);
  });

  it("salts every hash, so equal passwords give different hashes", async () => {
    expect(await hashPassword("same password")).not.toBe(await hashPassword("same password"));
  });

  it("never throws on a malformed stored hash", async () => {
    expect(await verifyPassword("anything", "REPLACE_WITH_REAL_HASH")).toBe(false);
    expect(await verifyPassword("anything", "")).toBe(false);
    expect(await verifyPassword("anything", "scrypt$x$y$z$zz$zz")).toBe(false);
  });
});

describe("login limiter", () => {
  afterEach(() => vi.useRealTimers());

  it("blocks a key after too many failures and unblocks after success or time", () => {
    vi.useFakeTimers();
    const limiter = createLimiter(3, 1000);
    expect(limiter.blocked("a")).toBe(false);
    limiter.fail("a");
    limiter.fail("a");
    expect(limiter.blocked("a")).toBe(false);
    limiter.fail("a");
    expect(limiter.blocked("a")).toBe(true);
    expect(limiter.blocked("b")).toBe(false); // other keys are unaffected

    limiter.clear("a");
    expect(limiter.blocked("a")).toBe(false);

    limiter.fail("a");
    limiter.fail("a");
    limiter.fail("a");
    expect(limiter.blocked("a")).toBe(true);
    vi.advanceTimersByTime(1001);
    expect(limiter.blocked("a")).toBe(false);
  });
});
