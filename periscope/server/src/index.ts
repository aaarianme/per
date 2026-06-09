import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { initSchema } from "./db/index.js";
import { seedDatabase } from "./db/seed.js";
import { registerRoutes } from "./routes/index.js";
import { startScheduler } from "./scheduler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  initSchema();
  // Seed mode is mandatory by default so the demo is always usable, but set
  // PERISCOPE_SEED=0 to start from an empty database (e.g. a from-scratch LIVE
  // demo where you add real companies one by one).
  const seedEnabled = (process.env.PERISCOPE_SEED ?? "1") !== "0";
  const seeded = seedEnabled ? seedDatabase() : { skipped: true, companies: 0, reason: "PERISCOPE_SEED=0" };
  startScheduler();

  const app = Fastify({ logger: { level: "warn" } });
  await app.register(cors, { origin: true });

  await registerRoutes(app);

  // Serve the built client if present (single-port deploy).
  const clientDist = path.resolve(__dirname, "../../client/dist");
  if (fs.existsSync(clientDist)) {
    await app.register(fastifyStatic, { root: clientDist, prefix: "/" });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith("/api")) return reply.code(404).send({ error: "not found" });
      return reply.sendFile("index.html");
    });
  }

  app.get("/health", async () => ({ ok: true, mode: config.liveCapable ? "LIVE" : "SEEDED" }));

  await app.listen({ port: config.port, host: "0.0.0.0" });
  // eslint-disable-next-line no-console
  console.log(
    `[periscope] listening on http://0.0.0.0:${config.port} — mode=${config.liveCapable ? "LIVE" : "SEEDED"} — seeded=${JSON.stringify(seeded)}`,
  );
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[periscope] fatal", err);
  process.exit(1);
});
