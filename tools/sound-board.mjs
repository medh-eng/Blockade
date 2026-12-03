import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { cues } from "../packages/client/src/audio/cues.ts";

function toneFile() {
  const rate = 8000;
  const samples = rate / 4;
  const data = Buffer.alloc(44 + samples * 2);
  data.write("RIFF");
  data.writeUInt32LE(data.length - 8, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    data.writeInt16LE(Math.round(5000 * Math.sin((2 * Math.PI * 330 * i) / rate)), 44 + i * 2);
  }
  return data;
}

export async function verifySoundBoard(browser, address, phone, output) {
  const { width, height, ...device } = phone;
  const page = await browser.newPage({ ...device, viewport: { width, height } });
  const warnings = [];
  const requests = new Map();
  page.on("console", (message) => {
    if (message.type() === "warning" && /AudioContext/.test(message.text())) warnings.push(message.text());
  });
  await page.route("**/audio/sfx/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    requests.set(path, (requests.get(path) ?? 0) + 1);
    return path.endsWith("/wallDrop.mp3")
      ? route.fulfill({ status: 200, contentType: "audio/mpeg", body: toneFile() })
      : route.fulfill({ status: 404 });
  });
  await page.addInitScript(() => {
    window.audioCheck = { contexts: 0, started: 0, files: [], decoded: 0, state: null };
    const base = window.AudioContext;
    window.AudioContext = class extends base {
      constructor() {
        super();
        window.audioCheck.contexts++;
        window.audioCheck.state = this;
      }
      createOscillator() {
        const oscillator = super.createOscillator();
        const start = oscillator.start.bind(oscillator);
        oscillator.start = (...args) => {
          window.audioCheck.started++;
          start(...args);
        };
        return oscillator;
      }
      createBufferSource() {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (...args) => {
          window.audioCheck.started++;
          window.audioCheck.files.push(source.buffer.duration);
          start(...args);
        };
        return source;
      }
      async decodeAudioData(data) {
        const decoded = await super.decodeAudioData(data);
        window.audioCheck.decoded++;
        return decoded;
      }
    };
  });

  try {
    const url = new URL(address);
    url.searchParams.set("scenario", "sound-board");
    await page.goto(url.href);
    await page.getByRole("heading", { name: "Sound board" }).waitFor();
    assert.equal(await page.evaluate(() => window.audioCheck.contexts), 0);
    assert.deepEqual(warnings, []);
    await page.getByRole("button", { name: "step", exact: true }).tap();
    await page.waitForFunction(
      () => window.audioCheck.decoded === 1 && window.audioCheck.state.state === "running",
    );
    assert.equal(await page.evaluate(() => window.audioCheck.contexts), 1);
    assert.ok(await page.evaluate(() => window.audioCheck.started > 0));
    for (const cue of Object.keys(cues).filter((name) => name !== "step")) {
      const before = await page.evaluate(() => window.audioCheck.started);
      await page.getByRole("button", { name: cue, exact: true }).tap();
      assert.ok(await page.evaluate((count) => window.audioCheck.started > count, before), cue);
    }
    assert.ok(await page.evaluate(() => window.audioCheck.files.includes(0.25)));
    assert.equal([...requests].filter(([path]) => path.endsWith("wallDrop.mp3"))[0]?.[1], 1);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => window.audioCheck.state.state === "suspended");
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForFunction(() => window.audioCheck.state.state === "running");
    await page.screenshot({ path: fileURLToPath(new URL("sound-board-412x915.png", output)) });
    console.log(
      "Verified all sound cues, one AudioContext, MP3 override fallback order, and visibility suspend/resume.",
    );
  } catch (error) {
    console.error(
      await page.evaluate(() => ({
        contexts: window.audioCheck.contexts,
        decoded: window.audioCheck.decoded,
        state: window.audioCheck.state?.state,
      })),
      [...requests.keys()],
    );
    throw error;
  } finally {
    await page.close();
  }
}
