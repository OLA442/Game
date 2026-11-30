import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on("console", (msg) => console.log("PAGE", msg.type(), msg.text()));
page.on("pageerror", (err) => console.log("ERR", err.message));
await page.goto("http://127.0.0.1:8099/public/convert-mixamo.html", {
  waitUntil: "domcontentloaded",
  timeout: 120000,
});
await page.waitForFunction(() => document.body.dataset.done === "1", null, { timeout: 180000 });
console.log("---LOG---");
console.log(await page.locator("#log").innerText());
await browser.close();
