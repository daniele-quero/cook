import { expect, test } from "@playwright/test";

const introText = "Hai in mente un piatto, un ingrediente o una tecnica";

test("desktop navigation exposes a primary nav link to 'Proponi una ricetta' right after 'Cerca'", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const railNavItems = page.locator(".desktop-rail .rail-nav > *");
  await expect(railNavItems).toHaveCount(6);
  await expect(railNavItems.nth(4)).toContainText("Cerca");
  await expect(railNavItems.nth(5)).toContainText("Proponi una ricetta");

  const railLink = page.locator(".desktop-rail .rail-nav a[href='/suggerisci-ricetta']");
  await expect(railLink).toBeVisible();
  // Non deve più comparire nella sezione "Metodologia" come link secondario.
  await expect(page.locator(".desktop-rail .rail-link", { hasText: "Proponi una ricetta" })).toHaveCount(0);

  await railLink.click();
  await expect(page).toHaveURL(/\/suggerisci-ricetta$/);
  await expect(page.getByRole("heading", { level: 1, name: "Proponi una ricetta" })).toBeVisible();
  await expect(page.locator("article.legal-content")).toContainText(introText);
});

test("mobile drawer menu exposes the same primary nav link right after 'Cerca'", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await page.getByRole("button", { name: "Apri menu" }).click();

  const drawerNavItems = page.locator(".mobile-drawer .drawer-nav > *");
  await expect(drawerNavItems.nth(5)).toContainText("Proponi una ricetta");
  await expect(drawerNavItems.nth(4)).toContainText("Cerca");

  const drawerLink = page.locator(".mobile-drawer .drawer-nav a[href='/suggerisci-ricetta']");
  await expect(drawerLink).toBeVisible();
  // Non deve più comparire nella sezione "Metodologia" del drawer.
  await expect(page.locator(".mobile-drawer .drawer-section a", { hasText: "Proponi una ricetta" })).toHaveCount(0);

  await drawerLink.click();
  await expect(page).toHaveURL(/\/suggerisci-ricetta$/);
});

test("submit stays disabled until both the idea text and the explicit consent are provided", async ({ page }) => {
  await page.goto("/suggerisci-ricetta");

  const textarea = page.locator("#recipe-suggestion-input");
  const consentCheckbox = page.locator(".recipe-suggestion-consent-check input[type='checkbox']");
  const submitButton = page.getByRole("button", { name: "Invia la proposta" });

  // Empty input, no consent: disabled (client-side guard, no 400 round-trip needed).
  await expect(submitButton).toBeDisabled();

  // Text present but consent not given: still disabled.
  await textarea.fill("Una torta salata con zucchine e feta");
  await expect(submitButton).toBeDisabled();

  // Consent given but text cleared: still disabled.
  await consentCheckbox.check();
  await textarea.fill("   ");
  await expect(submitButton).toBeDisabled();

  // Both provided: enabled.
  await textarea.fill("Una torta salata con zucchine e feta");
  await expect(submitButton).toBeEnabled();
});

test("accepted submission shows a success message and clears the textarea", async ({ page }) => {
  await page.route("**/api/recipe-suggestion", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "accepted" }),
    });
  });

  await page.goto("/suggerisci-ricetta");
  await page.locator("#recipe-suggestion-input").fill("Una torta salata con zucchine e feta");
  await page.locator(".recipe-suggestion-consent-check input[type='checkbox']").check();
  await page.getByRole("button", { name: "Invia la proposta" }).click();

  const status = page.locator(".recipe-suggestion-status-accepted");
  await expect(status).toBeVisible();
  await expect(status).toContainText("accettata");
  await expect(page.locator("#recipe-suggestion-input")).toHaveValue("");
});

test("rejected submission shows the canonical reason returned by the backend", async ({ page }) => {
  const reason =
    "Il testo non sembra descrivere un'idea di ricetta di cucina. Riprova descrivendo solo un piatto, un ingrediente o una tecnica che vorresti vedere.";

  await page.route("**/api/recipe-suggestion", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "rejected", reason }),
    });
  });

  await page.goto("/suggerisci-ricetta");
  await page.locator("#recipe-suggestion-input").fill("Come si ripara una lavatrice?");
  await page.locator(".recipe-suggestion-consent-check input[type='checkbox']").check();
  await page.getByRole("button", { name: "Invia la proposta" }).click();

  const status = page.locator(".recipe-suggestion-status-rejected");
  await expect(status).toBeVisible();
  await expect(status).toContainText(reason);
});

test("a failed save shows an error and keeps the proposed text", async ({ page }) => {
  await page.route("**/api/recipe-suggestion", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Il salvataggio delle proposte non è configurato sul server." }),
    });
  });

  const message = "Una torta salata con zucchine e feta";
  await page.goto("/suggerisci-ricetta");
  await page.locator("#recipe-suggestion-input").fill(message);
  await page.locator(".recipe-suggestion-consent-check input[type='checkbox']").check();
  await page.getByRole("button", { name: "Invia la proposta" }).click();

  await expect(page.getByRole("alert").filter({
    hasText: "Il salvataggio delle proposte non è configurato sul server.",
  })).toBeVisible();
  await expect(page.locator(".recipe-suggestion-status-accepted")).toHaveCount(0);
  await expect(page.locator("#recipe-suggestion-input")).toHaveValue(message);
});

test("real submission against an unconfigured gateway surfaces the server's 503 error message", async ({ page }) => {
  // Nessun mock: colpisce davvero /api/recipe-suggestion. In questo ambiente di test
  // AI_GATEWAY_URL/AI_GATEWAY_TOKEN non sono configurate, quindi la route risponde 503
  // con il messaggio canonico definito in webapp/src/app/api/recipe-suggestion/route.ts.
  await page.goto("/suggerisci-ricetta");
  await page.locator("#recipe-suggestion-input").fill("Una torta salata con zucchine e feta");
  await page.locator(".recipe-suggestion-consent-check input[type='checkbox']").check();
  await page.getByRole("button", { name: "Invia la proposta" }).click();

  const status = page.locator(".recipe-suggestion-status-error");
  await expect(status).toBeVisible();
  await expect(status).toContainText("Il modulo di proposta ricette non e' configurato sul server.");
});

test("the consent disclaimer links to the dedicated privacy section before submission is possible", async ({ page }) => {
  await page.goto("/suggerisci-ricetta");

  const consentBox = page.locator(".recipe-suggestion-consent");
  await expect(consentBox).toContainText("integralmente");
  await expect(consentBox).toContainText("Non inserire dati personali");

  const privacyLink = consentBox.getByRole("link", { name: "informativa privacy" });
  await expect(privacyLink).toHaveAttribute("href", "/privacy#suggerimenti-per-nuove-ricette");

  await privacyLink.click();
  await expect(page).toHaveURL(/\/privacy#suggerimenti-per-nuove-ricette$/);
  await expect(page.getByRole("heading", { level: 2, name: "Suggerimenti per nuove ricette" })).toBeVisible();
});
