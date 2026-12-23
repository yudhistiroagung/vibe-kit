import type { IHealthRepository } from "../repositories/health.repository";

export type HealthStatus =
  | { status: "ok"; database: "connected" }
  | { status: "error"; database: "disconnected"; message: string };

export interface IHealthService {
  check(): Promise<HealthStatus>;
}

export class HealthService implements IHealthService {
  constructor(private readonly healthRepository: IHealthRepository) {}

  async check(): Promise<HealthStatus> {
    try {
      await this.healthRepository.ping();
      return { status: "ok", database: "connected" };
    } catch (error) {
      return {
        status: "error",
        database: "disconnected",
        message: error instanceof Error ? error.message : "Database error",
      };
    }
  }
}
