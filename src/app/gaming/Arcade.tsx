import { useEffect, useRef, useState } from "react";
import type { Game } from "@/lib/game-library";
import { cover } from "./Artwork";

const styles = {
  neon: { color: "#ff5dc6", item: "barriers", vehicle: "car" },
  solar: { color: "#ffbd69", item: "asteroids", vehicle: "ship" },
  polar: { color: "#8eefff", item: "trees", vehicle: "skier" },
} as const;

export function Arcade({ game }: { game: Game }) {
  const skin = styles[game.id as keyof typeof styles];
  const [state, setState] = useState<"start" | "running" | "paused" | "lost">(
    "start",
  );
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const storage = "cm:arcade:" + game.id;
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef({ lane: 1, x: 1, distance: 0, gate: 1, points: 0 });
  function start() {
    if (state !== "paused") {
      run.current = {
        lane: 1,
        x: 1,
        distance: 0,
        gate: Math.floor(Math.random() * 3),
        points: 0,
      };
      setScore(0);
    }
    setState("running");
  }
  function shift(by: number) {
    const r = run.current;
    r.lane = Math.min(2, Math.max(0, r.lane + by));
  }
  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(storage)) || 0);
    } catch {}
  }, [storage]);
  useEffect(() => {
    if (state !== "running") return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      prev = 0;
    function press(e: KeyboardEvent) {
      if (e.key === " " || e.key === "p") {
        e.preventDefault();
        setState("paused");
      }
      if (e.repeat) return;
      if (["ArrowLeft", "a", "ArrowRight", "d"].includes(e.key)) {
        e.preventDefault();
        shift(["ArrowLeft", "a"].includes(e.key) ? -1 : 1);
      }
    }
    const pause = () => setState("paused");
    const c = ctx;
    function paint(t: number) {
      const dt = prev ? Math.min(0.05, (t - prev) / 1000) : 0;
      prev = t;
      const r = run.current;
      r.x += (r.lane - r.x) * (1 - Math.exp(-23 * dt));
      const before = r.distance;
      r.distance += dt * Math.min(1.65, 0.68 + r.points * 0.045);
      if (before < 0.85 && r.distance >= 0.85) {
        if (Math.abs(r.x - r.gate) < 0.46) {
          setState("lost");
          setBest((old) => Math.max(old, r.points));
          try {
            if (r.points > Number(localStorage.getItem(storage) || 0))
              localStorage.setItem(storage, String(r.points));
          } catch {}
          return;
        }
        setScore(++r.points);
      }
      if (r.distance > 1) {
        r.distance -= 1;
        r.gate = Math.floor(Math.random() * 3);
      }
      c.clearRect(0, 0, 600, 610);
      const x = (lane: number, pos: number) =>
        300 + (lane - 1) * (77 + pos * 109);
      const y = (p: number) => 55 + 495 * p;
      for (const lane of [-0.5, 0.5, 1.5, 2.5]) {
        c.strokeStyle =
          lane === -0.5 || lane === 2.5 ? skin.color : "#ffffff48";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x(lane, 0), y(0));
        c.lineTo(x(lane, 1.12), y(1.12));
        c.stroke();
      }
      function draw(path: string, fill: string) {
        c.fillStyle = fill;
        c.fill(new Path2D(path));
      }
      c.save();
      c.translate(x(r.gate, r.distance), y(r.distance));
      const scale = 0.52 + r.distance * 0.62;
      c.scale(scale, scale);
      if (skin.vehicle === "car") {
        c.fillStyle = "#ff433c";
        c.fillRect(-49, -17, 98, 34);
        for (let i = -45; i < 38; i += 31) {
          c.fillStyle = "#fff";
          c.fillRect(i, -10, 20, 9);
        }
      } else if (skin.vehicle === "ship") {
        c.rotate(t / 700);
        draw("M-33 -21 L-9 -42 24 -32 41 3 21 31 -18 38 -43 5Z", "#ba8270");
        draw("M-33 -21 L-9 -42 24 -32 5 0 -18 5Z", "#ffc897");
      } else {
        c.fillStyle = "#502a1a";
        c.fillRect(-7, -23, 14, 43);
        draw("M0 -70L-38 1H38Z", "#057161");
        draw("M0 -72L-24 -28H24Z", "white");
      }
      c.restore();
      c.save();
      c.translate(x(r.x, 0.85), y(0.85));
      c.shadowColor = skin.color;
      c.shadowBlur = 22;
      if (skin.vehicle === "car") {
        draw("M-38 32V-9L-28 -36H28L38 -9V32Z", skin.color);
        c.fillStyle = "#0d1827";
        c.fillRect(-25, -22, 50, 16);
        c.fillStyle = "white";
        c.fillRect(-32, 14, 64, 6);
      } else if (skin.vehicle === "ship") {
        draw("M0 -49L40 35 0 20 -40 35Z", "white");
        draw("M0 -14L12 22 0 56 -12 22Z", skin.color);
      } else {
        c.fillStyle = skin.color;
        c.fillRect(-20, -35, 9, 83);
        c.fillRect(11, -35, 9, 83);
        c.fillStyle = "#f69016";
        c.fillRect(-24, -15, 48, 42);
        c.fillStyle = "white";
        c.beginPath();
        c.arc(0, -18, 17, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      frame = requestAnimationFrame(paint);
    }
    window.addEventListener("keydown", press);
    window.addEventListener("blur", pause);
    frame = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press);
      window.removeEventListener("blur", pause);
    };
  }, [state, skin, storage]);
  return (
    <>
      <div className="deck-modal-head">
        <span>Score {score}</span>
        <span>Best {best}</span>
      </div>
      <div
        style={{
          ...cover(game.theme),
          backgroundSize: "cover",
          backgroundPosition: "70% center",
          display: "grid",
          placeItems: "center",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <canvas
          ref={canvas}
          className="arcade-view"
          width={600}
          height={610}
          aria-label={"Dodge " + skin.item}
        />
        {state !== "running" && (
          <button
            className="deck-primary"
            style={{ gridArea: "1/1" }}
            onClick={start}
          >
            {state === "lost"
              ? "Play again"
              : state === "paused"
                ? "Resume"
                : "Start run"}
          </button>
        )}
      </div>
      <p>
        Dodge the {skin.item}. Use A and D, the arrow keys or the buttons below.
      </p>
      {state === "running" && (
        <div
          style={{ display: "flex", justifyContent: "space-between", gap: 4 }}
        >
          {["Left", "Pause", "Right"].map((t, i) => (
            <button
              className="deck-secondary"
              style={{ padding: "0 13px" }}
              key={t}
              onClick={() => (i === 1 ? setState("paused") : shift(i - 1))}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
