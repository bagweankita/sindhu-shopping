import { useEffect, useState } from "react";
import { getProducts } from "@/services/products";
import type { Product } from "@/types/product";

export function useProducts(search: string, category: string) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError("");
      try {
        setProducts(await getProducts(search, category, controller.signal));
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        console.error("Failed to load products:", loadError);
        setError("Products could not be loaded. Please try again later.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadProducts();
    return () => controller.abort();
  }, [category, search]);

  return { products, loading, error };
}
