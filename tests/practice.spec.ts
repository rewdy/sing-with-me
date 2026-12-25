import { test, expect } from "@playwright/test";

test("imports, filters, saves and clears the most recent score", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/satb.mxl");
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await page.getByRole("checkbox", { name: "Solo" }).nth(1).check();
  await page.getByRole("combobox", { name: "Visible notation" }).click();
  await page.getByRole("option", { name: "Alto", exact: true }).click();
  await expect(page.locator(".sheet .note")).toHaveCount(32);
  await page.getByRole("button", { name: "Decrease tempo" }).click();
  await expect(page.getByRole("textbox", { name: "Tempo BPM" })).toHaveValue(
    "119",
  );
  await expect(page.getByText("Saving local practice state…")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".sheet .note")).toHaveCount(32);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Solo" }).nth(1),
  ).toBeChecked();
  await expect(page.getByRole("textbox", { name: "Tempo BPM" })).toHaveValue(
    "119",
  );
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({
    name: "broken.musicxml",
    mimeType: "application/xml",
    buffer: Buffer.from("<broken>"),
  });
  await expect(page.getByText("Invalid MusicXML document.")).toBeVisible();
  await expect(page.locator(".sheet .note")).toHaveCount(32);
  await page.getByRole("button", { name: "Unload score" }).click();
  await expect(page.locator(".sheet")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("Upload a MusicXML or MXL score to begin."),
  ).toBeVisible();
});

test("repeat navigation follows occurrence order and detects ambiguous voices", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/repeat.musicxml");
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page.getByLabel("Jump measures").fill("2");
  await page.getByRole("button", { name: "Forward" }).click();
  await expect(page.getByLabel("Measure 1 · 4.0s")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/ambiguous.musicxml");
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await expect(
    page.getByText(
      "Independent voices could not be reliably identified for this score.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Solo" }).first(),
  ).toBeDisabled();
});

test("plays, follows notes, changes tempo, pauses and seeks", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  await expect(page.locator(".sheet .active-note")).toHaveCount(4);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await expect(page.getByLabel(/^Measure 2 ·/)).toBeVisible({ timeout: 10000 });
  await expect(page.locator(".sheet .active-note")).toHaveCount(4);
  await page.getByRole("button", { name: "Decrease tempo" }).click();
  await expect(page.getByRole("textbox", { name: "Tempo BPM" })).toHaveValue(
    "119",
  );
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page.getByRole("button", { name: "Forward" }).click();
  await expect(page.getByLabel("Measure 2 · 2.0s")).toBeVisible();
  await page
    .locator(".sheet .measure")
    .first()
    .locator(".notehead")
    .first()
    .click();
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
});

test("score timing and voice identity across representative exercises", async ({
  page,
}) => {
  await page.goto("/");
  const results = await page.evaluate(async () => {
    // The validation route serves the engine module through Vite.
    const path = "/src/music/score.ts";
    const { Score } = await import(path);
    const samples = [
      "shared",
      "two-staff",
      "divided",
      "timing",
      "endings",
      "return",
    ];
    const rows = [];
    for (const name of samples) {
      const score = await Score.load(
        name + ".musicxml",
        await (await fetch("/fixtures/" + name + ".musicxml")).arrayBuffer(),
      );
      rows.push({
        name,
        voices: score.voices.length,
        separable: score.separable,
        order: score.occurrences.map((o: { label: string }) => o.label),
        duration: score.duration,
      });
      score.dispose();
    }
    return rows;
  });
  expect(results).toEqual([
    {
      name: "shared",
      voices: 2,
      separable: true,
      order: ["1", "2"],
      duration: 4,
    },
    {
      name: "two-staff",
      voices: 2,
      separable: true,
      order: ["1"],
      duration: 2,
    },
    { name: "divided", voices: 3, separable: true, order: ["1"], duration: 2 },
    {
      name: "timing",
      voices: 1,
      separable: true,
      order: ["0", "2", "3"],
      duration: 4.5,
    },
    {
      name: "endings",
      voices: 1,
      separable: true,
      order: ["1", "2", "1", "3"],
      duration: 8,
    },
    {
      name: "return",
      voices: 1,
      separable: true,
      order: ["1", "2", "3", "1", "2"],
      duration: 10,
    },
  ]);
});

test("piano audio responds to independent voice solo controls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = AudioNode.prototype.connect;
    const captures: AnalyserNode[] = [];
    Object.defineProperty(window, "audioCaptures", { value: captures });
    AudioNode.prototype.connect = function (...args: unknown[]) {
      const destination = args[0];
      if (destination instanceof AudioDestinationNode) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 8192;
        analyser.smoothingTimeConstant = 0;
        original.call(this, analyser);
        captures.push(analyser);
      }
      return Reflect.apply(original, this, args);
    } as typeof AudioNode.prototype.connect;
  });
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/shared.musicxml");
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await expect(page.getByText("Choir · Voice 1").first()).toBeVisible();
  await page.getByRole("checkbox", { name: "Solo" }).first().check();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await page.waitForTimeout(350);
  const energy = async (frequency: number) =>
    page.evaluate((freq) => {
      const captures = (window as unknown as { audioCaptures: AnalyserNode[] })
        .audioCaptures;
      return Math.max(
        0,
        ...captures.map((analyser) => {
          const data = new Float32Array(analyser.frequencyBinCount);
          analyser.getFloatFrequencyData(data);
          const bin = Math.round(
            (freq * analyser.fftSize) / analyser.context.sampleRate,
          );
          return Math.max(
            0,
            ...Array.from(data.slice(bin - 2, bin + 3)).map(
              (db) => 10 ** (db / 20),
            ),
          );
        }),
      );
    }, frequency);
  const c = await energy(261.63);
  const e = await energy(329.63);
  expect(c).toBeGreaterThan(0.0001);
  expect(c).toBeGreaterThan(e * 2);
  await page.getByRole("checkbox", { name: "Solo" }).first().uncheck();
  await page.getByRole("checkbox", { name: "Solo" }).nth(1).check();
  await page.getByRole("button", { name: "Restart" }).click();
  await page.waitForTimeout(350);
  const c2 = await energy(261.63);
  const e2 = await energy(329.63);
  expect(e2).toBeGreaterThan(0.0001);
  expect(e2).toBeGreaterThan(c2 * 2);
  const slider = page.getByRole("slider", { name: "Choir · Voice 2 volume" });
  await slider.focus();
  await page.keyboard.press("Home");
  await page.getByRole("button", { name: "Restart" }).click();
  await page.waitForTimeout(700);
  const quiet = await energy(329.63);
  expect(quiet).toBeLessThan(e2 / 3);
  await page.getByRole("checkbox", { name: "Solo" }).nth(1).uncheck();
  await page.getByRole("checkbox", { name: "Mute" }).first().check();
  await slider.focus();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Restart" }).click();
  await page.waitForTimeout(350);
  expect(await energy(329.63)).toBeGreaterThan(quiet * 3);
  expect(await energy(329.63)).toBeGreaterThan((await energy(261.63)) * 2);
});

test("invalid archives and storage failure preserve session practice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new Error("Persistence unavailable");
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByText("Local score restoration is unavailable."),
  ).toBeVisible();
  await page.getByText("Load test score").click();
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  await expect(
    page.getByText("Score could not be saved locally."),
  ).toBeVisible();
  for (const name of ["missing.mxl", "unsafe.mxl"]) {
    await page
      .locator("input[type=file]")
      .setInputFiles("tests/fixtures/" + name);
    await expect(page.getByRole("alert").first()).toContainText(
      /MXL score is missing|Unsafe archive path/,
    );
    await expect(page.locator(".sheet .note")).toHaveCount(128);
  }
  await page.getByRole("button", { name: "Forward" }).click();
  await expect(page.getByLabel("Measure 2 · 2.0s")).toBeVisible();
});

test("shared-staff filtering, resize and repeated imports", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/shared.musicxml");
  await expect(page.locator(".sheet .note")).toHaveCount(4);
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await page.getByRole("combobox", { name: "Visible notation" }).click();
  await page
    .getByRole("option", { name: "Choir · Voice 2", exact: true })
    .click();
  await expect(page.locator(".sheet .note")).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".sheet .note")).toHaveCount(2);
  await page.getByRole("combobox", { name: "Visible notation" }).click();
  await page.getByRole("option", { name: "Full score", exact: true }).click();
  await expect(page.locator(".sheet .note")).toHaveCount(4);
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/satb.mxl");
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("replacing an actively playing score stops the previous session", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/shared.musicxml");
  await expect(
    page.getByText("shared.musicxml", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await expect(page.getByLabel(/^Measure 2 · 4.0s/)).toBeVisible();
});

test("audio interruption pauses and allows user-initiated resumption", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    class CapturedContext extends Original {
      constructor() {
        super();
        Object.defineProperty(window, "practiceAudioContext", {
          value: this,
          configurable: true,
        });
      }
    }
    window.AudioContext = CapturedContext;
  });
  await page.goto("/");
  await page.getByText("Load test score").click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await page.evaluate(async () => {
    const context = (
      window as unknown as { practiceAudioContext: AudioContext }
    ).practiceAudioContext;
    await context.suspend();
  });
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByLabel(/^Measure 2 ·/)).toBeVisible({ timeout: 10000 });
});

test("incompatible saved data and quota errors leave practice usable", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const request = indexedDB.open("sing-with-me", 1);
    await new Promise<void>((resolve, reject) => {
      request.onupgradeneeded = () =>
        request.result.createObjectStore("scores");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("scores", "readwrite");
        transaction.objectStore("scores").put({ version: 99 }, "latest");
        transaction.oncomplete = () => {
          db.close();
          resolve();
        };
        transaction.onerror = () => reject(transaction.error);
      };
    });
  });
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException("Test quota exhausted", "QuotaExceededError");
    };
  });
  await page.reload();
  await expect(
    page.getByText("Saved score is incompatible. Upload a new score."),
  ).toBeVisible();
  await page.getByText("Load test score").click();
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  await expect(
    page.getByText("Score could not be saved locally."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Forward" }).click();
  await expect(page.getByLabel("Measure 2 · 2.0s")).toBeVisible();
});

test("notation zoom reflows at the current measure and persists", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  await page.getByRole("button", { name: "Forward" }).click();
  const before = await page.locator(".sheet .notehead").first().boundingBox();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByRole("button", { name: "Reset zoom" })).toHaveText(
    "110%",
  );
  await expect(page.getByLabel("Measure 2 · 2.0s")).toBeVisible();
  await expect(page.locator(".sheet .note")).toHaveCount(128);
  await expect
    .poll(
      async () =>
        (await page.locator(".sheet .notehead").first().boundingBox())!.width,
    )
    .toBeGreaterThan(before!.width);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.getByRole("button", { name: "Reset zoom" })).toHaveText(
    "90%",
  );
  await expect(page.getByText("Saving local practice state…")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Reset zoom" })).toHaveText(
    "90%",
  );
});

test("focus emphasizes one voice and restores the ensemble", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await page.getByRole("checkbox", { name: "Mute" }).first().check();
  await page.getByRole("checkbox", { name: "Solo" }).last().check();
  await page.getByRole("button", { name: "Focus Alto" }).click();
  for (const label of ["Soprano", "Alto", "Tenor", "Bass"]) {
    await expect(
      page.getByRole("slider", { name: label + " volume" }),
    ).toHaveAttribute("aria-valuenow", label === "Alto" ? "85" : "60");
  }
  for (const checkbox of await page.getByRole("checkbox").all())
    await expect(checkbox).not.toBeChecked();
  await page.getByRole("button", { name: "Focus Bass" }).click();
  await expect(
    page.getByRole("slider", { name: "Bass volume" }),
  ).toHaveAttribute("aria-valuenow", "85");
  await expect(
    page.getByRole("slider", { name: "Alto volume" }),
  ).toHaveAttribute("aria-valuenow", "60");
  await expect(page.getByText("Saving local practice state…")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Parts", exact: true }).click();
  await expect(
    page.getByRole("slider", { name: "Bass volume" }),
  ).toHaveAttribute("aria-valuenow", "85");
  await expect(
    page.getByRole("slider", { name: "Alto volume" }),
  ).toHaveAttribute("aria-valuenow", "60");
});

test("keyboard shortcuts control practice without intercepting text entry", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  await expect(page.locator(".sheet .active-note")).toHaveCount(4);
  await expect(page.locator(".sheet .active-note").first()).toHaveCSS(
    "fill",
    "rgb(200, 60, 53)",
  );
  await expect(page.locator(".sheet .active-measure")).toHaveCSS(
    "color",
    "rgb(200, 60, 53)",
  );
  await expect(
    page.locator(".sheet .active-measure .staff > path").first(),
  ).toHaveCSS("stroke", "rgb(0, 0, 0)");
  await expect(
    page.locator(".sheet .active-note .stem path").first(),
  ).toHaveCSS("stroke", "rgb(0, 0, 0)");
  await expect(page.locator(".sheet .active-note .notehead").first()).toHaveCSS(
    "fill",
    "rgb(200, 60, 53)",
  );
  await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
  await expect(page.getByText("Play / pause")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("body").click({ position: { x: 10, y: 10 } });
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Measure 2 · 2.0s")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("textbox", { name: "Tempo BPM" })).toHaveValue(
    "121",
  );
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("textbox", { name: "Tempo BPM" })).toHaveValue(
    "120",
  );
  await page.keyboard.press("=");
  await expect(page.getByRole("button", { name: "Reset zoom" })).toHaveText(
    "110%",
  );
  await page.keyboard.press("-");
  await expect(page.getByRole("button", { name: "Reset zoom" })).toHaveText(
    "100%",
  );
  await page.keyboard.press("m");
  await expect(
    page.getByRole("complementary", { name: "Voice mixer" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("complementary", { name: "Voice mixer" }),
  ).not.toBeVisible();
  await page.getByRole("textbox", { name: "Jump measures" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
  await page.getByRole("textbox", { name: "Jump measures" }).blur();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({
    timeout: 45000,
  });
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Home");
  await expect(page.getByLabel("Measure 1 · 0.0s")).toBeVisible();
});

test("parts indicator tracks modified mix and notation visibility", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Load test score").click();
  const parts = page.getByRole("button", { name: "Parts", exact: true });
  await expect(parts).not.toHaveAttribute("aria-describedby", "parts-modified");
  await parts.click();
  const reset = page.getByRole("button", { name: "Reset mix" });
  await expect(reset).toBeDisabled();
  await page.getByRole("button", { name: "Focus Alto" }).click();
  await expect(reset).toBeEnabled();
  await expect(parts).toHaveAccessibleDescription("Parts settings modified");
  await reset.click();
  await expect(reset).toBeDisabled();
  await expect(parts).not.toHaveAttribute("aria-describedby", "parts-modified");
  await page.getByRole("combobox", { name: "Visible notation" }).click();
  await page.getByRole("option", { name: "Alto", exact: true }).click();
  await expect(reset).toBeDisabled();
  await expect(parts).toHaveAccessibleDescription("Parts settings modified");
  await page.getByRole("button", { name: "Close parts" }).click();
  await expect(parts).toHaveAccessibleDescription("Parts settings modified");
  await expect(page.getByText("Saving local practice state…")).toHaveCount(0);
  await page.reload();
  await expect(parts).toHaveAccessibleDescription("Parts settings modified");
  await parts.click();
  await page.getByRole("combobox", { name: "Visible notation" }).click();
  await page.getByRole("option", { name: "Full score", exact: true }).click();
  await expect(parts).not.toHaveAttribute("aria-describedby", "parts-modified");
});

test("public demo scores load with independent voices and restore normally", async ({
  page,
}) => {
  await page.goto("/");
  const demos = [
    {
      title: "Amazing Grace",
      file: "amazing-grace.musicxml",
      voices: ["Soprano", "Alto", "Tenor", "Bass"],
    },
    {
      title: "Panis angelicus",
      file: "panis-angelicus.musicxml",
      voices: ["Voice I", "Voice II", "Voice III"],
    },
    {
      title: "For the Love of Cheese",
      file: "for-the-love-of-cheese.musicxml",
      voices: ["Soprano", "Alto", "Tenor", "Bass"],
    },
  ];
  for (const demo of demos) {
    await page
      .getByRole("button", { name: `Load ${demo.title}`, exact: true })
      .click();
    await expect(page.getByText(demo.file, { exact: true })).toBeVisible();
    await expect(page.locator(".sheet .note").first()).toBeVisible();
    await page.getByRole("button", { name: "Parts", exact: true }).click();
    await expect(page.getByRole("slider")).toHaveCount(demo.voices.length);
    for (const voice of demo.voices) {
      await expect(
        page.getByRole("slider", { name: voice + " volume" }),
      ).toBeEnabled();
    }
    await expect(
      page.getByRole("combobox", { name: "Visible notation" }),
    ).toBeEnabled();
    if (demo.title !== "For the Love of Cheese") {
      await page.getByRole("button", { name: "Unload score" }).click();
      await expect(page.getByText("Try a demo score")).toBeVisible();
    }
  }
  await page.getByRole("button", { name: "Close parts" }).click();
  await expect(page.locator(".sheet")).toContainText("cheese!");
  await expect(page.getByText("Saving local practice state…")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByText("for-the-love-of-cheese.musicxml", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible({ timeout: 45000 });
  await expect(page.getByLabel(/^Measure 2 ·/)).toBeVisible({ timeout: 10000 });
});

test("a failed demo load leaves the upload and retry controls available", async ({
  page,
}) => {
  await page.route("**/demos/amazing-grace.musicxml", (route) =>
    route.fulfill({ status: 404, body: "Not found" }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Load Amazing Grace" }).click();
  await expect(
    page.getByText("The demo score could not be loaded. Please try again."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Load sheet music" }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Load For the Love of Cheese" })
    .click();
  await expect(
    page.getByText("for-the-love-of-cheese.musicxml", { exact: true }),
  ).toBeVisible();
});
