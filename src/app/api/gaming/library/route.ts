import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import {
  allowedRequest,
  commandFor,
  robloxApp,
  steamRecord,
  type PcGame,
  type Scan,
} from "@/lib/pc-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const win = process.env.SystemRoot || "C:\\Windows";
const steamRoot = path.join(
  process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)",
  "Steam",
);
const steam = path.join(steamRoot, "steam.exe");
const xbox = "C:\\XboxGames\\Roblox\\Content";
const powershell = path.join(
  win,
  "System32",
  "WindowsPowerShell",
  "v1.0",
  "powershell.exe",
);
const run = promisify(execFile);
const exists = async (file: string, dir = false) =>
  stat(file).then(
    (s) => (dir ? s.isDirectory() : s.isFile()),
    () => false,
  );
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function valid(request: Request, write = false) {
  return (
    process.platform === "win32" &&
    process.env.GAMING_LAB_LOCAL === "1" &&
    allowedRequest(request.headers, write)
  );
}

async function steamGames(): Promise<PcGame[]> {
  const folder = path.join(steamRoot, "steamapps");
  const files = (await readdir(folder))
    .filter((f) => /^appmanifest_\d+\.acf$/i.test(f))
    .slice(0, 500);
  const results: PcGame[] = [];
  for (const f of files) {
    try {
      const file = path.join(folder, f);
      if ((await stat(file)).size > 1048576) continue;
      const record = steamRecord(f, await readFile(file, "utf8"));
      if (
        record &&
        (await exists(path.join(folder, "common", record.folder), true))
      )
        results.push({ id: record.id, title: record.title, ready: true });
    } catch {
      /* Skip a partial installation or inaccessible manifest. */
    }
  }
  return results;
}

async function scan(): Promise<Scan> {
  const items: PcGame[] = [];
  if (await exists("C:\\Games\\Phantom Blade Zero", true))
    items.push({ id: "pbz", title: "Phantom Blade Zero", ready: false });
  // Only fixed system paths and a fixed Store identity are used in the script.
  const check = [
    "$ErrorActionPreference='Stop'",
    "$env:PSModulePath = Join-Path $PSHOME 'Modules'",
    "Import-Module (Join-Path $PSHOME 'Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1')",
    "function SignedBy($p,$publisher){if(Test-Path -LiteralPath $p -PathType Leaf){$s=Get-AuthenticodeSignature -LiteralPath $p; return ($s.Status -eq 'Valid' -and $s.SignerCertificate.Subject -match $publisher)} return $false}",
    "if(SignedBy $env:LAB_CLIENT '(^|, )O=Valve Corp(oration)?(,|$)'){'steam'}",
    "if((Get-StartApps | Where-Object AppID -eq '" +
      robloxApp +
      "') -and (SignedBy $env:LAB_HELPER '(^|, )O=Microsoft Corporation(,|$)')){'roblox'}",
  ].join("\n");
  try {
    const { stdout } = await run(
      powershell,
      ["-NoProfile", "-NonInteractive", "-Command", check],
      {
        windowsHide: true,
        timeout: 14000,
        env: {
          ...process.env,
          LAB_CLIENT: steam,
          LAB_HELPER: path.join(xbox, "gamelaunchhelper.exe"),
        },
      },
    );
    const supported = stdout.trim().split(/\r?\n/);
    if (supported.includes("roblox"))
      items.push({ id: "roblox", title: "Roblox", ready: true });
    if (supported.includes("steam")) items.push(...(await steamGames()));
    return { items };
  } catch {
    return {
      items,
      warning:
        "Windows could not finish checking supported apps. Try scanning again.",
    };
  }
}

export async function GET(request: Request) {
  if (!valid(request))
    return json({ error: "Start the Windows launcher to scan games." }, 403);
  return json(await scan());
}
let launching = false;
export async function POST(request: Request) {
  if (!valid(request, true))
    return json({ error: "Local requests only." }, 403);
  const body = await request.json().catch(() => null);
  const id = body?.id;
  if (
    !body ||
    Object.keys(body).length !== 1 ||
    typeof id !== "string" ||
    !/^(roblox|steam-[1-9]\d{0,9})$/.test(id)
  )
    return json({ error: "This game cannot be launched." }, 400);
  if (launching) return json({ error: "A launch is in progress." }, 409);
  launching = true;
  try {
    const target = commandFor(id, (await scan()).items);
    if (!target)
      return json(
        { error: "Game unavailable. Scan your installed games again." },
        409,
      );
    const file =
      target.provider === "windows" ? path.join(win, "explorer.exe") : steam;
    await new Promise<void>((resolve, reject) => {
      const child = spawn(file, target.args, {
        shell: false,
        windowsHide: false,
        stdio: "ignore",
        detached: true,
        cwd: path.dirname(file),
        env: {
          NODE_ENV: "production",
          ...Object.fromEntries(
            Object.entries(process.env).filter(([key]) =>
              /^(SYSTEMROOT|WINDIR|USERPROFILE|PROGRAMFILES(\(X86\))?|PROGRAMDATA|APPDATA|LOCALAPPDATA|TEMP|TMP|HOMEDRIVE|HOMEPATH|USERNAME|SYSTEMDRIVE|PATH|COMSPEC)$/i.test(
                key,
              ),
            ),
          ),
        },
      });
      child.once("error", reject);
      child.once("spawn", () => {
        child.unref();
        resolve();
      });
    });
    return json({ requested: true });
  } catch {
    return json({ error: "Windows could not open the launcher." }, 500);
  } finally {
    launching = false;
  }
}
