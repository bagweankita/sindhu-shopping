import "dotenv/config";
import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getMongoUri } from "../src/config";
import { Product } from "../src/models/Product";

async function seedProducts() {
  await mongoose.connect(getMongoUri());
  const products = JSON.parse(
    await readFile(resolve(process.cwd(), "../frontend/src/data/products.json"), "utf8")
  );
  const result = await Product.bulkWrite(
    products.map((product: { id: number }) => ({
      updateOne: {
        filter: { id: product.id },
        update: { $setOnInsert: product },
        upsert: true,
      },
    }))
  );
  console.log(`Seeded ${result.upsertedCount} new products.`);
}

void seedProducts()
  .catch((error: unknown) => {
    console.error("Failed to seed products:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
