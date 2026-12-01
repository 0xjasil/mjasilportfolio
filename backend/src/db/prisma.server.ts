import { PrismaClient } from "@prisma/client";
import { readServerEnv } from "../config/env.server.js";

declare global {
  var __asaPrismaClient: PrismaClient | undefined;
  var __asaPrismaUrl: string | undefined;
}

export async function getPrismaClient(): Promise<PrismaClient | null> {
  const databaseUrl = await readServerEnv("DATABASE_URL");
  if (!databaseUrl) return null;

  if (globalThis.__asaPrismaClient && globalThis.__asaPrismaUrl === databaseUrl) {
    return globalThis.__asaPrismaClient;
  }

  if (globalThis.__asaPrismaClient) {
    await globalThis.__asaPrismaClient.$disconnect().catch(() => {});
  }

  const client = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });

  globalThis.__asaPrismaClient = client;
  globalThis.__asaPrismaUrl = databaseUrl;
  return client;
}
