# CoursePilot

CoursePilot is a grounded academic assistant: students bring their own course material, ask questions against it, and create focused practice tests from the same library.

## Product flow

Signup -> create a course -> upload a PDF -> process and index it -> ask a grounded question with citations -> generate a test -> complete and submit it.

## Architecture

- `frontend/`: React, Vite, React Router, Axios, and plain CSS.
- `backend/`: Express REST API, Mongoose models, cookie-based JWT auth, PDF processing, retrieval, and AI provider abstraction.
- MongoDB stores users, courses, documents, chunks, chats, messages, and tests. The chunk schema is ready for Atlas Vector Search embeddings; the six-hour implementation uses a dependable text retrieval fallback when embeddings are not configured.

## RAG pipeline

Uploaded PDFs are validated, stored, parsed with `pdf-parse`, normalized, chunked, and saved with document/page metadata. Chat and test routes retrieve only chunks matching the authenticated user and course, assemble bounded context, and pass it through strict grounding prompts. Citations are derived from retrieved chunks, never from model output.

## AI fallback

`llmService.js` tries Groq first. Any provider error, timeout, rate limit, or malformed result can move the request to Gemini. Both providers receive the same prompt and context. Without keys, the API reports a clear configuration message or uses a local material excerpt for chat demo mode.

## Setup

1. Install Node.js 20+ and MongoDB Atlas access.
2. Copy `backend/.env.example` to `backend/.env` and fill in `MONGODB_URI`, `JWT_SECRET`, and provider keys.
3. In `backend/`, run `npm install` then `npm run dev`.
4. In `frontend/`, run `npm install` then `npm run dev`.
5. Open `http://localhost:5173`.

## Environment variables

`PORT`, `MONGODB_URI`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `UNSTRUCTURED_API_KEY`, `JWT_SECRET`, and `CLIENT_ORIGIN` belong only in `backend/.env`. API keys are never sent to the browser.

## MongoDB Vector Search

For production retrieval, add an Atlas Vector Search index on `chunks.embedding` and populate embeddings during processing with the selected embedding provider. The current retrieval adapter keeps the ownership and context contracts stable while allowing a text-search fallback for a quick demo.

## Unstructured.io

The processing service is isolated in `backend/src/services/documentProcessor.js`. Replace or extend its PDF extraction step with the Unstructured API using `UNSTRUCTURED_API_KEY` when table/layout fidelity is needed. DOCX and PPTX can be added behind the same service boundary.

## Known limitations

- The UI includes a fast demo state for an unconfigured backend.
- The current processor uses local PDF extraction and deterministic chunking; embeddings, reranking, and Atlas Vector Search are extension points rather than silently simulated.
- Short-answer grading and full test-history screens are next increments after the core MCQ loop.

## Future improvements

Streaming model responses, background job progress, Atlas vector retrieval with reranking, richer file/folder operations, short-answer evaluation, and a full test review screen.
