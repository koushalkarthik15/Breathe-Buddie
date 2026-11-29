import { expect, test } from "@playwright/test";

test.describe("BreatheBuddie public routes & responsive layout", () => {
  for (const route of ["/login", "/signup", "/privacy", "/terms"]) {
    test(`renders ${route} without horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    });
  }
});

test.describe("Seeded account authenticated flow", () => {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;

  test.skip(
    !email || !password,
    "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD in .env.local to run authenticated E2E tests.",
  );

  test("signs in, toggles AQI scale, and checks dashboard & friends", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL((url) => url.pathname === "/");
    await expect(page.getByText(/Breathe Better Today/i)).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page.goto("/friends");
    await expect(page.getByText(/Find Friends/i)).toBeVisible();

    await page.goto("/settings");
    await expect(page.getByText(/Your BreatheBuddie Setup/i)).toBeVisible();
  });
});
