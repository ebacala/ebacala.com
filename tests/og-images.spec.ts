import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// `pnpm build` skips posts that already have an og_image.png (all of them), so
// puppeteer never runs there. These tests run the real script in a temporary
// project folder to exercise it end to end.

const SCRIPT = path.resolve("scripts/generate-all-og-images.js");
const PROFILE_PICTURE = path.resolve("src/assets/img/profile-picture.png");

test.describe.configure({ timeout: 60_000 });

function createTempProject({ withProfilePicture }: { withProfilePicture: boolean }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "og-images-"));
  const postDir = path.join(root, "blog", "test-post");
  fs.mkdirSync(postDir, { recursive: true });
  fs.writeFileSync(
    path.join(postDir, "test-post.md"),
    "---\ntitle: Smoke test post\nauthor: Evann\n---\n\nBody.\n",
  );

  if (withProfilePicture) {
    const imgDir = path.join(root, "src", "assets", "img");
    fs.mkdirSync(imgDir, { recursive: true });
    fs.copyFileSync(PROFILE_PICTURE, path.join(imgDir, "profile-picture.png"));
  }

  return { root, ogImagePath: path.join(postDir, "og_image.png") };
}

function runScript(cwd: string) {
  return spawnSync(process.execPath, [SCRIPT], { cwd, encoding: "utf-8" });
}

/** Reads width and height from a PNG's IHDR chunk. */
function pngSize(file: string) {
  const buffer = fs.readFileSync(file);
  expect(buffer.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

test("generates a 1200x630 OG image with puppeteer", async () => {
  const { root, ogImagePath } = createTempProject({ withProfilePicture: true });
  try {
    const result = runScript(root);

    expect(result.status, result.stderr).toBe(0);
    expect(fs.existsSync(ogImagePath)).toBe(true);
    expect(pngSize(ogImagePath)).toEqual({ width: 1200, height: 630 });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("exits with an error when generation fails", async () => {
  const { root, ogImagePath } = createTempProject({ withProfilePicture: false });
  try {
    const result = runScript(root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Picture file does not exist");
    expect(fs.existsSync(ogImagePath)).toBe(false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
