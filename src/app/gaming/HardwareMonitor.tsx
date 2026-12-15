"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  pushSample,
  type SensorSample,
} from "@/lib/hw-monitor";

const windowSize = 60;
const headers = { "X-Gaming-Lab": "1" };

type Channel = {
  key: string;
  label: string;
  color: string;
  unit: string;
  floor: number;
  value: (sample: SensorSample) => number | null;
  text: (value: number | null) => string;
  aside?: (sample: SensorSample) => string | null;
};

function percent(used: number, total: number) {
  if (total <= 0) return null;
  return Math.min(100, (used / total) * 100);
}

function gb(mb: number) {
  return (mb / 1024).toFixed(1);
}

const channels: Channel[] = [
  {
    key: "cputemp",
    label: "CPU temperature",
    color: "#ffb25a",
    unit: "°C",
    floor: 100,
    value: (sample) => sample.cpuTempC,
    text: (value) => (value === null ? "—" : value.toFixed(1) + "°C"),
    aside: () => "Windows thermal zone",
  },
  {
    key: "fan",
    label: "Fan speed",
    color: "#5ad7c5",
    unit: "%",
    floor: 100,
    value: (sample) => sample.fan,
    text: (value) => (value === null ? "—" : Math.round(value) + "%"),
  },
  {
    key: "cpuclock",
    label: "CPU clock",
    color: "#f0d78c",
    unit: "MHz",
    floor: 1000,
    value: (sample) => sample.cpuMHz,
    text: (value) => (value === null ? "—" : Math.round(value) + " MHz"),
  },
  {
    key: "cpu",
    label: "CPU usage",
    color: "#c9a0ff",
    unit: "%",
    floor: 100,
    value: (sample) => sample.cpu,
    text: (value) => (value === null ? "—" : Math.round(value) + "%"),
  },
  {
    key: "temp",
    label: "GPU temperature",
    color: "#ff7a3c",
    unit: "°C",
    floor: 100,
    value: (sample) => sample.tempC,
    text: (value) => (value === null ? "—" : Math.round(value) + "°C"),
  },
  {
    key: "gpu",
    label: "GPU usage",
    color: "#b6e04a",
    unit: "%",
    floor: 100,
    value: (sample) => sample.gpuUtil,
    text: (value) => (value === null ? "—" : Math.round(value) + "%"),
  },
  {
    key: "vram",
    label: "Memory usage",
    color: "#4aa3ff",
    unit: "%",
    floor: 100,
    value: (sample) =>
      sample.vramUsedMb === null || sample.vramTotalMb === null
        ? null
        : percent(sample.vramUsedMb, sample.vramTotalMb),
    text: (value) => (value === null ? "—" : Math.round(value) + "%"),
    aside: (sample) =>
      sample.vramUsedMb === null || sample.vramTotalMb === null
        ? null
        : gb(sample.vramUsedMb) + " / " + gb(sample.vramTotalMb) + " GB",
  },
  {
    key: "core",
    label: "Core clock",
    color: "#e0c36a",
    unit: "MHz",
    floor: 500,
    value: (sample) => sample.coreMHz,
    text: (value) => (value === null ? "—" : Math.round(value) + " MHz"),
  },
  {
    key: "memclock",
    label: "Memory clock",
    color: "#7fd0ff",
    unit: "MHz",
    floor: 1000,
    value: (sample) => sample.memMHz,
    text: (value) => (value === null ? "—" : Math.round(value) + " MHz"),
  },
  {
    key: "power",
    label: "Power",
    color: "#ff5d8f",
    unit: "W",
    floor: 50,
    value: (sample) => sample.powerW,
    text: (value) => (value === null ? "—" : value.toFixed(1) + " W"),
    aside: (sample) =>
      sample.powerLimitW === null
        ? null
        : "limit " + Math.round(sample.powerLimitW) + " W",
  },
  {
    key: "ram",
    label: "RAM usage",
    color: "#8fd18a",
    unit: "%",
    floor: 100,
    value: (sample) => percent(sample.ramUsedGb, sample.ramTotalGb),
    text: (value) => (value === null ? "—" : Math.round(value) + "%"),
  },
];

function trace(values: (number | null)[], max: number) {
  let drawing = false;
  let path = "";
  values.forEach((value, index) => {
    if (value === null || max <= 0) {
      drawing = false;
      return;
    }
    const x = (index / (values.length - 1)) * 100;
    const y = 36 - (Math.min(value, max) / max) * 34 - 1;
    path += (drawing ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
    drawing = true;
  });
  return path;
}

function heat(sample: SensorSample | undefined) {
  const temps = [sample?.cpuTempC, sample?.tempC].filter(
    (value): value is number => value !== null && value !== undefined,
  );
  if (!temps.length) return null;
  const hottest = Math.max(...temps);
  if (hottest >= 90) return { word: "Hot", level: "hot" };
  if (hottest >= 75) return { word: "Warm", level: "warm" };
  return { word: "Comfortable", level: "ok" };
}

function fanReading(sample: SensorSample | undefined) {
  if (!sample) return { mode: "state" as const, value: null, label: "—" };
  if (sample.fan !== null) {
    return {
      mode: "pct" as const,
      value: sample.fan,
      label: Math.round(sample.fan) + "%",
    };
  }
  if (sample.fanRpm !== null) {
    return {
      mode: "rpm" as const,
      value: sample.fanRpm,
      label: Math.round(sample.fanRpm) + " RPM",
    };
  }
  if (sample.fanState === "running") {
    return { mode: "state" as const, value: null, label: "Running" };
  }
  if (sample.fanState === "present") {
    return { mode: "state" as const, value: null, label: "Detected" };
  }
  return { mode: "state" as const, value: null, label: "—" };
}

function extent(values: (number | null)[], floor: number) {
  let min = Infinity;
  let peak = -Infinity;
  let last: number | null = null;
  for (const value of values) {
    if (value === null) continue;
    last = value;
    if (value < min) min = value;
    if (value > peak) peak = value;
  }
  const seen = peak !== -Infinity;
  return {
    min: seen ? min : 0,
    max: seen ? peak : 0,
    scale: Math.max(floor, seen ? peak : floor),
    last,
  };
}

export function HardwareMonitor() {
  const [history, setHistory] = useState<SensorSample[]>([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancel = false;
    let busy = false;
    async function pull() {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch("/api/gaming/sensors", {
          headers,
          cache: "no-store",
        });
        const body = (await response.json()) as SensorSample & {
          error?: string;
        };
        if (cancel) return;
        if (!response.ok || body.error) {
          setOffline(true);
          return;
        }
        setOffline(false);
        setHistory((items) => pushSample(items, body));
      } catch {
        if (!cancel) setOffline(true);
      } finally {
        busy = false;
      }
    }
    void pull();
    const timer = window.setInterval(() => void pull(), 1000);
    return () => {
      cancel = true;
      window.clearInterval(timer);
    };
  }, []);

  const latest = history.at(-1);
  const gpuName = latest?.name || "Graphics adapter";
  const cpuName = latest?.cpuName;
  const climate = heat(latest);
  const fan = fanReading(latest);
  return (
    <section className="hw-monitor" aria-label="Hardware monitor">
      <div className="hw-head">
        <div>
          <h2>Hardware monitor</h2>
          <p>
            {offline
              ? "Waiting for this PC"
              : cpuName
                ? gpuName + " · " + cpuName
                : gpuName}
          </p>
        </div>
        <span className="hw-live" data-on={offline ? "no" : "yes"}>
          {offline ? "Offline" : "Live"}
        </span>
      </div>
      <div className="hw-spotlight">
        <article>
          <h3>CPU temperature</h3>
          <strong>
            {latest?.cpuTempC == null ? "—" : latest.cpuTempC.toFixed(1) + "°C"}
          </strong>
          <small>
            {latest?.cpuMHz == null
              ? "Windows thermal zone"
              : "Windows thermal zone · " + Math.round(latest.cpuMHz) + " MHz"}
          </small>
        </article>
        <article>
          <h3>Fan speed</h3>
          <strong>{latest ? fan.label : "—"}</strong>
          <small>
            {fan.mode === "rpm"
              ? "Cooling fan"
              : fan.mode === "pct"
                ? "Graphics fan"
                : latest?.fanState === "running"
                  ? "Fan is on. This laptop does not publish RPM."
                  : "Waiting for a speed reading"}
          </small>
        </article>
      </div>
      {!offline && latest && (
        <p className="hw-status" data-heat={climate?.level ?? "ok"}>
          {climate && <strong>{climate.word}</strong>}
          {latest.cpuTempC !== null && (
            <span>CPU {latest.cpuTempC.toFixed(1)}°C</span>
          )}
          {latest.cpuMHz !== null && <span>{Math.round(latest.cpuMHz)} MHz</span>}
          {fan.label !== "—" && <span>Fan {fan.label.toLowerCase()}</span>}
          <span>Read only</span>
        </p>
      )}
      {offline && (
        <p className="hw-note">
          Sensor readings stay on this computer. Open the local Gaming Lab on
          Windows when the graphs do not fill in. Clocks and voltage are not
          changed from here.
        </p>
      )}
      {channels.map((channel) => {
        const fanRow = channel.key === "fan";
        const floor = fanRow && fan.mode === "rpm" ? 4500 : channel.floor;
        const series = Array.from({ length: windowSize }, (_, index) => {
          const sample = history[history.length - windowSize + index];
          if (!sample) return null;
          if (fanRow && fan.mode === "rpm") return sample.fanRpm;
          if (fanRow && fan.mode === "state") return null;
          return channel.value(sample);
        });
        const stats = extent(series, floor);
        const headline = fanRow ? fan.label : channel.text(stats.last);
        const detail = fanRow
          ? fan.mode === "state"
            ? latest?.fanState === "running"
              ? "On · this laptop does not report a speed"
              : "No sensor"
            : "min " +
              (fan.mode === "rpm"
                ? Math.round(stats.min) + " RPM"
                : channel.text(stats.min)) +
              " · max " +
              (fan.mode === "rpm"
                ? Math.round(stats.max) + " RPM"
                : channel.text(stats.max))
          : stats.last === null
            ? "No sensor"
            : channel.aside && latest && channel.aside(latest)
              ? channel.aside(latest)
              : "min " +
                channel.text(stats.min) +
                " · max " +
                channel.text(stats.max);
        return (
          <div
            className="hw-row"
            key={channel.key}
            style={{ "--trace": channel.color } as CSSProperties}
          >
            <div className="hw-label">
              <span>{channel.label}</span>
              <strong>{headline}</strong>
              <small>{detail}</small>
            </div>
            <div className="hw-plot">
              {fanRow && fan.mode === "state" ? (
                <p className="hw-empty">
                  {latest?.fanState === "running"
                    ? "Cooling is on. Windows is not publishing a fan speed for this laptop."
                    : "No fan speed is available from this PC."}
                </p>
              ) : (
                <svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d={trace(series, stats.scale)}
                    fill="none"
                    stroke={channel.color}
                    strokeWidth="1.6"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
