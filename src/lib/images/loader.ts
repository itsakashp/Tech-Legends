"use client";

import { isCloudinaryUrl, withTransform } from "./url";

type LoaderArgs = { src: string; width: number; quality?: number };

/** next/image loader: Cloudinary does the resizing and format negotiation; local media gets a width hint. */
export default function imageLoader({ src, width }: LoaderArgs): string {
  if (isCloudinaryUrl(src)) return withTransform(src, `f_auto,q_auto,w_${width}`);
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
