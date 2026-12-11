import mongoose, { Schema } from "mongoose";

export interface OrderItemFields {
  productId: number;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface ShippingAddressFields {
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
}

interface OrderFields {
  userId: mongoose.Types.ObjectId;
  items: OrderItemFields[];
  total: number;
  shippingAddress: ShippingAddressFields;
  status: "pending";
}

const orderSchema = new Schema<OrderFields>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: [
      {
        _id: false,
        productId: { type: Number, required: true },
        name: { type: String, required: true },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1, max: 99 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    shippingAddress: {
      _id: false,
      name: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    status: { type: String, enum: ["pending"], default: "pending", required: true },
  },
  { timestamps: true }
);

export const Order = mongoose.models.Order ?? mongoose.model<OrderFields>("Order", orderSchema);
