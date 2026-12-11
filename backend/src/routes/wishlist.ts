import { Router } from "express";
import { z } from "zod";
import { authenticatedUserId, requireAuth } from "../middleware/auth";
import { Product } from "../models/Product";
import { Wishlist } from "../models/Wishlist";

const router = Router();
const productIdSchema = z.coerce.number().int().positive();

router.get("/", requireAuth, async (request, response) => {
  const wishlist = await Wishlist.findOne({ userId: authenticatedUserId(request) }).lean();
  return response.json({ productIds: wishlist?.productIds ?? [] });
});

router.post("/:productId", requireAuth, async (request, response) => {
  const productId = productIdSchema.safeParse(request.params.productId);
  if (!productId.success) {
    return response.status(400).json({ error: "A valid productId is required." });
  }
  if (!(await Product.exists({ id: productId.data }))) {
    return response.status(404).json({ error: "Product not found." });
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { userId: authenticatedUserId(request) },
    { $addToSet: { productIds: productId.data } },
    { upsert: true, new: true }
  ).lean();
  return response.json({ productIds: wishlist.productIds });
});

router.delete("/:productId", requireAuth, async (request, response) => {
  const productId = productIdSchema.safeParse(request.params.productId);
  if (!productId.success) {
    return response.status(400).json({ error: "A valid productId is required." });
  }

  const wishlist = await Wishlist.findOneAndUpdate(
    { userId: authenticatedUserId(request) },
    { $pull: { productIds: productId.data } },
    { new: true }
  ).lean();
  return response.json({ productIds: wishlist?.productIds ?? [] });
});

export default router;
