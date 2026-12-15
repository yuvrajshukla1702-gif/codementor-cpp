import { JSDOM, VirtualConsole } from "jsdom";
import fs from "node:fs";
import assert from "node:assert/strict";
const html = fs.readFileSync(new URL("../../.next/preview/index.html", import.meta.url), "utf8");
const vc = new VirtualConsole();
let errors = [];
vc.on("jsdomError", (e) => {
  if (!/parse CSS|Not implemented/.test(e.message)) errors.push(e.message.slice(0, 200));
});
vc.on("error", (e) => errors.push(String(e).slice(0, 130)));
const dom = new JSDOM(html, {
  url: "https://test.invalid/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.HTMLElement.prototype.scrollIntoView = () => {};
    Object.assign(w, {
      TextEncoder,
      TextDecoder,
      Response,
      Request,
      Headers,
      MessageChannel,
      ResizeObserver: class {
        observe() {}
        disconnect() {}
      },
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      scrollTo() {},
    });
  },
});
const w = dom.window,
  d = w.document;
const wait = () => new Promise((r) => setTimeout(r, 130));
(async () => {
  await wait();
  for (const [key, txt] of [
    ["/", "memorise"],
    ["/gaming", "Synthetic demo"],
    ["/practice/smooth-streak", "Longest Smooth Streak"],
    ["/practice", "Longest Smooth Streak"],
    ["/learn", "DSA"],
    ["/gaming", "Jump to peak"],
  ]) {
    w.location.hash = key;
    await wait();
    const body = d.body.textContent;
    const present = body.includes(txt);
    console.log(key, present, d.querySelector("h1")?.textContent, errors);
    if (!present) errors.push("Missing " + txt);
  }
  const q = (sel) => d.querySelector(sel);
  const navigate = async (sel) => {
    assert.ok(q(sel), sel);
    q(sel).click();
    await wait();
  };
  const input = async (field, value) => {
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(field, value);
    field.dispatchEvent(new w.Event("input", { bubbles: true }));
    await wait();
  };
  const world = async (theme) => {
    await navigate('[data-world="' + theme + '"]');
    assert.equal(q(".gaming-hub").dataset.theme, theme);
  };
  await world("solar");
  assert.ok(q(".world-ship"));
  await world("polar");
  assert.ok(q(".world-aurora"));
  await world("neon");
  assert.ok(q(".circuit-car"));
  await world("moon");
  assert.ok(q(".world-lantern"));
  await navigate(".world-tools button:nth-child(4)");
  assert.ok(q(".lab-game").textContent.includes("Local PC required"));
  await navigate(".world-tools button:nth-child(3)");
  await input(q(".world-history input"), "My test");
  await navigate(".world-history form button");
  assert.ok(q(".world-history article"));
  await navigate(".world-history article button");
  assert.ok(!q(".world-history article"));
  await navigate(".world-history [role=status] button");
  assert.ok(q(".world-history article"));
  await navigate(".world-tools button:first-child");
  await navigate(".quest-picker button:nth-child(2)");
  await input(q(".lab-quest input"), "2");
  await navigate(".lab-quest form button");
  assert.ok(q(".lab-quest").textContent.includes("Correct!"));
  await navigate(".quest-picker button:nth-child(3)");
  assert.ok(q(".lab-quest").textContent.includes("Slowest window"));
  await navigate(".quest-picker button:first-child");
  await navigate(".world-library .world-row button");
  await input(q(".world-new input"), "My custom RPG");
  await navigate(".world-new button");
  assert.ok(q(".circuit-copy h2").textContent.includes("My custom RPG"));
  await navigate(".world-list button:first-child");
  await navigate(".lab-motion");
  assert.equal(q(".gaming-hub").dataset.paused, "true");
  const first = q(".lab-stats dd").textContent;
  await navigate("[data-run=polar]");
  assert.notEqual(q(".lab-stats dd").textContent, first);
  await navigate("[data-run=solar]");
  assert.ok(q(".lab-source").textContent.includes("Solar Drift"));
  const field = q("input[type=file]");
  Object.defineProperty(field, "files", {
    value: [{ name: "test.csv", size: 33, text: async () => "FrameTimeMs\n12\n14\n22\n13\n17" }],
  });
  field.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait();
  assert.ok(q(".lab-source").textContent.includes("test.csv"));
  await navigate(".world-tools button:nth-child(2)");
  const second = q(".lab-compare input");
  Object.defineProperty(second, "files", {
    value: [{ name: "B.csv", size: 10, text: async () => [11, 14, 17].join(String.fromCharCode(10)) }],
  });
  second.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait();
  assert.ok(q(".lab-compare table"));
  await world("polar");
  assert.ok(!q(".lab-compare table"));
  await navigate(".world-list button:first-child");
  assert.ok(q(".lab-compare table"));
  assert.ok(q(".lab-source strong").textContent.includes("B.csv"));
  await navigate(".world-tools button:first-child");
  await navigate("[data-run=neon]");
  assert.equal(q(".lab-stats dd").textContent, first);
  await navigate(".lab-source button");
  assert.ok(q(".lab-source").textContent.includes("test.csv"));
  await navigate(".lab-source button:last-child");
  assert.equal(q(".lab-stats dd").textContent, first);
  await navigate(".circuit-actions button");
  assert.equal(d.activeElement, q("input[type=number]"));
  await navigate(".lab-quest a");
  assert.ok(d.querySelector("h1").textContent.includes("Longest Smooth Streak"));
  await navigate("nav [data-gaming-link]");
  assert.ok(q(".gaming-hub"));
  console.log("PASS run selection, pause, upload, switch, clear, focus, practice, return", errors);
  w.close();
  process.exit(errors.length ? 1 : 0);
})();
