// Local only. Select a registered game explicitly in the UI to send a launch request.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import path from "node:path";
process.env.NODE_ENV = "production";
process.env.GAMING_LAB_LOCAL = "1";
const { default: next } = await import("next");
const hostname = "127.0.0.1",
  port = 3210;
const host = hostname + ":" + port;
const url = "http://" + host + "/gaming";
const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer((request, response) => {
  const site = request.headers["sec-fetch-site"];
  if (
    request.headers.host !== host ||
    !request.url?.startsWith("/") ||
    request.url.startsWith("//") ||
    (site &&
      !["none", "same-origin"].includes(site) &&
      !(
        request.method === "GET" &&
        request.headers["sec-fetch-mode"] === "navigate" &&
        request.url.split("?")[0] === "/gaming"
      ))
  ) {
    response.writeHead(403);
    response.end("Local Gaming Lab only.");
    return;
  }
  response.setHeader("X-Frame-Options", "DENY");
  handle(request, response).catch(() => {
    response.statusCode = 500;
    response.end("Gaming Lab could not load.");
  });
});
server.on("error", (err) => {
  console.error("Could not start the local library.", err.code);
  process.exit(1);
});
server.listen(port, hostname, async () => {
  console.log("Gaming Lab   " + url + "   (Ctrl+C to stop)");
  if (process.argv.includes("--check")) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
      console.log(
        "Gaming page",
        response.status,
        (await response.text()).includes("deck-hero"),
      );
      if (!response.ok) process.exitCode = 1;
      const games = await fetch("http://" + host + "/api/gaming/library", {
        headers: { "X-Gaming-Lab": "1", "Sec-Fetch-Site": "same-origin" },
        signal: AbortSignal.timeout(18000),
      });
      const result = await games.json();
      console.log(
        "Library scan",
        games.status,
        result.items?.length ?? 0,
        result.warning || result.error || "OK",
      );
      if (
        !games.ok ||
        result.warning ||
        result.items?.some((item) => item.id === "pbz" && item.ready)
      )
        process.exitCode = 1;
    } catch (e) {
      console.error(e.message);
      process.exitCode = 1;
    } finally {
      server.close();
      await app.close();
      return;
    }
  }
  if (process.platform === "win32" && !process.argv.includes("--no-open")) {
    const browser = spawn(
      path.join(process.env.SystemRoot || "C:\\Windows", "explorer.exe"),
      [url],
      { stdio: "ignore", detached: true },
    );
    browser.on("error", () => console.log("Open " + url + " in your browser."));
    browser.unref();
  }
});
process.on("SIGINT", async () => {
  server.close();
  await app.close();
});
