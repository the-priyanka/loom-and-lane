// Shared by the admin upload form (checks before sending) and the server action (checks again).
const TYPES = ["image/jpeg", "image/png", "image/webp"];
// Vercel refuses request bodies over 4.5 MB, so keep photos at 4 MB to leave room for the form data.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function checkImageFile(file: { type: string; size: number }): string | null {
  if (!TYPES.includes(file.type)) return "Please upload a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 4 MB or smaller.";
  return null;
}
