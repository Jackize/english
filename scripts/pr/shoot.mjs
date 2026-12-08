#!/usr/bin/env node
// Capture screenshots of the running dev server for PR before/after comparison.
//
//   node scripts/pr/shoot.mjs login                         # signs in as the seeded demo user, saves .pr-shots/auth.json
//   node scripts/pr/shoot.mjs before /vocabulary /review    # captures desktop + mobile per path
//   node scripts/pr/shoot.mjs after  /vocabulary /review
//
// Env: PR_SHOT_BASE (default http://localhost:3000), PR_SHOT_MOBILE=0 to skip mobile.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const OUT = ".pr-shots";
const AUTH = path.join(OUT, "auth.json");
const BASE = process.env.PR_SHOT_BASE ?? "http://localhost:3000";
const VIEWPORTS = [
  { tag: "desktop", width: 1280, height: 800 },
  ...(process.env.PR_SHOT_MOBILE === "0" ? [] : [{ tag: "mobile", width: 390, height: 844 }]),
];

const [phase, ...paths] = process.argv.slice(2);

function slug(p) {
  return p.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9]+/g, "-") || "home";
}

// Signs in with the seeded demo account (scripts/seed.ts) unless
// PR_SHOT_EMAIL / PR_SHOT_PASSWORD point at another local test account.
async function login() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[type="email"]', process.env.PR_SHOT_EMAIL ?? "demo@eng-growth.app");
  await page.fill('input[type="password"]', process.env.PR_SHOT_PASSWORD ?? "demo1234");
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30_000 });
  await ctx.storageState({ path: AUTH });
  await browser.close();
  console.log(`Saved ${AUTH}`);
}

async function shoot() {
  if (!["before", "after"].includes(phase) || paths.length === 0) {
    console.error("usage: shoot.mjs <before|after> <path> [path...]  |  shoot.mjs login");
    process.exit(1);
  }
  const dir = path.join(OUT, phase);
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch();
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      storageState: existsSync(AUTH) ? AUTH : undefined,
    });
    const page = await ctx.newPage();
    for (const p of paths) {
      await page.goto(new URL(p, BASE).toString(), { waitUntil: "networkidle" });
      if (new URL(page.url()).pathname.startsWith("/login") && !p.startsWith("/login")) {
        console.warn(`! ${p} redirected to /login — run "shoot.mjs login" first`);
      }
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      const file = path.join(dir, `${slug(p)}--${vp.tag}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(file);
    }
    await ctx.close();
  }
  await browser.close();
}

await (phase === "login" ? login() : shoot());
