// S3 — backup the 2 money pillars BEFORE rewrite (full rows, JSON)
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const db = new PrismaClient();
const SLUGS = ["ofogh-plus-rental-os", "best-rental-equipment-software-iran-1405"];

async function main() {
  const outDir = "/home/z/my-project/scripts/backup";
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const payload = { backedUpAt: new Date().toISOString(), posts: [] };
  for (const slug of SLUGS) {
    const post = await db.blogPost.findUnique({ where: { slug } });
    if (!post) throw new Error(`Post not found: ${slug}`);
    payload.posts.push(post);
    // also copy full content to /tmp as required
    fs.writeFileSync(`/tmp/${slug}.before.html`, post.content, "utf8");
  }
  const file = path.join(outDir, `s3-pillars-backup-${stamp}.json`);
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), "utf8");
  console.log(`BACKUP OK → ${file} (${payload.posts.length} posts)`);
  for (const p of payload.posts) {
    console.log(`- ${p.slug} | status=${p.status} | title=${p.title.slice(0, 60)}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
