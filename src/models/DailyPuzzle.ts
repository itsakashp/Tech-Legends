import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/** The legend chosen for each day of the guessing game, fixed once picked. */
const DailyPuzzleSchema = new Schema(
  {
    day: { type: Number, required: true },
    legend: { type: Schema.Types.ObjectId, ref: "Legend", required: true },
  },
  { timestamps: true },
);

DailyPuzzleSchema.index({ day: 1 }, { unique: true });

export const DailyPuzzle: Model<InferSchemaType<typeof DailyPuzzleSchema>> =
  (mongoose.models.DailyPuzzle as Model<InferSchemaType<typeof DailyPuzzleSchema>>) ||
  mongoose.model("DailyPuzzle", DailyPuzzleSchema);
