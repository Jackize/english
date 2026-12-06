import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Giống Next.js: .env.local (dev local) ưu tiên hơn .env. Không có file nào
// (Docker build/CI) thì dùng biến môi trường sẵn có.
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Dùng direct/session connection cho migrate & introspection.
    // App runtime dùng DATABASE_URL (pooler) trong src/lib/prisma.ts.
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
