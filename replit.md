# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **OCR**: Tesseract.js (single persistent worker, p-queue concurrency=1)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## OCR Service

### Endpoints

- `GET /api/healthz` — health check, returns `{ "status": "ok" }`
- `POST /api/ocr` — process image URLs with OCR

### POST /api/ocr

**Request:**
```json
{
  "images": ["url1", "url2"]
}
```
Max 3 images per request.

**Response:**
```json
{
  "results": [
    {
      "imageUrl": "url1",
      "words": [
        { "text": "Hello", "x": 100, "y": 150, "width": 80, "height": 30 }
      ]
    }
  ]
}
```

### Architecture

- `src/services/tesseract.ts` — singleton Tesseract.js worker (initialized once at startup)
- `src/queue/ocrQueue.ts` — p-queue with concurrency=1, processes images sequentially
- `src/services/ocr.ts` — downloads image via Axios, runs OCR, extracts word-level bounding boxes
- `src/controllers/ocrController.ts` — validates request, returns structured JSON
- `src/routes/ocr.ts` — POST /ocr route
- `tesseract.js` is externalized from the esbuild bundle so its worker script path resolves correctly
