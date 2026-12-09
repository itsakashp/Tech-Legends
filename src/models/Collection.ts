import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** A curated, ordered list of legends with its own shareable page, e.g. "Women in computing". */
const CollectionSchema = new Schema(
  {
    slug: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    items: {
      type: [
        new Schema(
          {
            legend: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
            /** Why they're on the list, e.g. "1983 · Unix". */
            note: { type: String, trim: true, default: "" },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    author: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

CollectionSchema.index({ slug: 1 }, { unique: true });
CollectionSchema.index({ "items.legend": 1 });

export const Collection: Model<InferSchemaType<typeof CollectionSchema>> =
  (mongoose.models.Collection as Model<InferSchemaType<typeof CollectionSchema>>) ||
  mongoose.model("Collection", CollectionSchema);
