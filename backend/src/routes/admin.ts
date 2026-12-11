import { Router, type NextFunction, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import multer from "multer";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { createProduct } from "../services/productService";
import { adminProductSchema } from "../validators/adminProduct";
import { Order, type OrderItemFields } from "../models/Order";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { AppError } from "../errors";

const router = Router();
const uploadDirectory = resolve(process.cwd(), "uploads");
const imageExtensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const imageUpload = multer({
  storage: multer.diskStorage({
    destination(_request, _file, callback) {
      try {
        mkdirSync(uploadDirectory, { recursive: true });
        callback(null, uploadDirectory);
      } catch (error) {
        callback(
          error instanceof Error ? error : new Error("Could not create product image directory."),
          uploadDirectory
        );
      }
    },
    filename(_request, file, callback) {
      callback(null, `${randomUUID()}${imageExtensions[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8 },
  fileFilter(_request, file, callback) {
    if (!imageExtensions[file.mimetype]) {
      callback(new AppError(400, "Upload a JPG, PNG, or WebP image."));
      return;
    }
    callback(null, true);
  },
});

function parseProductImage(request: Request, response: Response, next: NextFunction) {
  imageUpload.single("image")(request, response, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Product images must be 5 MB or smaller."
        : "Upload one product image and check the form fields.";
      response.status(400).json({ error: message });
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
}

async function removeUploadedFile(path: string) {
  try {
    await unlink(path);
  } catch (error) {
    console.error("Could not remove rejected product image:", error);
  }
}

async function hasValidImageSignature(path: string, mimeType: string) {
  const image = await readFile(path);
  if (mimeType === "image/jpeg") {
    return image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  return mimeType === "image/webp" &&
    image.toString("ascii", 0, 4) === "RIFF" &&
    image.toString("ascii", 8, 12) === "WEBP";
}

router.get("/overview", requireAuth, requireAdmin, async (_request, response) => {
  const [products, orders, customers] = await Promise.all([
    Product.find().sort({ id: 1 }).lean(),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    User.countDocuments(),
  ]);

  const allOrders = await Order.find().select("total").lean();
  const revenue = allOrders.reduce((sum, order) => sum + order.total, 0);

  return response.json({
    metrics: {
      products: products.length,
      orders: allOrders.length,
      customers,
      revenue,
    },
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      nameMr: product.nameMr,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      emoji: product.emoji,
      imageUrl: product.imageUrl,
      location: product.location,
      rating: product.rating,
    })),
    recentOrders: orders.map((order) => ({
      id: String(order._id),
      total: order.total,
      status: order.status,
      customerName: order.shippingAddress.name,
      itemCount: order.items.reduce((sum: number, item: OrderItemFields) => sum + item.quantity, 0),
      createdAt: order.createdAt,
    })),
  });
});

router.post("/products", requireAuth, requireAdmin, parseProductImage, async (request, response) => {
  const numberField = (value: unknown) =>
    typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN;
  const parsed = adminProductSchema.safeParse({
    ...request.body,
    price: numberField(request.body.price),
    originalPrice: numberField(request.body.originalPrice),
    rating: numberField(request.body.rating),
  });
  if (!parsed.success) {
    if (request.file) await removeUploadedFile(request.file.path);
    return response.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Enter valid product details.",
    });
  }

  if (request.file && !(await hasValidImageSignature(request.file.path, request.file.mimetype))) {
    await removeUploadedFile(request.file.path);
    return response.status(400).json({ error: "The uploaded file is not a valid JPG, PNG, or WebP image." });
  }

  try {
    const product = await createProduct({
      ...parsed.data,
      ...(request.file ? { imageUrl: `/uploads/${request.file.filename}` } : {}),
    });
    return response.status(201).json(product);
  } catch (error) {
    if (request.file) await removeUploadedFile(request.file.path);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return response.status(409).json({ error: "A product ID conflict occurred. Please try again." });
    }
    throw error;
  }
});

export default router;
