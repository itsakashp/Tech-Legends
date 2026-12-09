"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { connectionSchema, toEdge } from "@/lib/connections";
import { dbConnect, isObjectId } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";
import { Connection } from "@/models/Connection";
import { Legend } from "@/models/Legend";

/** Records how the legend `legendId` relates to another legend, given by slug. */
export async function addConnection(legendId: string, relation: string, other: string, note = ""): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to add connections." };
  const parsed = connectionSchema.safeParse({ relation, other, note });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  if (!isObjectId(legendId)) return { ok: false, error: "Legend not found." };
  if (!(await rateLimit(`connection:${user.id}`, 20, 60 * 60))) {
    return { ok: false, error: "You've added a lot of connections. Please try again later." };
  }

  await dbConnect();
  const [self, target] = await Promise.all([
    Legend.findById(legendId).select("_id slug").lean<{ _id: unknown; slug?: string }>(),
    Legend.findOne({ slug: parsed.data.other.toLowerCase() }).select("_id name").lean<{ _id: unknown; name: string }>(),
  ]);
  if (!self || !target) return { ok: false, error: "Legend not found." };
  if (String(self._id) === String(target._id)) return { ok: false, error: "Pick a different legend." };

  const edge = toEdge(parsed.data.relation, String(self._id), String(target._id));
  if (await Connection.exists({ from: { $in: [edge.from, edge.to] }, to: { $in: [edge.from, edge.to] }, kind: edge.kind })) {
    return { ok: false, error: `That connection with ${target.name} is already here.` };
  }
  try {
    await Connection.create({ ...edge, note: parsed.data.note, author: user.id });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { ok: false, error: "That connection is already here." };
    throw err;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: `Connected to ${target.name}.` };
}

/** Whoever added a connection, or an admin, can remove it. */
export async function removeConnection(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!isObjectId(id)) return { ok: false, error: "Connection not found." };
  await dbConnect();
  const connection = await Connection.findById(id).select("author").lean<{ author?: unknown }>();
  if (!connection) return { ok: false, error: "Connection not found." };
  if (user.role !== "admin" && String(connection.author) !== user.id) {
    return { ok: false, error: "Only the person who added it, or an admin, can remove it." };
  }
  await Connection.deleteOne({ _id: id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Connection removed." };
}
