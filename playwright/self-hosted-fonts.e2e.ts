import { expect, test } from "@playwright/test";

test("given: a visitor, should: self-host Inter without requesting Google Fonts", async ({
  page,
}) => {
  const googleFontRequests: string[] = [];
  const selfHostedInterFonts: string[] = [];

  page.on("request", (request) => {
    const { hostname } = new URL(request.url());
    if (
      hostname === "fonts.googleapis.com" ||
      hostname === "fonts.gstatic.com"
    ) {
      googleFontRequests.push(request.url());
    }
  });

  page.on("response", (response) => {
    const url = new URL(response.url());
    if (
      response.status() === 200 &&
      url.origin === "http://127.0.0.1:4173" &&
      /inter-.*\.woff2$/i.test(url.pathname)
    ) {
      selfHostedInterFonts.push(response.url());
    }
  });

  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  const googleFontLinks = await page
    .locator(
      'link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]',
    )
    .count();
  expect(googleFontLinks).toBe(0);
  expect(googleFontRequests).toEqual([]);
  expect(selfHostedInterFonts.length).toBeGreaterThan(0);

  const loadedFamilies = await page.evaluate(() =>
    Array.from(document.fonts)
      .filter((font) => font.status === "loaded")
      .map((font) => font.family.replaceAll('"', "")),
  );
  expect(loadedFamilies).toContain("Inter Variable");
});

test("given: a visitor reading a blog post, should: load fonts and KaTeX styles without Adobe Fonts or jsDelivr", async ({
  page,
}) => {
  const externalAssetRequests: string[] = [];

  page.on("request", (request) => {
    const { hostname } = new URL(request.url());
    if (hostname.endsWith("typekit.net") || hostname === "cdn.jsdelivr.net") {
      externalAssetRequests.push(request.url());
    }
  });

  await page.goto("/blog/what-is-memoization-in-javascript-typescript");
  await page.evaluate(() => document.fonts.ready);

  const externalLinks = await page
    .locator('link[href*="typekit.net"], link[href*="cdn.jsdelivr.net"]')
    .count();
  expect(externalLinks).toBe(0);
  expect(externalAssetRequests).toEqual([]);
});
