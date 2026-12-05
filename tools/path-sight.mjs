import assert from "node:assert/strict";

export async function verifyPathSight(browser, address, phone) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height }, reducedMotion: "reduce" });
  try {
    const url = new URL(address);
    url.searchParams.set("scenario", "drag-preview");
    await page.goto(url.href);
    const canvas = page.locator('[data-ready="true"] canvas');
    const delta = page.locator(".route-delta");
    await delta.getByText("+4", { exact: true }).waitFor();
    await delta.getByText("You +1", { exact: true }).waitFor();
    assert.equal(await delta.getAttribute("data-tone"), "key-wall");
    const meter = page.getByRole("group", { name: /^Race to the goal/ });
    const race = await meter.textContent();
    const visible = await canvas.screenshot();

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("checkbox", { name: "Path Sight" }).uncheck();
    await page.keyboard.press("Escape");
    await delta.waitFor({ state: "hidden" });
    assert.equal(await meter.textContent(), race);
    assert.notDeepEqual(await canvas.screenshot(), visible);

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("checkbox", { name: "Path Sight" }).check();
    await page.keyboard.press("Escape");
    await delta.getByText("+4", { exact: true }).waitFor();
    assert.deepEqual(await canvas.screenshot(), visible);
    console.log("Verified +4 / You +1 preview and Path Sight switch with race numbers retained.");
  } finally {
    await page.close();
  }
}
