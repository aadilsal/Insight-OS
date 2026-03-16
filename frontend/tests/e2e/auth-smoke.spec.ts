import { test, expect } from "@playwright/test"

test("sign-in page renders and allows local session setup", async ({ page }) => {
  await page.goto("/signin")

  await expect(page.getByRole("heading", { name: "Sign In" })).toBeVisible()
  await page.getByPlaceholder("name@company.com").fill("playwright@example.com")
  await page.getByPlaceholder("Jane Analyst").fill("Playwright User")

  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        token: "pw-token",
        user: {
          user_id: "playwright@example.com",
          email: "playwright@example.com",
          name: "Playwright User",
        },
      }),
    })
  })

  await page.getByRole("button", { name: "Sign In" }).click()
  await page.waitForURL("/")
  await expect(page.getByText("InsightOS")).toBeVisible()
})
