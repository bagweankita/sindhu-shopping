import "dotenv/config";
import app from "./app";
import { getJwtSecret } from "./config";
import { connectToDatabase } from "./db";

async function startServer() {
  getJwtSecret();
  await connectToDatabase();

  const port = Number(process.env.PORT ?? 4000);
  app.listen(port, () => {
    console.log(`Sindhu Shopping API listening on http://localhost:${port}`);
  });
}

void startServer().catch((error: unknown) => {
  console.error("Failed to start the API server:", error);
  process.exitCode = 1;
});
