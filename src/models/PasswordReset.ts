import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** A one-time password reset link. Only a hash of the token is stored; the document is deleted when used. */
const PasswordResetSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Expired links delete themselves.
PasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordReset: Model<InferSchemaType<typeof PasswordResetSchema>> =
  (mongoose.models.PasswordReset as Model<InferSchemaType<typeof PasswordResetSchema>>) ||
  mongoose.model("PasswordReset", PasswordResetSchema);
