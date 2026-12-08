import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CommentSchema = new Schema(
  {
    text: { type: String, required: true },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    legend: { type: Schema.Types.ObjectId, ref: "Legend" },
    editedAt: { type: Date },
    /** Hidden after enough reports, until an admin reviews it. */
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

CommentSchema.index({ legend: 1, _id: -1 });
CommentSchema.index({ author: 1 });

export type CommentDoc = InferSchemaType<typeof CommentSchema> & { _id: mongoose.Types.ObjectId };

export const Comment: Model<InferSchemaType<typeof CommentSchema>> =
  (mongoose.models.Comment as Model<InferSchemaType<typeof CommentSchema>>) || mongoose.model("Comment", CommentSchema);
