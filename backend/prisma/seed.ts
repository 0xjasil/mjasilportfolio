import { seedDatabaseWithPrisma } from "../src/store/cms-store.server.js";
import { getPrismaClient } from "../src/db/prisma.server.js";

async function main() {
  const summary = await seedDatabaseWithPrisma();
  console.log(
    `Seeded PostgreSQL via Prisma: ${summary.projects} projects, ${summary.loreCards} gallery cards.`
  );
  const prisma = await getPrismaClient();
  await prisma?.$disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
