import { createWorker, type Worker } from "tesseract.js";
import { logger } from "../lib/logger";

let worker: Worker | null = null;
let initializingPromise: Promise<Worker> | null = null;

export async function getTesseractWorker(): Promise<Worker> {
  if (worker) return worker;

  if (initializingPromise) return initializingPromise;

  initializingPromise = (async () => {
    logger.info("Initializing Tesseract worker...");
    const w = await createWorker("eng", 1, {
      langPath: ".",
      logger: (m) => {
        if (m.status === "recognizing text") {
          logger.debug({ progress: m.progress }, "Tesseract progress");
        }
      },
    });
    logger.info("Tesseract worker ready");
    worker = w;
    return w;
  })();

  return initializingPromise;
}

export async function terminateTesseractWorker(): Promise<void> {
  if (worker) {
    await worker.terminate();
    worker = null;
    initializingPromise = null;
    logger.info("Tesseract worker terminated");
  }
}
