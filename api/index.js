// Vercel serverless entry: every /api/* request is handled by the same Express app
// that runs locally with `npm run dev` in backend/.
import { app } from "../backend/src/app.js";

export default app;
