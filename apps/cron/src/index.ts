import { closeDb } from "@vibe-kit/db";
import { Cron } from "croner";
import { jobs } from "./jobs/index";
import { executeJob } from "./runner";

const scheduledTasks: Cron[] = [];

for (const job of Object.values(jobs)) {
  const task = new Cron(job.schedule, { protect: true }, async () => {
    try {
      await executeJob(job);
    } catch {
      // Error is already logged and recorded in cron_runs
    }
  });
  scheduledTasks.push(task);
  console.log(`[cron] scheduled "${job.name}" (${job.schedule}) - ${job.description}`);
}

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[cron] received ${signal}, stopping schedulers...`);
  for (const task of scheduledTasks) {
    task.stop();
  }
  await closeDb();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
