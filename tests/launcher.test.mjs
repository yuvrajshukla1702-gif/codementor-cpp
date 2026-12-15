import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowedRequest,
  commandFor,
  steamRecord,
  robloxApp,
} from "../src/lib/pc-library.ts";
test("requires loopback host and a same-origin request from the launcher", () => {
  const request = new Headers({
    host: "127.0.0.1:3210",
    origin: "http://127.0.0.1:3210",
    "sec-fetch-site": "same-origin",
    "x-gaming-lab": "1",
    "content-type": "application/json",
  });
  assert.ok(allowedRequest(request, true));
  for (const [key, value] of [
    ["host", "192.168.1.11:3210"],
    ["origin", "https://example.com"],
    ["x-forwarded-host", "example.com"],
    ["sec-fetch-site", "cross-site"],
    ["x-gaming-lab", ""],
    ["content-type", "text/plain"],
  ]) {
    const changed = new Headers(request);
    changed.set(key, value);
    assert.ok(!allowedRequest(changed, true));
  }
});
test("launcher supports registered games only, with fixed argument shapes", () => {
  const installed = [
    { id: "roblox", ready: true },
    { id: "steam-123", ready: true },
    { id: "pbz", ready: false },
  ];
  assert.deepEqual(commandFor("roblox", installed).args, [
    "shell:AppsFolder\\" + robloxApp,
  ]);
  assert.deepEqual(commandFor("steam-123", installed).args, [
    "-applaunch",
    "123",
  ]);
  for (const id of [
    "steam-42",
    "pbz",
    "steam-123 x",
    "file.exe",
    null,
    ["roblox"],
  ])
    assert.equal(commandFor(id, installed), null);
  assert.equal(commandFor("roblox", []), null);
  assert.equal(commandFor("pbz", [{ id: "pbz", ready: true }]), null);
});
test("Steam manifest must match id, be complete and use a single folder name", () => {
  const file = "appmanifest_123.acf";
  const text =
    '"AppState"\n{\n"appid" "123"\n"name" "Demo"\n"StateFlags" "4"\n"installdir" "Demo Folder"\n}';
  assert.deepEqual(steamRecord(file, text), {
    id: "steam-123",
    title: "Demo",
    folder: "Demo Folder",
  });
  for (const input of [
    text.replace("123", "42"),
    text.replace('"4"', '"2"'),
    text.replace("Demo Folder", ".."),
    text.replace("Demo Folder", "x/y"),
  ])
    assert.equal(steamRecord(file, input), null);
});
