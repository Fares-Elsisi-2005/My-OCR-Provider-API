import PQueue from "p-queue";
import { logger } from "../lib/logger";

const ocrQueue = new PQueue({ concurrency: 1 });

ocrQueue.on("add", () => {
  logger.info({ queueSize: ocrQueue.size, pending: ocrQueue.pending }, "Job added to OCR queue");
});

ocrQueue.on("next", () => {
  logger.info({ queueSize: ocrQueue.size, pending: ocrQueue.pending }, "OCR queue processing next job");
});

export default ocrQueue;
