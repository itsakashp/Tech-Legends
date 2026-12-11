import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * "Citation needed": a member points at a sentence in a legend's biography that needs a source.
 * Open flags are listed on the legend's page and on the help-wanted board until an admin resolves
 * them (a source was added) or dismisses them.
 */
const CitationFlagSchema = new Schema(
  {
    legend: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    claim: { type: String, trim: true, required: true },
    note: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

CitationFlagSchema.index({ legend: 1, status: 1 });
CitationFlagSchema.index({ status: 1, createdAt: -1 });

export const CitationFlag: Model<InferSchemaType<typeof CitationFlagSchema>> =
  (mongoose.models.CitationFlag as Model<InferSchemaType<typeof CitationFlagSchema>>) ||
  mongoose.model("CitationFlag", CitationFlagSchema);
