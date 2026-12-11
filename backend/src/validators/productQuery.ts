type ProductQuery = {
  term: string;
  category: string;
};

export function normalizeProductQuery(query: unknown): ProductQuery {
  if (typeof query !== "object" || query === null) {
    return { term: "", category: "" };
  }

  const values = query as Record<string, unknown>;
  return {
    term: typeof values.q === "string" ? values.q.trim().slice(0, 80) : "",
    category: typeof values.category === "string" ? values.category.trim() : "",
  };
}
