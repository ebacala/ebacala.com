import { test, expect, type Page } from "@playwright/test";

const CODE_POST = "/blog/create-a-code-block-with-a-copy-button-using-astro-markdown-and-shiki/";

/** Fails the test if the page throws or logs a console error. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

const pages = [
  { path: "/", heading: "Hi I'm Evann Bacala" },
  { path: "/blog/", heading: "A place for my wandering thoughts..." },
  { path: "/credits/", heading: "Credits & Attributions" },
  { path: CODE_POST, heading: "How to create a copyable code block using Astro, Markdown and Shiki?" },
];

for (const { path, heading } of pages) {
  test(`${path} renders without errors`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("unknown route serves the 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist/");

  expect(response?.status()).toBe(404);
  // Full sentence, so whitespace dropped between the links is caught too.
  await expect(
    page.getByText("Oops! This page doesn't exist. Go back or return home."),
  ).toBeVisible();
});

test("blog index links to every post and links work", async ({ page }) => {
  await page.goto("/blog/");
  const hrefs = await page.locator('section a[href^="/blog/"]').evaluateAll((links) =>
    links.map((a) => a.getAttribute("href")!),
  );

  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    const response = await page.request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test("Tailwind styles are applied", async ({ page }) => {
  await page.goto("/");
  const avatar = page.getByRole("img", { name: "Evann Bacala" });

  await expect(avatar).toHaveCSS("border-radius", /\d+px/);
  await expect(avatar).toHaveCSS("width", "125px");
});

test("article styles reach slotted markdown content", async ({ page }) => {
  // Regression guard: scoped article styles were once silently dropped in prod builds.
  await page.goto(CODE_POST);
  const article = page.locator("article");

  await expect(article.locator("h2").first()).toHaveCSS("font-weight", "600");
  await expect(article.locator("code:not(pre code)").first()).toHaveCSS("border-radius", /^[1-9]/);
});

test("code blocks render title and working copy button", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(CODE_POST);

  const pre = page.locator("article pre").filter({ has: page.locator(".pre-title") }).first();
  await expect(pre.locator(".pre-title")).toHaveText(/\S/);

  const copy = pre.locator("button.copy-code");
  await copy.click();
  await expect(copy).toHaveText("Copied!");

  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.length).toBeGreaterThan(0);
});

test("robots.txt and sitemap are generated", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap: https://ebacala.com/sitemap-index.xml");

  const sitemap = await request.get("/sitemap-index.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("<sitemapindex");
});

test("diff line highlights span the full scrollable width of code blocks", async ({ page }) => {
  await page.goto("/blog/");
  const posts = await page
    .locator('section a[href^="/blog/"]')
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));

  for (const path of posts) {
    await page.goto(path);
    const shortLines = await page.evaluate(() =>
      [...document.querySelectorAll("article pre code")].flatMap((code) =>
        [...code.querySelectorAll<HTMLElement>(".line.diff")]
          .filter((line) => line.offsetWidth < code.scrollWidth)
          .map((line) => `${line.offsetWidth}px < ${code.scrollWidth}px: ${line.textContent?.trim()}`),
      ),
    );
    expect(shortLines, path).toEqual([]);
  }
});
