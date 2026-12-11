import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { resolve } from "node:path";
import { AppError } from "./errors";
import adminRouter from "./routes/admin";
import authRouter from "./routes/auth";
import cartRouter from "./routes/cart";
import ordersRouter from "./routes/orders";
import productsRouter from "./routes/products";
import wishlistRouter from "./routes/wishlist";

const app = express();
const frontendOrigins = (process.env.FRONTEND_ORIGINS ?? "http://localhost:3000,http://localhost:3001")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || frontendOrigins.includes(origin));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use("/uploads", express.static(resolve(process.cwd(), "uploads"), {
  dotfiles: "deny",
  index: false,
  maxAge: "1d",
}));

app.get("/api/health", (_request, response) => {
  return response.json({ status: "ok" });
});
app.use("/api/admin", adminRouter);
app.use("/api/products", productsRouter);
app.use("/api/auth", authRouter);
app.use("/api/cart", cartRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/orders", ordersRouter);

app.use((_request, response) => {
  return response.status(404).json({ error: "API endpoint not found." });
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({ error: error.message });
  }
  console.error("Unhandled API error:", error);
  return response.status(500).json({ error: "An unexpected server error occurred." });
});

export default app;
