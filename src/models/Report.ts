import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { REPORT_REASONS } from "@/lib/constants";

const ReportSchema = new Schema(
  {
    comment: { type: Schema.Types.ObjectId, ref: "Comment", required: true },
    legend: { type: Schema.Types.ObjectId, ref: "Legend" },
    reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, enum: REPORT_REASONS.map((r) => r.id), required: true },
    note: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["open", "dismissed", "resolved"], default: "open" },
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

// One report per person per comment.
ReportSchema.index({ comment: 1, reporter: 1 }, { unique: true });
ReportSchema.index({ status: 1, createdAt: -1 });

export const Report: Model<InferSchemaType<typeof ReportSchema>> =
  (mongoose.models.Report as Model<InferSchemaType<typeof ReportSchema>>) || mongoose.model("Report", ReportSchema);
