// No general paths, shell commands, URLs, or arguments may come from the browser.
export const robloxApp = "ROBLOXCorporation.RobloxGDK_55nm5eh3cm0pr!Game";
export type PcGame = { id: string; title: string; ready: boolean };
export type Scan = { items: PcGame[]; warning?: string };

export function allowedRequest(headers: Headers, write: boolean) {
  const host = headers.get("host") ?? "";
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):[1-9]\d{0,4}$/.test(host))
    return false;
  if (
    headers.get("x-gaming-lab") !== "1" ||
    headers.get("sec-fetch-site") !== "same-origin"
  )
    return false;
  if (
    headers.has("x-forwarded-host") &&
    headers.get("x-forwarded-host") !== host
  )
    return false;
  if (
    write &&
    (headers.get("origin") !== "http://" + host ||
      headers.get("content-type") !== "application/json")
  )
    return false;
  return true;
}
export function steamRecord(name: string, data: string) {
  const id = /^appmanifest_([1-9]\d{0,9})\.acf$/i.exec(name)?.[1];
  const first = data.split(
    /"MountedDepots"|"InstalledDepots"|"UserConfig"/i,
  )[0];
  const value = (key: string) =>
    new RegExp('^\\s*"' + key + '"\\s+"([^"\\r\\n]+)"', "im").exec(first)?.[1];
  const title = value("name")?.trim(),
    folder = value("installdir");
  if (
    !id ||
    id !== value("appid") ||
    value("StateFlags") !== "4" ||
    !title ||
    id === "228980" ||
    !folder ||
    !/^[^<>:"/\\|?*\x00-\x1f]{1,140}$/.test(folder) ||
    folder.endsWith(".") ||
    folder.endsWith(" ")
  )
    return null;
  return { id: "steam-" + id, title: title.slice(0, 80), folder };
}
export function commandFor(id: unknown, installed: PcGame[]) {
  if (typeof id !== "string" || !installed.some((g) => g.id === id && g.ready))
    return null;
  if (id === "roblox")
    return { provider: "windows", args: ["shell:AppsFolder\\" + robloxApp] };
  if (/^steam-[1-9]\d{0,9}$/.test(id))
    return { provider: "steam", args: ["-applaunch", id.slice(6)] };
  return null;
}
