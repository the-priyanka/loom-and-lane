"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { auth, signIn, signOut } from "@/server/auth";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/admin-guard";
import { nextStatus } from "@/server/admin-status";
import { checkImageFile, uploadToStorage } from "@/server/image-upload";

const admin = () => requireAdmin(auth);

export async function adminLogin(_prev: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirectTo: "/admin" });
    return null;
  } catch (e) {
    if (e instanceof AuthError) return "Wrong email or password.";
    throw e; // the redirect after a successful sign-in is thrown as a special error; let it through
  }
}

export async function adminLogout() {
  await signOut({ redirectTo: "/admin/login" });
}

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  description: z.string().trim().min(10).max(2000),
  price: z.coerce.number().positive().max(100000),
  categoryId: z.string().min(1),
});

export async function saveProduct(_prev: string | null, form: FormData): Promise<string | null> {
  await admin();
  const parsed = productSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  const { id, price, ...rest } = parsed.data;
  const data = { ...rest, priceCents: Math.round(price * 100) };
  let savedId: string;
  try {
    // A new product starts hidden, so a half-made one (no photos or sizes yet) never shows in the shop.
    // The owner turns it on with "Show in shop" on the edit page. Editing never changes visibility.
    const p = id ? await db.product.update({ where: { id }, data }) : await db.product.create({ data: { ...data, isActive: false } });
    savedId = p.id;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return "That slug is already used by another product.";
    throw e;
  }
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${savedId}`);
  // redirect() throws a control-flow error, so it stays outside the try/catch (Next.js docs).
  if (!id) redirect(`/admin/products/${savedId}`);
  return null;
}

export async function setProductActive(productId: string, isActive: boolean) {
  await admin();
  await db.product.update({ where: { id: productId }, data: { isActive } });
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
}

export async function setVariantStock(variantId: string, stock: number) {
  await admin();
  if (!Number.isInteger(stock) || stock < 0 || stock > 9999) throw new Error("Stock must be 0 to 9999");
  const v = await db.variant.update({ where: { id: variantId }, data: { stock } });
  revalidatePath(`/admin/products/${v.productId}`);
}

export async function addVariant(productId: string, size: string, color: string, stock: number): Promise<string | null> {
  await admin();
  const s = size.trim(), c = color.trim();
  if (!s || !c || !Number.isInteger(stock) || stock < 0 || stock > 9999) return "Size, color and stock (0 to 9999) are required.";
  if (s.length > 30 || c.length > 30) return "Size and color must be 30 characters or fewer.";
  const product = await db.product.findUniqueOrThrow({ where: { id: productId }, select: { slug: true } });
  try {
    await db.variant.create({ data: { productId, size: s, color: c, stock, sku: `${product.slug}-${c}-${s}`.toLowerCase().replace(/\s+/g, "-") } });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return "This size and color already exist.";
    throw e;
  }
  revalidatePath(`/admin/products/${productId}`);
  return null;
}

export async function uploadProductImage(productId: string, _prev: string | null, form: FormData): Promise<string | null> {
  await admin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return "Choose an image.";
  const problem = checkImageFile(file);
  if (problem) return problem;
  let url: string;
  try {
    url = await uploadToStorage(file, productId);
  } catch (e) {
    // Storage errors become a readable message in the form instead of a crash.
    const msg = e instanceof Error ? e.message : "";
    return msg === "Supabase Storage is not configured" ? "Supabase Storage is not configured, so photos cannot be uploaded yet." : "Upload failed. Please try again.";
  }
  try {
    const last = await db.productImage.aggregate({ where: { productId }, _max: { position: true } });
    const position = (last._max.position ?? -1) + 1;
    const product = await db.product.findUniqueOrThrow({ where: { id: productId }, select: { name: true } });
    await db.productImage.create({ data: { productId, url, alt: product.name, position } });
  } catch (e) {
    console.error("Saving the uploaded photo failed", e);
    return "The photo was uploaded but could not be saved. Please try again.";
  }
  revalidatePath(`/admin/products/${productId}`);
  return null;
}

export async function deleteProductImage(imageId: string) {
  await admin();
  const img = await db.productImage.delete({ where: { id: imageId } });
  const rest = await db.productImage.findMany({ where: { productId: img.productId }, orderBy: { position: "asc" }, select: { id: true } });
  await db.$transaction(rest.map((x, position) => db.productImage.update({ where: { id: x.id }, data: { position } })));
  revalidatePath(`/admin/products/${img.productId}`);
}

export async function moveProductImage(imageId: string, direction: "up" | "down") {
  await admin();
  const img = await db.productImage.findUniqueOrThrow({ where: { id: imageId } });
  const all = await db.productImage.findMany({ where: { productId: img.productId }, orderBy: { position: "asc" } });
  const i = all.findIndex((x) => x.id === imageId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((x, position) => db.productImage.update({ where: { id: x.id }, data: { position } })));
  revalidatePath(`/admin/products/${img.productId}`);
}

export async function advanceOrderStatus(orderId: string) {
  await admin();
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, select: { status: true } });
  const next = nextStatus(order.status);
  if (!next) throw new Error("This order cannot move forward");
  // Conditional write: if another click already moved it, nothing changes here.
  const res = await db.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: next } });
  if (res.count !== 1) throw new Error("This order was already updated");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}
