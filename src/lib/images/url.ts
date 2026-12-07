const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;
const TRANSFORM_SEGMENT = /^([a-z]{1,3}_[^/,]+)(,[a-z]{1,3}_[^/,]+)*$/;

export const isCloudinaryUrl = (url: string) => CLOUDINARY.test(url);

/**
 * Adds a Cloudinary transformation after any existing ones (and before the version segment).
 * Non-Cloudinary URLs are returned untouched.
 */
export function withTransform(url: string, transform: string): string {
  if (!isCloudinaryUrl(url)) return url;
  const [head, tail] = url.split("/upload/");
  const parts = tail.split("/");
  let insertAt = 0;
  while (insertAt < parts.length - 1 && TRANSFORM_SEGMENT.test(parts[insertAt])) insertAt++;
  parts.splice(insertAt, 0, transform);
  return `${head}/upload/${parts.join("/")}`;
}

/** Face-aware crop to a fixed aspect ratio, so portraits never stretch or cut off heads. */
export const portrait = (url: string, ratio = "4:5") => withTransform(url, `c_fill,g_face,ar_${ratio}`);

/** Tiny blurred version used as a loading backdrop. */
export const blurUrl = (url: string) =>
  isCloudinaryUrl(url) ? withTransform(withTransform(url, "w_24,q_10,f_auto"), "e_blur:400") : undefined;
