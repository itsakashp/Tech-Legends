import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ImageSchema = new Schema({
  url: { type: String, required: true },
  // Cloudinary public_id (e.g. "Tech-Legends/abc123"), "local/<file>" for disk uploads, "seed/<x>" for seed data.
  filename: { type: String, required: true },
});

const LegendSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true },
    /** Legacy v1 field ("YYYY-MM-DD" string). Kept so the old app keeps working; v2 reads `born`. */
    DOB: { type: String },
    born: { type: Date },
    died: { type: Date },
    /** Place of birth (field name kept from v1). */
    POB: { type: String, trim: true },
    about: { type: String, default: "" },
    knownFor: { type: String, trim: true },
    fields: { type: [String], default: [] },
    quote: { type: String, trim: true },
    quoteSource: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    images: { type: [ImageSchema], default: [] },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    comments: [{ type: Schema.Types.ObjectId, ref: "Comment" }],
    featured: { type: Boolean, default: false },
    favoriteCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

LegendSchema.index({ slug: 1 }, { unique: true, sparse: true });
LegendSchema.index({ born: 1 });
LegendSchema.index({ fields: 1 });

export type LegendDoc = InferSchemaType<typeof LegendSchema> & { _id: mongoose.Types.ObjectId };

export const Legend: Model<InferSchemaType<typeof LegendSchema>> =
  (mongoose.models.Legend as Model<InferSchemaType<typeof LegendSchema>>) || mongoose.model("Legend", LegendSchema);
