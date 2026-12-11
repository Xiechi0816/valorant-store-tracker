import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist-demo");
const repo = /^[\w.-]+\/[\w.-]+$/.test(process.env.GITHUB_REPOSITORY || "") ? "https://github.com/" + process.env.GITHUB_REPOSITORY : "";

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, "public"), out, { recursive: true });
for (const f of ["_headers", "sw.js"]) rmSync(join(out, f), { force: true });
cpSync(join(root, "demo", "demo-api.js"), join(out, "demo-api.js"));
cpSync(join(root, "demo", "demo.css"), join(out, "demo.css"));
writeFileSync(join(out, ".nojekyll"), "");
writeFileSync(join(out, "robots.txt"), "User-agent: *\nAllow: /\n");

let html = readFileSync(join(out, "index.html"), "utf8");
html = html.replace(/(href|src)="\/(?!\/)/g, "$1=\"./");
html = html.replace(/<meta name="robots"[^>]*>\n?/, "");
html = html.replace(/<title>[^<]*<\/title>/, "<title>VALORANT 商店追蹤 · Demo</title>");
const config = "<script>window.VS_DEMO_CONFIG = " + JSON.stringify({ repo }).replace(/</g, "\\u003c") + ";</script>";
const inject = "<link rel=\"stylesheet\" href=\"./demo.css\">\n" + config + "\n<script src=\"./demo-api.js\"></script>\n";
if (!html.includes("<script src=\"./app.js\" type=\"module\"></script>")) throw new Error("index.html 找不到 app.js");
html = html.replace("<script src=\"./app.js\" type=\"module\"></script>", inject + "<script src=\"./app.js\" type=\"module\"></script>");
writeFileSync(join(out, "index.html"), html);

const manifest = JSON.parse(readFileSync(join(out, "manifest.webmanifest"), "utf8"));
manifest.id = "./";
manifest.start_url = "./#home";
manifest.scope = "./";
manifest.name = (manifest.name || "VALORANT 商店") + " Demo";
for (const icon of manifest.icons || []) icon.src = icon.src.replace(/^\//, "");
writeFileSync(join(out, "manifest.webmanifest"), JSON.stringify(manifest, null, 2));

if (!existsSync(join(out, "app.js"))) throw new Error("缺少 app.js");
console.log("Demo 已輸出到 " + out + (repo ? "，原始碼連結：" + repo : ""));
