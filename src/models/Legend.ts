import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ImageSchema = new Schema({
  url: { type: String, required: true },
  // Cloudinary public_id (e.g. "Tech-Legends/abc123"), "local/<file>" for disk uploads, "seed/<x>" for seed data.
  filename: { type: String, required: true },
  /** Attribution for third-party photos, e.g. "Elliott & Fry · Public domain". */
  credit: { type: String },
  creditUrl: { type: String },
});

const LegendSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true },
    /** Old slugs that should permanently redirect to `slug`. */
    previousSlugs: { type: [String], default: undefined },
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
    /** Further sources as "Title | https://…" lines (see lib/sources.ts). */
    sources: { type: [String], default: undefined },
    /** Wikidata item the facts were filled from, e.g. "Q7251". */
    wikidataId: { type: String, trim: true },
    /** Where they were born, from Wikidata (see scripts/birthplaces.ts), for the birthplace map. */
    birthCoords: { type: new Schema({ lat: Number, lng: Number }, { _id: false }), default: undefined },
    /** Notable honours, best known first. */
    awards: { type: [String], default: undefined },
    images: { type: [ImageSchema], default: [] },
    author: { type: Schema.Types.ObjectId, ref: "User" },
    comments: [{ type: Schema.Types.ObjectId, ref: "Comment" }],
    featured: { type: Boolean, default: false },
    favoriteCount: { type: Number, default: 0 },
    /** Version of scripts/curate.ts applied to this legend (guards against overwriting later edits). */
    curation: { type: Number },
  },
  { timestamps: true },
);

LegendSchema.index({ slug: 1 }, { unique: true, sparse: true });
LegendSchema.index({ born: 1 });
LegendSchema.index({ fields: 1 });
LegendSchema.index({ previousSlugs: 1 }, { sparse: true });
LegendSchema.index({ wikidataId: 1 }, { sparse: true });

export type LegendDoc = InferSchemaType<typeof LegendSchema> & { _id: mongoose.Types.ObjectId };

export const Legend: Model<InferSchemaType<typeof LegendSchema>> =
  (mongoose.models.Legend as Model<InferSchemaType<typeof LegendSchema>>) || mongoose.model("Legend", LegendSchema);
