import { Router } from "express";
import { z } from "zod";
import { authenticatedUserId, requireAuth } from "../middleware/auth";
import { Cart, type CartItemFields } from "../models/Cart";
import { Order, type OrderItemFields } from "../models/Order";
import { Product } from "../models/Product";

const router = Router();

const shippingAddressSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{10,15}$/),
  street: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/),
});

router.get("/", requireAuth, async (request, response) => {
  const orders = await Order.find({ userId: authenticatedUserId(request) })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return response.json(
    orders.map((order) => ({
      id: String(order._id),
      items: order.items,
      total: order.total,
      shippingAddress: order.shippingAddress,
      status: order.status,
      createdAt: order.createdAt,
    }))
  );
});

router.post("/", requireAuth, async (request, response) => {
  const parsed = shippingAddressSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Enter a valid shipping address.",
    });
  }

  const userId = authenticatedUserId(request);
  const cart = await Cart.findOne({ userId });
  if (!cart || cart.items.length === 0) {
    return response.status(400).json({ error: "Your cart is empty." });
  }

  const cartItems: CartItemFields[] = cart.items.map((item: CartItemFields) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));
  const products = await Product.find({
    id: { $in: cartItems.map((item) => item.productId) },
  }).lean();
  const productsById = new Map(products.map((product) => [product.id, product]));
  const items: (OrderItemFields | null)[] = cartItems.map((item) => {
    const product = productsById.get(item.productId);
    if (!product) {
      return null;
    }
    return {
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
    };
  });

  if (items.some((item) => item === null)) {
    return response.status(409).json({ error: "A product in your cart is no longer available." });
  }

  const orderItems = items.filter((item): item is OrderItemFields => item !== null);
  const total = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const order = await Order.create({
    userId,
    items: orderItems,
    total,
    shippingAddress: parsed.data,
    status: "pending",
  });
  await Cart.deleteOne({ userId });

  return response.status(201).json({
    order: { id: order.id, total: order.total, status: order.status },
  });
});

export default router;
