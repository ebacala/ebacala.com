import { test, expect, type Locator } from "@playwright/test";

const CODE_POST = "/blog/create-a-code-block-with-a-copy-button-using-astro-markdown-and-shiki/";
const IMAGE_POST = "/blog/how-i-fixed-apple-photos-dates/";

/** Images are lazy-loaded, so scroll each one into view and wait for it to decode. */
async function expectImageLoaded(img: Locator, label: string) {
  await img.scrollIntoViewIfNeeded();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth), {
      message: `image failed to load: ${label}`,
    })
    .toBeGreaterThan(0);
}

test("every image on every page loads", async ({ page }) => {
  await page.goto("/blog/");
  const posts = await page
    .locator('section a[href^="/blog/"]')
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));

  for (const path of ["/", ...posts]) {
    await page.goto(path);
    const images = await page.locator("img").all();
    for (const [i, img] of images.entries()) {
      await expectImageLoaded(img, `${path} img #${i} (${await img.getAttribute("src")})`);
    }
  }
});

test.describe("visual", () => {
  test("home page hero", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("section").first();
    await expectImageLoaded(hero.getByRole("img", { name: "Evann Bacala" }), "profile picture");

    await expect(hero).toHaveScreenshot("home-hero.png");
  });

  test("code block with title, copy button and diff lines", async ({ page }) => {
    await page.goto(CODE_POST);
    const codeBlock = page
      .locator("article pre")
      .filter({ has: page.locator(".pre-title") })
      .filter({ has: page.locator(".diff") })
      .first();

    await expect(codeBlock).toHaveScreenshot("code-block.png");
  });

  test("article image", async ({ page }) => {
    await page.goto(IMAGE_POST);
    const img = page.locator("article img").first();
    await expectImageLoaded(img, "article image");

    await expect(img).toHaveScreenshot("article-image.png");
  });
});
