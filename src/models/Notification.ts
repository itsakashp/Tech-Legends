import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** Something that happened that a member should hear about, shown under the bell. */
const NotificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["reply", "comment"], required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    legend: { type: Schema.Types.ObjectId, ref: "Legend" },
    comment: { type: Schema.Types.ObjectId, ref: "Comment" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, read: 1 });
// Old notifications clear themselves out after 90 days.
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Notification: Model<InferSchemaType<typeof NotificationSchema>> =
  (mongoose.models.Notification as Model<InferSchemaType<typeof NotificationSchema>>) ||
  mongoose.model("Notification", NotificationSchema);
