import { useState } from "react";
import { makeProfile, themes, type Game, type Theme } from "@/lib/game-library";
import { Icon } from "@/components/ui/icons";

export function LibraryBar({
  games,
  selected,
  choose,
  add,
}: {
  games: Game[];
  selected: string;
  choose: (id: string) => void;
  add: (game: Game) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState<Theme>("moon");
  const [error, setError] = useState("");
  return (
    <div className="world-library">
      <div className="world-row">
        <h1>
          <Icon name="gamepad" size={25} /> Gaming Lab
        </h1>
        <button className="btn btn-sm" aria-expanded={creating} onClick={() => setCreating(!creating)}>
          {creating ? "Cancel" : "+ Add game"}
        </button>
      </div>
      {creating && (
        <form
          className="world-new"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const game = makeProfile(title, theme, games, "user-" + crypto.randomUUID());
              add(game);
              setCreating(false);
              setTitle("");
              setError("");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not create a profile.");
            }
          }}
        >
          <input
            className="input"
            aria-label="Game title"
            required
            placeholder="Game title"
            maxLength={48}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="input"
            aria-label="Game background"
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
          >
            {themes.map((key, i) => (
              <option key={key} value={key}>
                {["Moonlit pass", "Midnight racing", "Northern lights", "Orbital flight"][i]}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary">
            Add to library
          </button>
          <small>Creates a themed profile. No game installation or launch.</small>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      <div className="world-list" role="group" aria-label="Select a game">
        {games.map((game) => (
          <button
            type="button"
            key={game.id}
            aria-pressed={selected === game.id}
            data-world={game.theme}
            onClick={(e) => {
              choose(game.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
          >
            <span className="world-badge">
              <svg
                width="34"
                height="34"
                viewBox="0 0 36 36"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {game.theme === "moon" && (
                  <>
                    <circle cx="18" cy="12" r="8" fill="currentColor" stroke="none" />
                    <path d="M3 30l11-14 5 6 4-5 10 13H3Z" fill="#2b101c" />
                    <path d="M13 29l5-5 5 5" />
                  </>
                )}
                {game.theme === "neon" && (
                  <>
                    <path d="M5 24h26l-2-9-5-6H12l-5 6zM7 15h22M8 20h5m10 0h5M8 24v4m20-4v4" />
                  </>
                )}
                {game.theme === "polar" && <path d="M2 29L15 6l8 14 4-7 7 16H2Zm7-12 6-1 5 3" />}
                {game.theme === "solar" && (
                  <>
                    <circle cx="18" cy="18" r="11" />
                    <ellipse cx="18" cy="18" rx="17" ry="4" transform="rotate(-32 18 18)" />
                  </>
                )}
              </svg>
            </span>
            <span>
              {game.title}
              <small>{game.subtitle}</small>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
