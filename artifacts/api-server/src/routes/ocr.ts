import { Router, type IRouter } from "express";
import { handleOcrRequest } from "../controllers/ocrController";

const router: IRouter = Router();

router.post("/ocr", handleOcrRequest);

export default router;
