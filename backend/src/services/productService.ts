import { Product, productResponse } from "../models/Product";
import type { ProductFields } from "../models/Product";

export async function searchProducts(term: string, category: string) {
  const filter: Record<string, unknown> = {};

  if (category && category !== "All") {
    filter.category = category;
  }

  if (term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const search = new RegExp(escaped, "i");
    filter.$or = [{ name: search }, { nameMr: search }, { location: search }];
  }

  const products = await Product.find(filter).sort({ id: 1 }).lean();
  return products.map(productResponse);
}

export async function createProduct(fields: Omit<ProductFields, "id">) {
  const latestProduct = await Product.findOne().sort({ id: -1 }).select("id").lean();
  const product = await Product.create({ id: (latestProduct?.id ?? 0) + 1, ...fields });
  return productResponse(product);
}
