import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { loadUser } from "./middleware/auth.js";
import { errorHandler, notFoundRoute } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import betRoutes from "./routes/betRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import metaRoutes from "./routes/metaRoutes.js";

export const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json({ limit: "20kb" }));
app.use(loadUser);                              // sets req.user when a valid token is sent

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bets", betRoutes);
app.use("/api/posts", postRoutes);
app.use("/api", metaRoutes);

app.use(notFoundRoute);
app.use(errorHandler);
