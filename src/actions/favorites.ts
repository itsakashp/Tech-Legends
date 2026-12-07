"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { dbConnect, isObjectId } from "@/lib/db";
import type { ActionResult } from "@/lib/types";
import { Legend } from "@/models/Legend";
import { User } from "@/models/User";

export async function toggleFavorite(legendId: string): Promise<ActionResult<{ favorite: boolean; count: number }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to save favourites." };
  if (!isObjectId(legendId)) return { ok: false, error: "Legend not found." };
  await dbConnect();
  if (!(await Legend.exists({ _id: legendId }))) return { ok: false, error: "Legend not found." };

  // Atomic add-or-remove; the counter moves only when the user's list actually changed.
  const added = await User.updateOne({ _id: user.id, favorites: { $ne: legendId } }, { $addToSet: { favorites: legendId } });
  let favorite = true;
  if (added.modifiedCount === 1) {
    await Legend.updateOne({ _id: legendId }, { $inc: { favoriteCount: 1 } });
  } else {
    const removed = await User.updateOne({ _id: user.id }, { $pull: { favorites: legendId } });
    if (removed.modifiedCount === 1) {
      await Legend.updateOne({ _id: legendId, favoriteCount: { $gt: 0 } }, { $inc: { favoriteCount: -1 } });
    }
    favorite = false;
  }
  const legend = await Legend.findById(legendId).select("favoriteCount").lean();
  revalidatePath("/", "layout");
  return { ok: true, data: { favorite, count: legend?.favoriteCount ?? 0 } };
}
