import { chromium } from "playwright";
import assert from "node:assert/strict";
import { charge, flight, shotTime, height, perfect } from "./src/physics.js";
import { paneCenter, hitIndex } from "./src/world.js";
for (let i = 0; i < 40; i++) {
  const [x, y] = paneCenter(i);
  assert.equal(hitIndex(x, y), i);
  assert.equal(hitIndex(x + 2.35, y), -1);
  assert.equal(hitIndex(x, y + 1.94), -1);
  assert.ok(Math.abs(height(y, flight, shotTime(perfect)) - y) < 1e-8);
  assert.ok(height(y, shotTime(0.4), shotTime(0.4)) < y - 3);
}
assert.equal(charge(1), 1);
assert.ok(charge(0.5) < perfect);
const browser = await chromium.launch({ channel: "chrome" });
const url = new URL("index.html", import.meta.url).href;
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 688 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err));
  // Drive the animation loop at a fixed timestep, leaving DOM and WebGL real.
  await page.addInitScript(() => {
    let cb,
      t = 0;
    window.requestAnimationFrame = (f) => (cb = f);
    window.advance = (n) => {
      for (let i = 0; i < n; i++) cb((t += 50));
    };
  });
  const advance = (n) => page.evaluate((n) => window.advance(n), n);
  await page.goto(url);
  await page.waitForFunction(
    () => document.querySelector("#tip").textContent.length > 0,
    undefined,
    { polling: 100, timeout: 6000 },
  );
  await advance(2);
  const click = (selector) =>
    page.locator(selector).evaluate((el) => el.click());
  await click("#info");
  assert.equal(await page.locator("dialog").isVisible(), true);
  await click("#action");
  await click("#audio");
  const score = () => page.locator("#score").textContent();
  async function shoot(x, y, n = 19) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await advance(n);
    await page.mouse.up();
    await advance(84);
  }
  await shoot(465, 250);
  assert.equal(await score(), "00300");
  await shoot(522, 299);
  assert.equal(await score(), "00425");
  await shoot(522, 299);
  assert.equal(await score(), "00425");
  await shoot(580, 300, 1);
  assert.equal(await score(), "00425");
  for (let i = 0; i < 6; i++) await shoot(350 + i * 57, 202);
  assert.equal(await score(), "01400");
  assert.equal(await page.locator("dialog").isVisible(), true);
  assert.equal(await page.locator("#balls").textContent(), "00");
  await click("#action");
  await advance(1);
  assert.equal(await score(), "00000");
  assert.equal(await page.locator("#balls").textContent(), "10");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await advance(1);
  await page.keyboard.down("Space");
  await advance(20);
  await page.keyboard.up("Space");
  await advance(65);
  assert.equal(await score(), "00100");
  await click("#reset");
  assert.equal(await score(), "00000");
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 134, y: 360 }],
  });
  await advance(19);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await advance(65);
  assert.equal(await score(), "00300");
  assert.deepEqual(errors, []);
  console.log(
    "OK · Physics, 40 panes, full round, bonus, streak, miss, replay, keyboard and touch",
  );
} finally {
  await browser.close();
}
