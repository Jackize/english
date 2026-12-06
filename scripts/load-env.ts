import { config } from "dotenv";

// Giống Next.js: .env.local (dev local) ưu tiên hơn .env.
// Import file này đầu tiên để biến môi trường có trước khi module khác đọc.
config({ path: [".env.local", ".env"], quiet: true });
