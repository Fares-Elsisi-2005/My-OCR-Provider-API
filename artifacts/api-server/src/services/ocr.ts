import axios from "axios";
import type { Block, Paragraph, Line, Word } from "tesseract.js";
import { getTesseractWorker } from "./tesseract";
import ocrQueue from "../queue/ocrQueue";
import { logger } from "../lib/logger";

const IMAGE_TIMEOUT_MS = 10_000;

export interface WordResult {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OcrImageResult {
  imageUrl: string;
  words: WordResult[];
  error?: string;
}

async function downloadImageBuffer(url: string): Promise<Buffer> {
  const response = await axios.get<ArrayBuffer>(url, {
    responseType: "arraybuffer",
    timeout: IMAGE_TIMEOUT_MS,
    maxContentLength: 20 * 1024 * 1024,
  });
  return Buffer.from(response.data);
}

function extractWords(blocks: Block[] | null): WordResult[] {
  const results: WordResult[] = [];

  if (!blocks) return results;

  for (const block of blocks) {
    for (const para of block.paragraphs as Paragraph[]) {
      for (const line of para.lines as Line[]) {
        for (const word of line.words as Word[]) {
          const txt = word.text.trim();
          if (txt) {
            results.push({
              text: txt,
              x: word.bbox.x0,
              y: word.bbox.y0,
              width: word.bbox.x1 - word.bbox.x0,
              height: word.bbox.y1 - word.bbox.y0,
            });
          }
        }
      }
    }
  }

  return results;
}

async function processImageWithTesseract(buffer: Buffer): Promise<WordResult[]> {
  const worker = await getTesseractWorker();
  const { data } = await worker.recognize(buffer, {}, { blocks: true });
  // Immediately release buffer reference to free memory as per requirements
  (buffer as any) = null;
  return extractWords(data.blocks);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout: processing ${label} exceeded ${ms}ms`));
    }, ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function processImage(imageUrl: string): Promise<OcrImageResult> {
  return ocrQueue.add(async () => {
    const start = Date.now();
    logger.info({ imageUrl }, "Starting OCR for image");

    try {
      const words = await withTimeout(
        (async () => {
          const buffer = await downloadImageBuffer(imageUrl);
          const result = await processImageWithTesseract(buffer);
          return result;
        })(),
        IMAGE_TIMEOUT_MS,
        imageUrl
      );

      const elapsed = Date.now() - start;
      logger.info({ imageUrl, elapsed, wordCount: words.length }, "OCR completed successfully");

      return { imageUrl, words };
    } catch (err: unknown) {
      const elapsed = Date.now() - start;
      const message = err instanceof Error ? err.message : String(err);
      logger.error({ imageUrl, elapsed, error: message }, "OCR failed for image");
      return { imageUrl, words: [], error: message };
    }
  }) as Promise<OcrImageResult>;
}

export async function processImages(imageUrls: string[]): Promise<OcrImageResult[]> {
  const jobs = imageUrls.map((url) => processImage(url));
  return Promise.all(jobs);
}
