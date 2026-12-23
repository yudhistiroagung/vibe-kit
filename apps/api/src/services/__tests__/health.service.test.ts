import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { IHealthRepository } from "../../repositories/health.repository";
import { HealthService } from "../health.service";

function createFakeRepository() {
  return {
    ping: mock(async () => {}),
  } satisfies IHealthRepository;
}

describe("HealthService", () => {
  let repo: ReturnType<typeof createFakeRepository>;
  let service: HealthService;

  beforeEach(() => {
    repo = createFakeRepository();
    service = new HealthService(repo);
  });

  test("returns ok when database ping succeeds", async () => {
    expect(await service.check()).toEqual({ status: "ok", database: "connected" });
    expect(repo.ping).toHaveBeenCalledTimes(1);
  });

  test("returns error with message when database ping throws an Error", async () => {
    repo.ping.mockImplementationOnce(async () => {
      throw new Error("connection refused");
    });
    expect(await service.check()).toEqual({
      status: "error",
      database: "disconnected",
      message: "connection refused",
    });
  });

  test("returns fallback message for non-Error throws", async () => {
    repo.ping.mockImplementationOnce(async () => {
      throw "boom";
    });
    expect(await service.check()).toEqual({
      status: "error",
      database: "disconnected",
      message: "Database error",
    });
  });
});
