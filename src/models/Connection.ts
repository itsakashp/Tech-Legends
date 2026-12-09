import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { KIND_IDS } from "@/lib/connections";

/** A relationship between two legends. Symmetric kinds store the smaller legend id in `from`. */
const ConnectionSchema = new Schema(
  {
    from: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
    to: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
    kind: { type: String, enum: KIND_IDS, required: true },
    note: { type: String, trim: true, default: "" },
    /** Who added it; curated connections have none. */
    author: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

ConnectionSchema.index({ from: 1, to: 1, kind: 1 }, { unique: true });
ConnectionSchema.index({ to: 1 });

export const Connection: Model<InferSchemaType<typeof ConnectionSchema>> =
  (mongoose.models.Connection as Model<InferSchemaType<typeof ConnectionSchema>>) ||
  mongoose.model("Connection", ConnectionSchema);
