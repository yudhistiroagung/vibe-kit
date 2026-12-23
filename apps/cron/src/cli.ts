import { closeDb } from "@vibe-kit/db";
import { jobs } from "./jobs/index";
import { executeJob } from "./runner";

const jobName = process.argv[2];
const availableJobs = Object.keys(jobs);

if (!jobName || !(jobName in jobs)) {
  console.error(
    jobName
      ? `Unknown job "${jobName}". Available jobs: ${availableJobs.join(", ")}`
      : `Usage: bun run job <name>. Available jobs: ${availableJobs.join(", ")}`,
  );
  process.exit(1);
}

const job = jobs[jobName];
if (!job) {
  console.error(`Unknown job "${jobName}". Available jobs: ${availableJobs.join(", ")}`);
  process.exit(1);
}

try {
  await executeJob(job);
  await closeDb();
  process.exit(0);
} catch {
  await closeDb();
  process.exit(1);
}
