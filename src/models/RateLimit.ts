import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});

// MongoDB's TTL monitor removes windows once they expire.
RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<InferSchemaType<typeof RateLimitSchema>> =
  (mongoose.models.RateLimit as Model<InferSchemaType<typeof RateLimitSchema>>) ||
  mongoose.model("RateLimit", RateLimitSchema);
