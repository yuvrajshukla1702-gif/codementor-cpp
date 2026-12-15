import type { Theme } from "@/lib/game-library";

const lines: Record<Theme, string> = {
  moon: "Blade drawn",
  neon: "Night circuit",
  polar: "Whiteout",
  solar: "Solar burn",
  blocks: "World load",
};

export function GameMode({
  theme,
  title,
  launch,
}: {
  theme: Theme;
  title: string;
  launch: boolean;
}) {
  return (
    <div
      className={"game-mode mode-" + theme}
      data-launch={launch ? "yes" : "no"}
      aria-hidden="true"
    >
      <i className="mode-veil" />
      {theme === "moon" && (
        <>
          <i className="slash" />
          <i className="slash echo" />
          <i className="petal" />
          <i className="petal late" />
        </>
      )}
      {theme === "neon" && (
        <>
          <i className="scan" />
          <i className="slice" />
          <i className="slice b" />
          <i className="slice c" />
        </>
      )}
      {theme === "polar" && (
        <>
          <i className="aurora" />
          <i className="aurora second" />
          <i className="flake a" />
          <i className="flake b" />
          <i className="flake c" />
          <i className="flake d" />
          <i className="flake e" />
        </>
      )}
      {theme === "solar" && (
        <>
          <i className="flare" />
          <i className="orbit" />
          <i className="orbit inner" />
        </>
      )}
      {theme === "blocks" && (
        <span className="cubes">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      )}
      <strong>
        <em>{lines[theme]}</em>
        {launch ? title : lines[theme]}
      </strong>
    </div>
  );
}
