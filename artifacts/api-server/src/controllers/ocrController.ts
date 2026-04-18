import { type Request, type Response } from "express";
import { processImages } from "../services/ocr";
import { HandleOcrBody } from "@workspace/api-zod";

export async function handleOcrRequest(req: Request, res: Response): Promise<void> {
  const parsed = HandleOcrBody.safeParse(req.body);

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
