import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const UserSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, unique: true },
    email: { type: String, required: true, trim: true, unique: true },
    /** Legacy passport-local-mongoose credentials (pbkdf2). Replaced by `passwordHash` on next login. */
    hash: { type: String, select: false },
    salt: { type: String, select: false },
    /** scrypt hash written by v2 ("scrypt$N$r$p$salt$hash"). */
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    bio: { type: String, trim: true, default: "" },
    favorites: [{ type: Schema.Types.ObjectId, ref: "Legend" }],
    /** Set when the member connects GitHub; accounts made with GitHub may have no password. */
    githubId: { type: Number, unique: true, sparse: true },
    githubLogin: { type: String, trim: true },
    /** Bumped when the password changes, which signs out every other session. */
    sessionVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: mongoose.Types.ObjectId };

export const User: Model<InferSchemaType<typeof UserSchema>> =
  (mongoose.models.User as Model<InferSchemaType<typeof UserSchema>>) || mongoose.model("User", UserSchema);
