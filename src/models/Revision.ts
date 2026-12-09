import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * One change to a legend's facts: an edit by its author or an admin, a suggestion from anyone
 * signed in (pending until reviewed), or a revert. `before` and `after` hold only the changed fields.
 */
const RevisionSchema = new Schema(
  {
    legend: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    kind: { type: String, enum: ["create", "edit", "suggestion", "revert"], required: true },
    status: { type: String, enum: ["applied", "pending", "rejected", "withdrawn"], required: true },
    summary: { type: String, trim: true, default: "" },
    before: { type: Schema.Types.Mixed, default: {} },
    after: { type: Schema.Types.Mixed, default: {} },
    reviewer: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    /** The revision a revert undid. */
    revertOf: { type: Schema.Types.ObjectId, ref: "Revision" },
  },
  { timestamps: true, minimize: false },
);

RevisionSchema.index({ legend: 1, createdAt: -1 });
RevisionSchema.index({ status: 1, createdAt: -1 });
RevisionSchema.index({ author: 1, status: 1 });

export const Revision: Model<InferSchemaType<typeof RevisionSchema>> =
  (mongoose.models.Revision as Model<InferSchemaType<typeof RevisionSchema>>) || mongoose.model("Revision", RevisionSchema);
