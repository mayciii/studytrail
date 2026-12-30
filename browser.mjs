import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4189, strictPort: true, open: false },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text());
  });
  page.on("dialog", async (d) => {
    console.log(d.message());
    await d.accept();
  });
  await page.goto("http://127.0.0.1:4189/");
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("studytrail:v2")));
  await page.waitForSelector(".hero");
  for (const width of [375, 390, 768, 1024, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      "viewport " + width,
    );
  }
  console.log("viewports passed");
  for (const b of [
    "My Goals",
    "Learning Roadmap",
    "Study Planner",
    "Analytics",
    "Certificates",
    "Notes",
    "Resources",
    "Saved for Later",
    "Settings",
    "Dashboard",
  ]) {
    await click(b);
    await page.waitForTimeout(100);
  }
  await click("+ New goal");
  await page.getByLabel("Goal name").fill("Browser test");
  await page.locator("dialog").getByLabel("Platform").fill("Personal");
  await click("Next");
  await page.getByLabel("Source", { exact: true }).selectOption("Paste");
  await page
    .getByLabel("Curriculum")
    .fill("Course 1: Example\nModule 1: Topics\n- First\n- Second");
  await click("Preview");
  await click("Next");
  await page.getByLabel("Generate schedule").check();
  await click("Next");
  await page.getByLabel("Goal placement").selectOption("Primary");
  await click("Save goal");
  await click("Roadmap");
  await page.getByRole("checkbox", { name: "First" }).check();
  await page.reload();
  await page.waitForSelector(".node");
  assert.equal((await data()).goals[0].items[2].done, true);
  await click("Start focus");
  await click("Start");
  await page.reload();
  await click("Pause");
  await click("Resume");
  await click("End session");
  await click("Save session");
  assert.equal(
    (await data()).entries.filter((e) => e.kind === "Session").length,
    1,
  );
  await click("Notes");
  await click("+ Add");
  await page.getByLabel("Title *", { exact: true }).fill("Test note");
  await page.locator("textarea").fill("hello");
  await click("Save");
  await page.getByTitle("Theme").click();
  await page.reload();
  await page.waitForSelector(".studio");
  assert.equal((await data()).entries[0].text, "hello");
  await click("Resources");
  await click("+ Add");
  await page.getByLabel("Title *", { exact: true }).fill("Docs");
  await page.getByLabel("URL").fill("https://example.org");
  await click("Save");
  await click("Certificates");
  await click("+ Add");
  await page.getByLabel("Title *", { exact: true }).fill("Sample");
  await click("Save");
  await click("Saved for Later");
  await click("+ Add");
  await page.getByLabel("Title *", { exact: true }).fill("Future");
  await click("Save");
  await click("Convert to goal");
  assert.equal(await page.getByLabel("Goal name").inputValue(), "Future");
  await click("Cancel");
  await click("Settings");
  const snapshot = await data();
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles({
      name: "data.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(snapshot)),
    });
  await click("Replace");
  await page.waitForSelector(".hero");
  assert.deepEqual(await data(), snapshot);
  for (const mode of ["CSV", "JSON", "Manual", "Template"]) {
    await click("My Goals");
    await click("+ New goal");
    await page.getByLabel("Goal name").fill(mode);
    await page.locator("dialog").getByLabel("Platform").fill("Personal");
    await click("Next");
    await page.getByLabel("Source", { exact: true }).selectOption(mode);
    if (mode === "Manual") {
      await click("+ Add activity");
      await page.getByLabel("Title *", { exact: true }).fill("Manual item");
    } else if (mode === "Template") {
      await page
        .getByText(/Use local template/)
        .first()
        .click();
    } else {
      const csv = mode === "CSV";
      await page
        .getByLabel("Import curriculum")
        .setInputFiles({
          name: csv ? "sample.csv" : "goal.json",
          mimeType: "text/plain",
          buffer: Buffer.from(
            csv
              ? "course,module,lesson,type,duration,url,description,optional\nStats,Model,Learn,Lesson,25,,,false"
              : JSON.stringify(snapshot.goals[0]),
          ),
        });
      await page.locator("dialog").getByText(/Preview · [1-9]/).waitFor();
    }
    await click("Next");
    await click("Next");
    await click("Save goal");
    await page.waitForSelector("main progress");
    const goal = (await data()).goals.find((g) => g.title === mode);
    assert.ok(goal.items.length > 0);
    assert.equal(
      goal.items.some((x) => x.done),
      false,
    );
    if (mode === "Manual") {
      await click("Roadmap");
      await page.getByRole("checkbox", { name: "Manual item" }).click();
      await page.getByText("Record earned certificate").waitFor();assert.equal((await data()).goals[0].items[0].done,true);
    }
  }
  await page.setViewportSize({ width: 375, height: 810 });
  await page.getByTitle("Navigation").click();
  await click("Study Planner");
  await page.waitForSelector("main section");
  await page.getByLabel("Period").selectOption("Monthly");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  assert.deepEqual(errors, []);
  console.log("browser flows passed");
} finally {
  await browser?.close();
  await server.close();
}
