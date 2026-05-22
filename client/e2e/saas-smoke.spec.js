import { expect, test } from "@playwright/test";

test("landing and auth surfaces remain reachable", async ({ page }) => {
  await page.route("**/api/metrics/public", (route) => route.fulfill({ json: { developers: 128, jobs: 42, companies: 12 } }));
  await page.goto("/");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.getByRole("link", { name: /sign in/i }).click();
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
});
