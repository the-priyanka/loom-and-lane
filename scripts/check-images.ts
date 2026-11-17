import { PHOTOS } from "../prisma/seed-photos";

async function main() {
  let bad = 0;
  for (const [key, urls] of Object.entries(PHOTOS)) {
    for (const url of urls) {
      const res = await fetch(url, { method: "HEAD" });
      if (!res.ok) { bad++; console.log("BAD", res.status, key, url); }
    }
  }
  console.log(bad === 0 ? "All photos OK" : `${bad} bad photo URL(s)`);
  process.exit(bad === 0 ? 0 : 1);
}
main();
