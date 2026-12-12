const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const http = require("node:http");

async function testStudio() {
  const html = execFileSync("python3", ["tools/build-studio.py"]);
  const browser = await chromium.launch({channel: "chrome"});
  const server = http.createServer((request, response) => {
    response.writeHead(200, {"Content-Type": "text/html; charset=utf-8"});
    response.end(html);
  });
  try {
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const page = await browser.newPage({viewport: {width: 1600, height: 900}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const url = process.argv[2] || "http://127.0.0.1:" + server.address().port + "/";
    await page.goto(url);
    await page.click("#studioTheme");
    await page.reload();
    assert.equal(await page.getAttribute("html", "data-theme"), "light");
    await page.click("#demo");
    await page.click("#openTutor");
    const frame = page.frameLocator("#studioFrame");
    await frame.locator("#tutor").waitFor();
    assert.equal(await page.textContent("#source"), "Ready");
    assert.equal(await frame.locator("html").getAttribute("data-theme"), "light");
    await frame.locator("#play").click();
    assert.equal(await frame.locator("#play").textContent(), "Pause");
    await frame.locator("#theme").click();
    await frame.locator("a.nav").click();
    await page.waitForSelector("#studioFrame", {state: "detached"});
    assert.equal(await page.getAttribute("html", "data-theme"), "dark");
    await page.click("#openCreator");
    await frame.locator("#editor").waitFor();
    await frame.locator("a.nav").click();
    await page.click("#demo");
    await page.click("#reset");
    await page.waitForFunction(() => window.__beatbox.hitCount > 0);
    await page.goto(url + "?automic=1");
    await page.click("#openTutor");
    await page.waitForTimeout(1100);
    assert.equal(await page.textContent("#source"), "Ready");
    await frame.locator("a.nav").click();
    assert.equal(await page.locator("#studioFrame").count(), 0);
    assert.deepEqual(errors, []);
    console.log("PASS theme persistence, demo, tutor, creator and return");
  } finally {
    server.close();
    await browser.close();
  }
}

testStudio().catch(error => { console.error(error); process.exitCode = 1; });
