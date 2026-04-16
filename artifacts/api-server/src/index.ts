import app from "./app";
import { logger } from "./lib/logger";
import { getTesseractWorker, terminateTesseractWorker } from "./services/tesseract";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function startServer() {
  await getTesseractWorker();

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
}

process.on("SIGTERM", async () => {
  logger.info("SIGTERM received, shutting down");
  await terminateTesseractWorker();
  process.exit(0);
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received, shutting down");
  await terminateTesseractWorker();
  process.exit(0);
});

startServer().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
