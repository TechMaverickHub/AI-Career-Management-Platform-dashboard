/**
 * Smoke flow: sign in, see the overview, open the main sections, sign out.
 * Set E2E_USERNAME and E2E_PASSWORD for the local backend account.
 */
import { expect, test } from "@playwright/test";

const username = process.env.E2E_USERNAME;
const password = process.env.E2E_PASSWORD;

test.skip(!username || !password, "Set E2E_USERNAME and E2E_PASSWORD to run end-to-end tests");

test("sign in, navigate, sign out", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page).toHaveURL(/\/login\?next=/);

  await page.getByLabel("Username").fill(username ?? "");
  await page.getByLabel("Password").fill(password ?? "");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByRole("heading", { name: "Jobs" })).toBeVisible();

  for (const [path, heading] of [
    ["/", "Overview"],
    ["/applications", "Applications"],
    ["/profile-optimizer", "Naukri profile optimizer"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
  }

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login/);
});
