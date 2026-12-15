import { memo } from "react";
import { CircuitScene } from "./CircuitScene";
import type { Theme } from "@/lib/game-library";

const stars = Array.from({ length: 90 }, (_, i) => (
  <circle
    key={i}
    cx={(i * 347) % 960}
    cy={(i * i * 9 + 19 * i) % 322}
    r={i % 9 === 0 ? 1.7 : 0.7}
    fill="white"
    opacity={i % 3 === 0 ? 0.85 : 0.48}
  />
));

function Pagoda({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
      <path d="M-3 0L0 -48 3 0Z" fill="#211426" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={"translate(0 " + i * 32 + ") scale(" + (1 + i * 0.16) + " 1)"}>
          <path fill="#201424" d="M-28 15h56v30h-56z" />
          <path fill="#fda873" d="M-22 22h7v8h-7zm11 0h7v8h-7zm15 0h7v8H4zm11 0h7v8h-7z" />
          <path
            d="M-54 8Q-38 20-7 0L0-6 7 0Q38 20 54 8Q49 21 29 21H-29Q-49 21-54 8Z"
            fill="#100e1a"
            stroke="#502337"
          />
          <path d="M-53 9Q-38 20-7 0M7 0Q38 20 53 9" stroke="#ef895e" fill="none" strokeWidth="1.6" />
        </g>
      ))}
      <path d="M-49 170h98v60h-98z" fill="#160f1c" />
    </g>
  );
}

function MoonPass() {
  return (
    <>
      <defs>
        <linearGradient id="pass-sky" x2="0" y2="1">
          <stop stopColor="#260e28" />
          <stop offset=".48" stopColor="#b43148" />
          <stop offset=".82" stopColor="#ffad77" />
          <stop offset="1" stopColor="#502141" />
        </linearGradient>
        <radialGradient id="pass-glow">
          <stop stopColor="#ffb57e" />
          <stop offset="1" stopColor="#fa4926" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="moon-gold" x2="0" y2="1">
          <stop stopColor="#fff3ce" />
          <stop offset="1" stopColor="#ff9365" />
        </linearGradient>
      </defs>
      <rect width="960" height="360" fill="url(#pass-sky)" />
      <circle cx="578" cy="140" r="320" fill="url(#pass-glow)" />
      <circle className="world-moon" cx="578" cy="140" r="112" fill="url(#moon-gold)" />
      <circle cx="578" cy="140" r="121" fill="none" stroke="#ffd59d" strokeOpacity=".42" />
      <g className="world-clouds" fill="#ffd3a9" opacity=".35">
        <path d="M259 109l172-13 72 8 98 1-127 6zm340-31 125-8 80 12zm-14 85 119-21 76 8 151 15zM348 199l82-18 138 16z" />
      </g>
      <path
        fill="#9e384d"
        d="M0 250V96L210 91l105 98 104-49 77 71 65-19 70 45 96-88 38 3 47-58 47 32L960 42v318H0Z"
      />
      <path
        fill="#68243b"
        d="M0 248l193-107 87 81 51-53 69 39 62-11 88 72 81-31 72-47 51 30 93-79 113-36v254H0Z"
      />
      <Pagoda x={403} y={151} s={0.58} />
      <Pagoda x={739} y={102} s={0.86} />
      <path fill="#37182a" d="M0 221l168 13 80 51 91-54 102 9 51 37 69 14 71-22 77-28 126 9 125-99v209H0Z" />
      <g className="world-clouds" fill="#ff9276" opacity=".36">
        <path d="M259 302q104-70 227-25t179 14l167-17-167 42zm-9-47 122 7 82-12z" />
      </g>
      <g fill="#110e1a">
        <path d="M0 256l216-27 143 87 98-18 45 12 149-15 107 17 143-38 59-45v131H0Z" />
        <path d="M960 0H775l39 14-30 21-59 6-23-12 17 18 41-1-64 29 76-20 58-32 28 5-24 24 49-20 77 7zM960 5l-66 68-7 48-48 53 62-46 10-43 49-38Z" />
        <path d="M512 294l155-2v7H512zm8-27h5v31h-5zm45 0h5v31h-5zm44 0h5v31h-5zm45 0h5v31h-5zm-151 4h170v4H503z" />
        <path d="M218 35l154 44 60-11-37 20 65 28-84-23-38 14 18-19-138-21z" />
      </g>
      <g fill="#39162a">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            transform={
              "translate(" +
              (477 + i * 25) +
              " " +
              (119 - 14 * Math.sin(i * 0.8)) +
              ") scale(" +
              (1 - i * 0.1) +
              ")"
            }
            d="M-14-5Q-3-4 0 2 6-6 17-7 5-2 0 7Z"
          />
        ))}
      </g>
      {[
        [332, 80],
        [823, 26],
        [898, 68],
      ].map(([x, y], i) => (
        <g key={i} transform={"translate(" + x + " " + y + ")"}>
          <g className="world-lantern" style={{ animationDelay: -i * 1.1 + "s" }}>
            <path d="M0 0v46M0 79v13" stroke="#311321" strokeWidth="2" />
            <circle r="62" cy="61" fill="url(#pass-glow)" />
            <ellipse rx="13" ry="18" cy="61" fill="#ff462c" stroke="#ffc079" />
            <ellipse rx="6" ry="17" cy="61" fill="#ffbd58" />
            <path d="M-8 44h16M-8 78h16" stroke="#2e1222" strokeWidth="5" />
          </g>
        </g>
      ))}
      {Array.from({ length: 21 }, (_, i) => (
        <path
          className="world-petal"
          key={i}
          d={"M" + (((i * 83) % 720) + 240) + " " + ((i * 47) % 340) + "q6-9 12-4-4 8-12 4"}
          fill={i % 3 ? "#ff927b" : "#ff4054"}
          style={{ animationDuration: 5 + (i % 5) + "s", animationDelay: -i * 1.3 + "s" }}
        />
      ))}
    </>
  );
}

function Polar() {
  return (
    <>
      <defs>
        <linearGradient id="ice-sky" x2="0" y2="1">
          <stop stopColor="#081c42" />
          <stop offset=".67" stopColor="#118ba4" />
          <stop offset="1" stopColor="#c6fffb" />
        </linearGradient>
        <linearGradient id="aurora" x2=".25" y2="1">
          <stop stopColor="#51e2ff" stopOpacity="0" />
          <stop offset=".68" stopColor="#48ffd1" stopOpacity=".4" />
          <stop offset="1" stopColor="#b3ffe4" />
        </linearGradient>
      </defs>
      <rect width="960" height="360" fill="url(#ice-sky)" />
      {stars}
      <g className="world-aurora" fill="url(#aurora)">
        <path d="M120-80H1000v94Q790 161 682 91T413 145L120 74Z" />
        <path opacity=".5" d="M180-150H1120V65Q840 191 662 119T422 192Z" />
      </g>
      <circle cx="667" cy="94" r="42" fill="#e2fff9" />
      <path d="M0 253l280-104 95 71 145-117 76 104 75-54 65 38 80-71 144 127v113H0Z" fill="#66b4cb" />
      <path
        d="M0 332l306-145 53 29 147-143 72 79 36 7 63 67 107-102 29 29 59-62 88 63v206H0Z"
        fill="#12416b"
      />
      <path
        d="M359 216L506 73l72 79 36 7 63 67-73-40-1 25-81-79 34 91-60-66-47 44 30-66-61 62 8-26zM677 226l107-102 29 29 59-62 88 63-73-31 7 44-34-33-85 69 13-54z"
        fill="#d1faff"
      />
      <path d="M0 302Q282 217 440 255T960 211v149H0Z" fill="#338aaa" />
      <path d="M0 258Q380 230 630 275T960 258v102H0Z" fill="#a2def0" />
      <path d="M0 335Q428 295 523 273T756 284Q535 268 614 289T921 360H0Z" fill="#387aa6" />
      <g transform="translate(638 229)">
        <path d="M-38 15L0-19 43 15V48H-38Z" fill="#0d2842" />
        <path d="M-51 20L0-27 52 20" fill="none" stroke="#cbfcff" strokeWidth="9" />
        <path fill="#ffbc73" d="M-27 19h13v17h-13zm41 0h13v17H14zM-4 5h8v9h-8z" />
      </g>
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d="M0-105l-19 47 9-5-17 36 13-5-21 32h70L15-32l12 5L10-63l10 5Z"
          fill="#05243e"
          transform={
            "translate(" +
            (i < 11 ? 200 + i * 25 : 740 + (i - 11) * 22) +
            " " +
            (285 + ((i * 17) % 83)) +
            ") scale(" +
            (0.65 + ((i * 7) % 13) / 10) +
            ")"
          }
        />
      ))}
      <g className="world-snow">
        {stars}
        <g transform="translate(20 -120)">{stars}</g>
      </g>
    </>
  );
}

function Solar() {
  return (
    <>
      <defs>
        <radialGradient id="planet-halo">
          <stop offset=".55" stopColor="#ffe5b3" />
          <stop offset=".64" stopColor="#ff8c25" />
          <stop offset="1" stopColor="#702b53" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="planet-disc" x2=".35" y2="1">
          <stop stopColor="#fff1b3" />
          <stop offset=".18" stopColor="#ff944c" />
          <stop offset=".65" stopColor="#ae3965" />
          <stop offset="1" stopColor="#301339" />
        </linearGradient>
        <clipPath id="disc-mask">
          <circle cx="641" cy="154" r="124" />
        </clipPath>
      </defs>
      <rect width="960" height="360" fill="#180e2f" />
      {stars}
      <circle cx="641" cy="154" r="204" fill="url(#planet-halo)" />
      <g transform="rotate(-17 641 154)">
        <ellipse cx="641" cy="154" rx="254" ry="42" fill="none" stroke="#b64b5e" strokeWidth="13" />
        <circle cx="641" cy="154" r="124" fill="url(#planet-disc)" />
        <g clipPath="url(#disc-mask)" opacity=".35">
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={"M480 " + (i * 20 + 35) + "q142 38 333-3"}
              stroke={i % 2 ? "#73104f" : "#ffc375"}
              fill="none"
              strokeWidth={2 + (i % 4) * 4}
            />
          ))}
        </g>
        <path d="M378 154a263 50 0 0 0 526 0" fill="none" stroke="#ffc880" strokeWidth="10" />
        <path d="M350 154a291 60 0 0 0 582 0" fill="none" stroke="#fa7f60" strokeWidth="3" />
        <ellipse cx="641" cy="154" rx="310" ry="72" fill="none" stroke="#fbaf85" strokeOpacity=".45" />
      </g>
      <circle cx="814" cy="239" r="44" fill="#422044" stroke="#fe9450" strokeWidth="2" />
      <path d="M120 390Q360 238 700 360H120Z" fill="#35143c" stroke="#f99049" strokeWidth="4" />
      <g className="world-ship">
        <path d="M456 291l128-56 48-2-59 30z" fill="#ff6447" />
        <path d="M520 269l85-36 21 1-37 20z" fill="#fff398" />
        <path
          d="M570 230l39-5 92-54-20 37 77-19-87 50-78 37 20-27-37 6z"
          fill="#ffe3ba"
          stroke="#351f42"
          strokeWidth="3"
        />
        <path d="M591 239l167-50-87 50-78 37 30-33-38 8z" fill="#473054" />
        <path d="M630 225l39-17 19 1-26 11z" fill="#191431" />
      </g>
    </>
  );
}

export const WorldArt = memo(function WorldArt({ theme }: { theme: Theme }) {
  if (theme === "neon") return <CircuitScene />;
  return (
    <svg
      aria-hidden="true"
      className="circuit-scene"
      viewBox="0 0 960 360"
      preserveAspectRatio="xMidYMid slice"
    >
      {theme === "moon" ? <MoonPass /> : theme === "polar" ? <Polar /> : <Solar />}
    </svg>
  );
});
