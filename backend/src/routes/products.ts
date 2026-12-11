import { Router } from "express";
import { searchProducts } from "../services/productService";
import { normalizeProductQuery } from "../validators/productQuery";

const router = Router();

router.get("/", async (request, response) => {
  const { term, category } = normalizeProductQuery(request.query);
  return response.json(await searchProducts(term, category));
});

export default router;
