import { Router } from "express";
import { z } from "zod";
import { authenticatedUserId, requireAuth } from "../middleware/auth";
import { Cart, type CartItemFields } from "../models/Cart";
import { Product, productResponse } from "../models/Product";

const router = Router();
const productIdSchema = z.coerce.number().int().positive();
const quantitySchema = z.object({ quantity: z.number().int().min(0).max(99) });

async function cartSummary(userId: string) {
  const cart = await Cart.findOne({ userId }).lean();
  if (!cart || cart.items.length === 0) {
    return { items: [], total: 0, count: 0 };
  }

  const cartItems: CartItemFields[] = cart.items.map((item: CartItemFields) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));
  const products = await Product.find({ id: { $in: cartItems.map((item) => item.productId) } }).lean();
  const byId = new Map(products.map((product) => [product.id, product]));
  const items = cartItems.flatMap((item) => {
    const product = byId.get(item.productId);
    return product
      ? [{ productId: item.productId, quantity: item.quantity, product: productResponse(product) }]
      : [];
  });

  return {
    items,
    total: items.reduce((sum: number, item) => sum + item.product.price * item.quantity, 0),
    count: items.reduce((sum: number, item) => sum + item.quantity, 0),
  };
}

router.get("/", requireAuth, async (request, response) => {
  return response.json(await cartSummary(authenticatedUserId(request)));
});

router.post("/items", requireAuth, async (request, response) => {
  const parsed = z.object({ productId: productIdSchema }).safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({ error: "A valid productId is required." });
  }

  const { productId } = parsed.data;
  const productExists = await Product.exists({ id: productId });
  if (!productExists) {
    return response.status(404).json({ error: "Product not found." });
  }

  const userId = authenticatedUserId(request);
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = new Cart({ userId, items: [] });
  }

  const item = cart.items.find((entry: CartItemFields) => entry.productId === productId);
  if (item) {
    if (item.quantity >= 99) {
      return response.status(400).json({ error: "Maximum quantity per item is 99." });
    }
    item.quantity += 1;
  } else {
    cart.items.push({ productId, quantity: 1 });
  }

  await cart.save();
  return response.json(await cartSummary(userId));
});

router.patch("/items/:productId", requireAuth, async (request, response) => {
  const productId = productIdSchema.safeParse(request.params.productId);
  const parsed = quantitySchema.safeParse(request.body);
  if (!productId.success || !parsed.success) {
    return response.status(400).json({ error: "Provide a valid productId and quantity from 0 to 99." });
  }

  const userId = authenticatedUserId(request);
  const cart = await Cart.findOne({ userId });
  if (cart) {
    const item = cart.items.find((entry: CartItemFields) => entry.productId === productId.data);
    if (item) {
      if (parsed.data.quantity === 0) {
        cart.items = cart.items.filter((entry: CartItemFields) => entry.productId !== productId.data);
      } else {
        item.quantity = parsed.data.quantity;
      }
      await cart.save();
    }
  }
  return response.json(await cartSummary(userId));
});

router.delete("/items/:productId", requireAuth, async (request, response) => {
  const productId = productIdSchema.safeParse(request.params.productId);
  if (!productId.success) {
    return response.status(400).json({ error: "A valid productId is required." });
  }

  const userId = authenticatedUserId(request);
  await Cart.updateOne({ userId }, { $pull: { items: { productId: productId.data } } });
  return response.json(await cartSummary(userId));
});

router.delete("/", requireAuth, async (request, response) => {
  await Cart.deleteOne({ userId: authenticatedUserId(request) });
  return response.json({ items: [], total: 0, count: 0 });
});

export default router;
