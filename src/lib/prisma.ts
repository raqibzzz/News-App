/**
 * Prisma client singleton — supports two adapters:
 *
 *  • Local development  → @prisma/adapter-better-sqlite3 (file-based SQLite)
 *    Set DATABASE_URL="file:./dev.db" in .env (already the default)
 *
 *  • Vercel / production → @prisma/adapter-libsql (Turso cloud SQLite)
 *    Set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN in Vercel project settings
 *
 * The correct adapter is selected at module load time based on env vars.
 */
import { PrismaClient } from "@prisma/client";
import path from "path";

function createPrismaClient(): PrismaClient {
  const tursoUrl = process.env.TURSO_DATABASE_URL;

  if (tursoUrl) {
    // ── Turso / Vercel production path ────────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createClient } = require("@libsql/client") as typeof import("@libsql/client");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaLibSQL } = require("@prisma/adapter-libsql") as typeof import("@prisma/adapter-libsql");
    const client = createClient({
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    return new PrismaClient({ adapter: new PrismaLibSQL(client), log: ["error"] });
  }

  // ── Local SQLite path (default) ───────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3") as typeof import("@prisma/adapter-better-sqlite3");
  const rawUrl = process.env.DATABASE_URL ?? "file:./dev.db";
  const filePath = rawUrl.replace(/^file:/, "");
  const dbPath = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);
  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: `file:${dbPath}` }),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
