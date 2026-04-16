import { type Request, type Response } from "express";
import { processImages } from "../services/ocr";
import { z } from "zod";

const OcrRequestSchema = z.object({
  images: z
    .array(z.string().url())
    .min(1, "At least one image URL is required")
    .max(3, "Maximum 3 images per request"),
});

export async function handleOcrRequest(req: Request, res: Response): Promise<void> {
  const parsed = OcrRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid request",
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  const { images } = parsed.data;

  const results = await processImages(images);

  res.json({ results });
}
