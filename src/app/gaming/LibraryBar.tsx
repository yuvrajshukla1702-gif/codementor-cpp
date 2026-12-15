"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  games,
  readProfiles,
  makeProfile,
  themes,
  type Game,
  type Theme,
} from "@/lib/game-library";
import type { Scan } from "@/lib/pc-library";
import { Icon } from "@/components/ui/icons";
import { Atmosphere, artwork, cover, Mark, photoStore } from "./Artwork";
import { Arcade } from "./Arcade";
import { GameMode } from "./GameMode";

const metadata: Record<string, string[]> = {
  pbz: ["Action RPG", "Single player"],
  roblox: ["Sandbox", "Multiplayer"],
  neon: ["Racing", "Arcade"],
  polar: ["Skiing", "Arcade"],
  solar: ["Space flight", "Arcade"],
};
const names = [
  "Crimson dusk",
  "Neon streets",
  "Northern lights",
  "Solar orbit",
  "Sky islands",
];
const profileKey = "cm:game-library:v1";
const deviceHeaders = { "X-Gaming-Lab": "1" };
type Modal = "add" | "manage" | "search" | "pc" | "arcade" | "scan" | "";
function list(value: string | null): string[] {
  try {
    const data = JSON.parse(value || "[]");
    return Array.isArray(data) ? data.filter((i) => typeof i === "string") : [];
  } catch {
    return [];
  }
}
function Heart({ on }: { on: boolean }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill={on ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        d="M12 21 3.5 12C-2 5 7 0 12 6c5-6 14 0 8.5 6Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Popup({
  close,
  children,
  label,
  wide,
}: {
  close: () => void;
  children: ReactNode;
  label: string;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal?.();
    return () => dialog.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "deck-modal deck-stage" : "deck-modal"}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="deck-modal-head">
          <h2>{label}</h2>
          <button className="deck-icon" aria-label="Close" onClick={close}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function LibraryBar({
  children,
}: {
  children: (game: Game, active: boolean) => ReactNode;
}) {
  const [custom, setCustom] = useState<Game[]>([]);
  const [current, setCurrent] = useState("pbz");
  const [visited, setVisited] = useState(["pbz"]);
  const [paused, setPaused] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("All");
  const [panel, setPanel] = useState(false);
  const [modal, setModal] = useState<Modal>("");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState<Theme>("moon");
  const [error, setError] = useState("");
  const [pc, setPc] = useState<Scan>({ items: [] });
  const [device, setDevice] = useState<
    "web" | "scanning" | "local" | "offline"
  >("web");
  const [launching, setLaunching] = useState(false);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [removed, setRemoved] = useState<Game | null>(null);
  const [prior, setPrior] = useState<Game | null>(null);
  const [entrance, setEntrance] = useState({ n: 0, launch: true });
  const [entering, setEntering] = useState(false);
  const [ready, setReady] = useState(false);
  const urls = useRef(new Map<string, string>());
  const strip = useRef<HTMLDivElement>(null);
  const scanId = useRef(0);

  const scanned: Game[] = pc.items
    .filter((g) => g.id.startsWith("steam-"))
    .map((g, i) => ({
      id: g.id,
      title: g.title,
      theme: themes[i % themes.length],
      subtitle: "Steam",
    }));
  const library = [...games, ...scanned, ...custom];
  const active = library.find((g) => g.id === current) ?? games[0];
  const star = favorites.includes(active.id);
  const isPc = (id: string) =>
    id === "pbz" || id === "roblox" || id.startsWith("steam-");
  const isArcade = (id: string) => ["neon", "solar", "polar"].includes(id);
  const found = pc.items.find((item) => item.id === active.id);
  const visible = library.filter(
    (g) =>
      filter === "All" ||
      (filter === "Favorites"
        ? favorites.includes(g.id)
        : filter === "Arcade"
          ? isArcade(g.id)
          : pc.items.some((item) => item.id === g.id)),
  );
  const thumbIds = visible.map((g) => g.id).join("|");
  const titleInfo = metadata[active.id] || [active.subtitle];
  const local = device === "local";
  const blocked = active.id === "pbz";
  const isCustom = active.id.startsWith("user-");
  function save(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      setNotice("Storage unavailable. Changes last until reload.");
    }
  }
  function replay(launch: boolean) {
    setEntrance((e) => ({ n: e.n + 1, launch }));
    setEntering(launch);
  }
  function choose(id: string) {
    if (id !== active.id) {
      setPrior(active);
      replay(true);
    }
    setVisited((v) => (v.includes(id) ? v : [...v, id]));
    setCurrent(id);
    setNotice("");
    save("cm:last-game", id);
  }
  function viewTools(tools: boolean) {
    setPanel(tools);
    window.scrollTo(0, 0);
  }
  async function scan(last?: string) {
    const ticket = ++scanId.current;
    setDevice("scanning");
    try {
      const r = await fetch("/api/gaming/library", {
        headers: deviceHeaders,
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      const data: Scan = await r.json();
      if (ticket !== scanId.current) return;
      setPc(data);
      setDevice("local");
      if (last && data.items.some((g) => g.id === last)) choose(last);
    } catch {
      if (ticket === scanId.current) {
        setPc({ items: [] });
        setDevice("offline");
      }
    }
  }

  useEffect(() => {
    let last = "";
    try {
      const profiles = readProfiles(localStorage.getItem(profileKey));
      setCustom(profiles);
      const request = new URLSearchParams(location.search).get("game");
      last = request || localStorage.getItem("cm:last-game") || "";
      if ([...games, ...profiles].some((g) => g.id === last)) {
        setCurrent(last);
        setVisited([last]);
      }
      setFavorites(list(localStorage.getItem("cm:favorites")));
      setPaused(localStorage.getItem("cm:motion-paused") === "yes");
    } catch {
      setNotice("Storage unavailable. Changes last until reload.");
    }
    if (
      !document.querySelector("meta[name=cm-static]") &&
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)
    )
      void scan(last.startsWith("steam-") ? last : undefined);
    setReady(true);
    const cache = urls.current;
    return () => {
      scanId.current++;
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);
  const photoIds = library.map((g) => g.id).join("|");
  useEffect(() => {
    if (!ready || typeof indexedDB === "undefined") return;
    let done = false;
    for (const id of photoIds.split("|")) {
      if (urls.current.has(id)) continue;
      void photoStore(id)
        .then((blob) => {
          if (
            done ||
            !blob ||
            urls.current.has(id) ||
            !["image/webp", "image/jpeg", "image/png"].includes(blob.type)
          )
            return;
          const url = URL.createObjectURL(blob);
          urls.current.set(id, url);
          setPhotos((p) => ({ ...p, [id]: url }));
        })
        .catch(() => {});
    }
    return () => {
      done = true;
    };
  }, [ready, photoIds]);
  useEffect(() => {
    if (!panel)
      strip.current
        ?.querySelector("[aria-pressed=true]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current, panel, thumbIds]);
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 1200);
    return () => window.clearTimeout(timer);
  }, [entering, entrance.n]);

  function open(next: Modal) {
    setError("");
    setQuery("");
    setTitle(next === "manage" ? active.title : "");
    setTheme(next === "manage" ? active.theme : "moon");
    setModal(next);
  }
  function filterBy(key: string) {
    if (key === "Installed" && !local) {
      open("scan");
      return;
    }
    setFilter(key);
    const match = (g: Game) =>
      key === "All" ||
      (key === "Favorites"
        ? favorites.includes(g.id)
        : key === "Installed"
          ? pc.items.some((x) => x.id === g.id)
          : isArcade(g.id));
    const first = library.find(match);
    if (first && !match(active)) choose(first.id);
  }
  function favorite() {
    const next = star
      ? favorites.filter((id) => id !== active.id)
      : [...favorites, active.id];
    setFavorites(next);
    save("cm:favorites", JSON.stringify(next));
    if (filter === "Favorites" && star) {
      const remaining = library.find((g) => next.includes(g.id));
      if (remaining) choose(remaining.id);
      else setFilter("All");
    }
  }
  function updateProfiles(next: Game[]) {
    setCustom(next);
    save(profileKey, JSON.stringify(next));
  }
  async function updatePhoto(file?: File) {
    const id = active.id;
    try {
      if (file) {
        if (
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 6 * 1024 * 1024
        )
          throw Error("Choose a JPG, PNG or WebP under 6 MB.");
        const bitmap = await createImageBitmap(file);
        const huge = bitmap.width * bitmap.height > 24000000;
        bitmap.close();
        if (huge) throw Error("Use an image under 24 megapixels.");
      }
      await photoStore(id, file || null);
      const old = urls.current.get(id);
      if (old) URL.revokeObjectURL(old);
      const url = file ? URL.createObjectURL(file) : "";
      urls.current.set(id, url);
      setPhotos((p) => ({ ...p, [id]: url }));
      setError("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save this image locally.",
      );
    }
  }
  async function play() {
    if (launching) return;
    if (isArcade(active.id)) {
      replay(true);
      open("arcade");
      return;
    }
    if (isCustom) {
      viewTools(true);
      return;
    }
    if (!local || !found?.ready) {
      replay(true);
      open("pc");
      return;
    }
    replay(true);
    setLaunching(true);
    setNotice("");
    try {
      const res = await fetch("/api/gaming/library", {
        method: "POST",
        headers: { ...deviceHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ id: active.id }),
      });
      const result = await res.json();
      setNotice(
        res.ok && result.requested
          ? "Launch request sent for " + active.title + "."
          : result.error || "Could not launch. Scan again.",
      );
    } catch {
      setNotice("Launcher unavailable. Reopen the local Gaming Lab.");
    } finally {
      setLaunching(false);
    }
  }
  function move(step: number) {
    if (!visible.length) return;
    const i = visible.findIndex((g) => g.id === current);
    const next = visible[(i + step + visible.length) % visible.length];
    choose(next.id);
    strip.current
      ?.querySelectorAll<HTMLButtonElement>("button[data-world]")
      [visible.indexOf(next)]?.focus({ preventScroll: true });
  }
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (modal || panel || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
      if (e.key === "/") {
        e.preventDefault();
        open("search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  const playLabel = isCustom
    ? "Performance"
    : isArcade(active.id)
      ? "Play"
      : launching
        ? "Opening…"
        : found?.ready
          ? "Play"
          : blocked && local
            ? "Launch info"
            : local
              ? "Check install"
              : "Play on PC";
  const label =
    modal === "manage"
      ? "Manage game"
      : modal === "add"
        ? "Add game"
        : modal === "search"
          ? "Find a game"
          : modal === "arcade"
            ? active.title
            : modal === "scan"
              ? "Installed games"
              : active.title;
  const results = library.filter((g) =>
    g.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div
      className="gaming-hub console"
      data-theme={active.theme}
      data-paused={paused}
      data-entering={entering ? "true" : "false"}
      data-view={panel ? "tools" : "home"}
    >
      {ready && !paused && (
        <GameMode
          key={active.id + ":" + entrance.n}
          theme={active.theme}
          title={active.title}
          launch={entrance.launch}
        />
      )}
      <div className="deck-shell">
        <header className="deck-nav">
          <button
            className="deck-brand"
            aria-label="Gaming Lab home"
            onClick={() => {
              viewTools(false);
              replay(true);
            }}
          >
            <Mark />
            <span>Gaming Lab</span>
          </button>
          <nav aria-label="Gaming Lab">
            <button aria-pressed={!panel} onClick={() => viewTools(false)}>
              Library
            </button>
            <button aria-pressed={panel} onClick={() => viewTools(true)}>
              Performance
            </button>
          </nav>
          <div className="deck-utilities">
            <button
              className="deck-icon find-game"
              aria-label="Search games"
              title="Search games (/)"
              onClick={() => open("search")}
            >
              <Icon name="search" size={21} />
            </button>
            <button
              className="deck-icon"
              aria-label={paused ? "Resume animation" : "Pause animation"}
              title={paused ? "Resume animation" : "Pause animation"}
              onClick={() => {
                setPaused(!paused);
                save("cm:motion-paused", paused ? "no" : "yes");
              }}
            >
              <Icon name={paused ? "play" : "pause"} />
            </button>
            <Link
              href="/"
              className="deck-return"
              aria-label="Return to CodeMentor"
            >
              <Icon name="code" size={20} />
              <span>CodeMentor</span>
            </Link>
          </div>
        </header>
        {!panel && (
          <>
            <div className="deck-scenery" aria-hidden="true">
              {prior && (
                <div
                  className="deck-landscape prior-scene"
                  style={artwork(prior.id, prior.theme, photos[prior.id])}
                />
              )}
              <div
                className="deck-landscape selected-landscape"
                key={active.id + active.theme}
                onAnimationEnd={(e) => {
                  if (e.animationName === "scene-in") setPrior(null);
                }}
                style={artwork(active.id, active.theme, photos[active.id])}
              />
              <div
                className="deck-wash"
                key={active.id + ":" + entrance.n}
              />
              <Atmosphere theme={active.theme} key={active.theme} />
            </div>
            <section className="deck-hero" aria-label="Selected game">
              <div className="deck-copy" key={active.id}>
                <div className="deck-overline">
                  <Icon name="gamepad" size={21} />
                  {titleInfo.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <h1
                  aria-live="polite"
                  className={active.title.length > 20 ? "deck-long" : ""}
                >
                  {blocked ? (
                    <>
                      Phantom <br />
                      Blade Zero
                    </>
                  ) : (
                    active.title
                  )}
                </h1>
                <div className="deck-actions">
                  <button
                    className="deck-primary"
                    disabled={
                      launching || (device === "scanning" && isPc(active.id))
                    }
                    onClick={play}
                  >
                    <Icon
                      name={
                        isCustom
                          ? "chart"
                          : local && !found?.ready && isPc(active.id)
                            ? "info"
                            : "play"
                      }
                      size={20}
                    />
                    {device === "scanning" && isPc(active.id)
                      ? "Checking…"
                      : playLabel}
                  </button>
                  <button
                    className="deck-secondary manage-game"
                    onClick={() => open("manage")}
                  >
                    <Icon name="sliders" size={19} />
                    Manage
                  </button>
                  <button
                    className="deck-icon fave"
                    aria-pressed={star}
                    aria-label={
                      star ? "Remove from favorites" : "Add to favorites"
                    }
                    onClick={favorite}
                  >
                    <Heart on={star} />
                  </button>
                </div>
                {local && found && (
                  <p className="deck-status">
                    {found.ready
                      ? "Installed · " +
                        (active.id === "roblox" ? "Microsoft Store" : "Steam")
                      : "Folder detected · Unverified build"}
                  </p>
                )}
              </div>
            </section>
            {notice && (
              <aside className="deck-note" role="status">
                {notice}
                <button onClick={() => setNotice("")} aria-label="Dismiss">
                  <Icon name="x" />
                </button>
              </aside>
            )}
            {removed && (
              <aside className="deck-note">
                Profile removed.{" "}
                <button
                  onClick={() => {
                    if (
                      library.some(
                        (g) =>
                          g.title.toLowerCase() === removed.title.toLowerCase(),
                      )
                    )
                      return setNotice("That title is already in use.");
                    updateProfiles([...custom, removed]);
                    choose(removed.id);
                    setRemoved(null);
                  }}
                >
                  Undo
                </button>
                <button
                  aria-label="Dismiss undo"
                  onClick={() => setRemoved(null)}
                >
                  <Icon name="x" />
                </button>
              </aside>
            )}
            <section className="deck-library" aria-label="Library">
              <div className="deck-row">
                <h2>
                  My games <span>{visible.length}</span>
                </h2>
                <div className="deck-filters">
                  {["All", "Installed", "Arcade", "Favorites"].map((f) => (
                    <button
                      key={f}
                      onClick={() => filterBy(f)}
                      aria-pressed={f === filter}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  className="deck-add"
                  aria-label="Add game"
                  onClick={() => open("add")}
                >
                  <span>+</span> Add game
                </button>
              </div>
              <div
                className="deck-strip"
                role="group"
                aria-label="Select a game"
                ref={strip}
              >
                {visible.map((g) => (
                  <button
                    type="button"
                    key={g.id}
                    aria-pressed={active.id === g.id}
                    data-world={g.theme}
                    onClick={() => choose(g.id)}
                    aria-label={g.title}
                  >
                    <span
                      className="deck-thumbnail"
                      style={artwork(g.id, g.theme, photos[g.id], true)}
                    />
                    {favorites.includes(g.id) && (
                      <span className="deck-heart">
                        <Heart on />
                      </span>
                    )}
                    <strong>{g.title}</strong>
                  </button>
                ))}
                {!visible.length && (
                  <div className="deck-empty">
                    {filter === "Favorites"
                      ? "Use the heart next to a game to save it here."
                      : "No installed games found."}
                    <button onClick={() => filterBy("All")}>
                      Show all games
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
        {visited
          .map((id) => library.find((g) => g.id === id))
          .map((g) => (g ? children(g, panel && active.id === g.id) : null))}
      </div>
      {modal && (
        <Popup
          close={() => setModal("")}
          label={label}
          wide={modal === "arcade"}
        >
          {modal === "search" && (
            <>
              <input
                className="input"
                placeholder="Search your library"
                aria-label="Search your library"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="deck-results">
                {results.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setFilter("All");
                      choose(g.id);
                      setModal("");
                    }}
                  >
                    <i style={artwork(g.id, g.theme, photos[g.id], true)} />
                    {g.title}
                    {active.id === g.id && <Icon name="check" />}
                  </button>
                ))}
                {!results.length && <p>No games match this search.</p>}
              </div>
            </>
          )}
          {(modal === "manage" || modal === "add") && (
            <>
              {modal === "manage" && (
                <>
                  <div
                    className="deck-detail"
                    style={artwork(active.id, active.theme, photos[active.id])}
                  />
                  <h3>{active.title}</h3>
                  <div className="deck-file">
                    <label className="deck-secondary">
                      Set wallpaper
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/png,image/webp,image/jpeg"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void updatePhoto(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {photos[active.id] && (
                      <button onClick={() => void updatePhoto()}>
                        Restore art
                      </button>
                    )}
                  </div>
                  <p>Wallpapers stay in this browser.</p>
                  <button
                    className="deck-secondary"
                    onClick={() => {
                      setModal("");
                      viewTools(true);
                    }}
                  >
                    <Icon name="chart" />
                    View performance
                  </button>
                  {isPc(active.id) && (
                    <button
                      className="deck-secondary"
                      onClick={() => open("pc")}
                    >
                      Launch settings
                    </button>
                  )}
                </>
              )}
              {(modal === "add" || isCustom) && (
                <form
                  className="deck-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      const editing = modal === "manage";
                      const g = makeProfile(
                        title,
                        theme,
                        library.filter((x) => !editing || x.id !== active.id),
                        editing ? active.id : "user-" + crypto.randomUUID(),
                      );
                      updateProfiles(
                        editing
                          ? custom.map((x) => (x.id === active.id ? g : x))
                          : [...custom, g],
                      );
                      setFilter("All");
                      choose(g.id);
                      setModal("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Could not save game.",
                      );
                    }
                  }}
                >
                  {modal === "add" && (
                    <>
                      <button
                        type="button"
                        className="deck-secondary"
                        onClick={() => open("scan")}
                      >
                        <Icon name="cpu" />
                        Find installed games
                      </button>
                      <p>
                        Or add a profile for art and performance history.
                        Profiles cannot launch programs.
                      </p>
                    </>
                  )}
                  <input
                    className="input"
                    aria-label="Game title"
                    placeholder="Game title"
                    required
                    maxLength={48}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <div className="deck-picks">
                    {themes.map((key, i) => (
                      <button
                        type="button"
                        key={key}
                        title={names[i]}
                        aria-label={names[i]}
                        aria-pressed={theme === key}
                        style={cover(key)}
                        onClick={() => setTheme(key)}
                      />
                    ))}
                  </div>
                  <button type="submit" className="deck-primary">
                    {modal === "add" ? "Add to library" : "Save profile"}
                  </button>
                  {modal === "manage" && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemoved(active);
                        updateProfiles(
                          custom.filter((x) => x.id !== active.id),
                        );
                        setFilter("All");
                        choose("pbz");
                        setModal("");
                      }}
                    >
                      Remove profile
                    </button>
                  )}
                </form>
              )}
              {error && <p role="alert">{error}</p>}
            </>
          )}
          {(modal === "pc" || modal === "scan") && (
            <>
              {modal === "pc" && blocked && (
                <p>
                  This Phantom Blade Zero build could not be verified. Launch is
                  blocked. You can still manage artwork and compare performance
                  captures.
                </p>
              )}
              {device === "scanning" ? (
                <p>Checking registered Windows games…</p>
              ) : local ? (
                <>
                  <p>
                    Gaming Lab checks the Roblox Microsoft Store app and the
                    default Steam library. Steam covers load from Steam, with
                    the theme image kept underneath if a cover is missing. Only
                    supported launchers can start a game.
                  </p>
                  {pc.warning && <p role="alert">{pc.warning}</p>}
                  {pc.items.map((item) => (
                    <button
                      className="deck-secondary"
                      key={item.id}
                      onClick={() => {
                        choose(item.id);
                        setModal("");
                        setFilter("All");
                        viewTools(false);
                      }}
                    >
                      {item.title} · {item.ready ? "Ready" : "Launch blocked"}
                    </button>
                  ))}
                  {!pc.items.length && <p>No supported installations found.</p>}
                  <button className="deck-primary" onClick={() => void scan()}>
                    Scan again
                  </button>
                </>
              ) : (
                <>
                  <h3>Open your Windows library</h3>
                  <p>
                    Run <b>Gaming-Lab.cmd</b> in the CodeMentor project on your
                    PC. The local app checks supported installations and enables
                    Play. This browser preview cannot scan your drives.
                  </p>
                  <a
                    className="deck-primary"
                    href={
                      "http://127.0.0.1:3210/gaming" +
                      (modal === "pc"
                        ? "?game=" + encodeURIComponent(active.id)
                        : "")
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open local library
                  </a>
                  <button
                    className="deck-secondary"
                    onClick={() => {
                      setModal("");
                      filterBy("Arcade");
                    }}
                  >
                    Browse browser games
                  </button>
                </>
              )}
            </>
          )}
          {modal === "arcade" && <Arcade game={active} />}
        </Popup>
      )}
    </div>
  );
}
