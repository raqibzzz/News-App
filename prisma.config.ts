// This file is used by the Prisma CLI for migrations.
// • Local dev:  DATABASE_URL="file:./dev.db"  (SQLite via better-sqlite3)
// • Turso/prod: TURSO_DATABASE_URL + TURSO_AUTH_TOKEN  (LibSQL)
import "dotenv/config";
import { defineConfig } from "prisma/config";

const isTurso = !!process.env["TURSO_DATABASE_URL"];

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: isTurso
    ? {
        url: process.env["TURSO_DATABASE_URL"]!,
        authToken: process.env["TURSO_AUTH_TOKEN"],
      }
    : {
        url: process.env["DATABASE_URL"],
      },
});
