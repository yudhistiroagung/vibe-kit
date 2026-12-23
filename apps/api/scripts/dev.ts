/**
 * Dev entrypoint: keeps `src/routes/routes.gen.ts` in sync while running the API with hot reload.
 */
import { join } from "node:path";
import { generateRoutes, watchRoutes } from "./generate-routes";

const apiRoot = join(import.meta.dir, "..");

await generateRoutes();
const watcher = watchRoutes();

const server = Bun.spawn(["bun", "--env-file=../../.env", "--hot", "src/index.ts"], {
  cwd: apiRoot,
  stdio: ["inherit", "inherit", "inherit"],
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}

const exitCode = await server.exited;
watcher.close();
process.exit(exitCode);
