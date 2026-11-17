// Seeds categories, 16 products with size/color variants, and the admin user.
// Run: npm run db:seed. Refuses a non-local DATABASE_URL unless ALLOW_REMOTE_SEED=1.
import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { PHOTOS } from "./seed-photos";
import { demoStockBySku } from "../src/lib/demo-stock";

config({ path: ".env.local" });

const url = process.env.DATABASE_URL ?? "";
const isLocal = /@?(localhost|127\.0\.0\.1)[:/]/.test(url);
if (!isLocal && process.env.ALLOW_REMOTE_SEED !== "1") {
  throw new Error("Refusing to seed a non-local database. Set ALLOW_REMOTE_SEED=1 to seed production.");
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

type Seed = {
  slug: string; name: string; category: "men" | "women" | "accessories";
  price: number; description: string; sizes: string[]; colors: string[];
};

const PRODUCTS: Seed[] = [
  { slug: "oxford-shirt", name: "Oxford Shirt", category: "men", price: 3900, description: "Soft cotton oxford with a button-down collar. Regular fit.", sizes: ["S", "M", "L", "XL"], colors: ["Blue", "White"] },
  { slug: "linen-shirt", name: "Linen Shirt", category: "men", price: 4500, description: "Breathable linen for hot days. Relaxed fit.", sizes: ["S", "M", "L", "XL"], colors: ["Beige", "Olive"] },
  { slug: "crew-tee", name: "Everyday Crew Tee", category: "men", price: 1900, description: "Heavyweight cotton tee that keeps its shape.", sizes: ["S", "M", "L", "XL"], colors: ["White", "Black", "Grey"] },
  { slug: "denim-jacket", name: "Denim Jacket", category: "men", price: 7900, description: "Classic trucker jacket in mid-wash denim.", sizes: ["M", "L", "XL"], colors: ["Blue"] },
  { slug: "chino-trousers", name: "Slim Chinos", category: "men", price: 4900, description: "Stretch cotton chinos with a slim leg.", sizes: ["30", "32", "34", "36"], colors: ["Khaki", "Navy"] },
  { slug: "hoodie", name: "Fleece Hoodie", category: "men", price: 5500, description: "Brushed fleece hoodie with a kangaroo pocket.", sizes: ["S", "M", "L", "XL"], colors: ["Grey", "Black"] },
  { slug: "wrap-dress", name: "Wrap Dress", category: "women", price: 6500, description: "Flowing midi wrap dress with a tie waist.", sizes: ["XS", "S", "M", "L"], colors: ["Red", "Black"] },
  { slug: "summer-dress", name: "Summer Dress", category: "women", price: 5200, description: "Light cotton dress with a V-neck.", sizes: ["XS", "S", "M", "L"], colors: ["Yellow", "White"] },
  { slug: "knit-sweater", name: "Knit Sweater", category: "women", price: 5900, description: "Chunky knit sweater, warm without the weight.", sizes: ["S", "M", "L"], colors: ["Brown", "Cream"] },
  { slug: "high-waist-jeans", name: "High-Waist Jeans", category: "women", price: 6200, description: "Straight-leg jeans with a high rise.", sizes: ["26", "28", "30", "32"], colors: ["Blue", "Black"] },
  { slug: "satin-blouse", name: "Satin Blouse", category: "women", price: 4800, description: "Satin blouse with a relaxed drape.", sizes: ["XS", "S", "M", "L"], colors: ["Purple", "Ivory"] },
  { slug: "trench-coat", name: "Trench Coat", category: "women", price: 11900, description: "Belted trench in water-resistant cotton.", sizes: ["S", "M", "L"], colors: ["Beige"] },
  { slug: "everyday-tote", name: "Everyday Tote", category: "accessories", price: 2500, description: "Roomy everyday tote with two handles.", sizes: ["One size"], colors: ["Natural", "Black"] },
  { slug: "trucker-cap", name: "Trucker Cap", category: "accessories", price: 1800, description: "Foam-front trucker cap with a breathable mesh back and snap closure.", sizes: ["One size"], colors: ["White", "Navy"] },
  { slug: "wool-scarf", name: "Striped Scarf", category: "accessories", price: 3200, description: "Soft striped scarf with fringed ends, long enough to wrap twice.", sizes: ["One size"], colors: ["Black", "Pink"] },
  { slug: "leather-belt", name: "Leather Belt", category: "accessories", price: 2900, description: "Full-grain leather belt with a brass buckle.", sizes: ["S", "M", "L"], colors: ["Brown", "Black"] },
];

const skuFor = (slug: string, color: string, size: string) => `${slug}-${color}-${size}`.toLowerCase().replace(/\s+/g, "-");

// Same stock plan the daily reset route uses (src/lib/demo-stock.ts), so a reset matches a fresh seed.
const STOCK = demoStockBySku(PRODUCTS.flatMap((p) => p.sizes.flatMap((size) => p.colors.map((color) => skuFor(p.slug, color, size)))));

async function main() {
  const categories = {
    men: await db.category.upsert({ where: { slug: "men" }, update: {}, create: { name: "Men", slug: "men" } }),
    women: await db.category.upsert({ where: { slug: "women" }, update: {}, create: { name: "Women", slug: "women" } }),
    accessories: await db.category.upsert({ where: { slug: "accessories" }, update: {}, create: { name: "Accessories", slug: "accessories" } }),
  };

  for (const p of PRODUCTS) {
    if (await db.product.findUnique({ where: { slug: p.slug } })) continue;
    const photos = PHOTOS[p.slug] ?? [];
    await db.product.create({
      data: {
        slug: p.slug, name: p.name, description: p.description, priceCents: p.price,
        categoryId: categories[p.category].id,
        images: { create: photos.map((url, position) => ({ url, alt: p.name, position })) },
        variants: {
          create: p.sizes.flatMap((size) =>
            p.colors.map((color) => ({ size, color, stock: STOCK.get(skuFor(p.slug, color, size)) ?? 0, sku: skuFor(p.slug, color, size) })),
          ),
        },
      },
    });
  }

  const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 10) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ chars) in .env.local");
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash: await bcrypt.hash(password, 10), role: "ADMIN" },
  });
  console.log("Seed done:", PRODUCTS.length, "products, admin", email);
}

main().finally(() => db.$disconnect());
