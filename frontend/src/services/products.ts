import { apiRequest } from "@/lib/api";
import type { Product } from "@/types/product";

export function getProducts(
  search: string,
  category: string,
  signal: AbortSignal
): Promise<Product[]> {
  const query = new URLSearchParams();
  if (search.trim()) query.set("q", search.trim());
  if (category !== "All") query.set("category", category);

  const queryString = query.toString();
  return apiRequest<Product[]>(
    `/products${queryString ? `?${queryString}` : ""}`,
    { signal }
  );
}
