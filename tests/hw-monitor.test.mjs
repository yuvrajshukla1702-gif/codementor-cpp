import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cpuLoad,
  parseGpuCsv,
  parseGpuName,
  parseHostSensors,
  pushSample,
  zoneCelsius,
} from "../src/lib/hw-monitor.ts";

const line =
  "22, 8, 64, 41, 1800, 7001, 86.5, 170, 2400, 8192";

test("a complete nvidia-smi row becomes one monitor sample", () => {
  const gpu = parseGpuCsv(line);
  assert.equal(gpu.gpuUtil, 22);
  assert.equal(gpu.tempC, 64);
  assert.equal(gpu.fan, 41);
  assert.equal(gpu.coreMHz, 1800);
  assert.equal(gpu.powerW, 86.5);
  assert.equal(gpu.vramUsedMb, 2400);
  assert.equal(gpu.vramTotalMb, 8192);
});

test("missing fan and power stay empty instead of becoming numbers", () => {
  const gpu = parseGpuCsv(
    "10, 2, 51, [N/A], 300, 405, N/A, [N/A], 512, 6144",
  );
  assert.equal(gpu.fan, null);
  assert.equal(gpu.powerW, null);
  assert.equal(gpu.powerLimitW, null);
  assert.equal(gpu.tempC, 51);
});

test("a row with a name or an impossible memory figure is rejected", () => {
  assert.equal(parseGpuCsv(line + ", GeForce"), null);
  assert.equal(
    parseGpuCsv("10, 2, 51, 30, 300, 405, 20, 100, 9000, 1000"),
    null,
  );
  assert.equal(parseGpuCsv("nope"), null);
});

test("the adapter name is the first real line", () => {
  assert.equal(
    parseGpuName("name\nNVIDIA GeForce RTX 4070\n"),
    "NVIDIA GeForce RTX 4070",
  );
  assert.equal(parseGpuName("x".repeat(81)), null);
});

test("cpu load is the busy share between two snapshots", () => {
  assert.equal(
    cpuLoad([{ idle: 10, total: 100 }], [{ idle: 60, total: 200 }]),
    50,
  );
  assert.equal(cpuLoad([{ idle: 5, total: 5 }], [{ idle: 5, total: 5 }]), null);
});

test("a Windows thermal zone converts from tenths of a kelvin", () => {
  assert.equal(zoneCelsius(3010, 301), 27.9);
  assert.equal(zoneCelsius(null, 301), 27.9);
  assert.equal(zoneCelsius(3100, 301), 36.9);
  assert.equal(zoneCelsius(100, 100), null);
});

test("host sensors keep a real fan speed and a running fan with no speed", () => {
  const running = parseHostSensors(
    "hp=3010\r\nk=301\r\nmhz=2253\r\nfanRpm=\r\nfanState=running\r\ncpuName=12th Gen Intel(R) Core(TM) i5-12450HX\r\n",
  );
  assert.equal(running.cpuTempC, 27.9);
  assert.equal(running.cpuMHz, 2253);
  assert.equal(running.fanRpm, null);
  assert.equal(running.fanState, "running");
  assert.match(running.cpuName, /i5-12450HX/);
  const spinning = parseHostSensors("fanRpm=3200\nfanState=present\n");
  assert.equal(spinning.fanRpm, 3200);
  assert.equal(parseHostSensors("fanRpm=0\nfanState=nope\n").fanState, "absent");
});

test("the graph keeps the newest minute of samples", () => {
  let history = [];
  for (let i = 0; i < 65; i++) history = pushSample(history, i, 60);
  assert.equal(history.length, 60);
  assert.equal(history[0], 5);
  assert.equal(history.at(-1), 64);
});
