import fs from "node:fs";
import * as es from "esbuild";
import path from "node:path";
const __dirname = import.meta.dirname;
process.chdir(path.resolve(__dirname, "../.."));
const out = ".next/preview/";
fs.mkdirSync(out, { recursive: true });
fs.cpSync("public/games",out+"games",{recursive:true});
const styles = fs
  .readdirSync(".next/static/css")
  .filter((name) => name.endsWith(".css"))
  .map((name) => fs.readFileSync(".next/static/css/" + name, "utf8"));
if (!styles.some((s) => s.includes("world-session")))
  throw Error("Run npm run build before generating the preview.");
const css =
  styles
    .sort((a, b) => Number(a.includes("world-session")) - Number(b.includes("world-session")))
    .join("\n")
    .replace(/@font-face\s*\{[^}]*\}/g, "") +
  ':root{--font-display:"Segoe UI",system-ui;--font-body:"Segoe UI",system-ui;--font-mono:Consolas,monospace;--font-serif:Georgia,serif}';
async function build() {
  const res = await es.build({
    entryPoints: [__dirname + "/view.jsx"],
    bundle: true,
    write: false,
    jsx: "automatic",
    minify: true,
    legalComments: "inline",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: {
      "next/dynamic": __dirname + "/dynamic.jsx",
      "next/navigation": __dirname + "/routing.jsx",
      "next/link": __dirname + "/routing.jsx",
      "@": path.resolve("src"),
    },
    plugins: [
      {
        name: "local-editor",
        setup(b) {
          b.onResolve({ filter: /\/CodeEditor$/ }, () => ({ path: __dirname + "/editor.jsx" }));
        },
      },
    ],
  });
  const script = res.outputFiles[0].text.replaceAll('"/games/', '"./games/');
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="cm-static" content="1"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CodeMentor C++</title><style>' +
    css +
    'body{margin:0;background:var(--bg);color:var(--ink)}</style></head><body><div id="root"></div><script>' +
    script.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>";
  fs.writeFileSync(out + "index.html", html);
  console.log("Private web preview", html.length);
}
build().catch((error) => {
  console.error(error);
  process.exit(1);
});
