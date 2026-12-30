import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { build } from "esbuild";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";

// Keep the Sites components intact. Only the static build needs inline art
// and query-based navigation, including on project pages in a subdirectory.
const text = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
// The standalone HTML is also the asset archive. Match files by content
// so a bundler changing the order of its literals cannot reshuffle the deck.
const manifest = JSON.parse(text("artwork.json"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
if (Object.keys(manifest).some(file => !existsSync("public/" + file))) {
  const embedded = new Map();
  for (const [, encoded] of text("index.html").matchAll(/data:(?:image\/webp|font\/ttf);base64,([\w+/=]+)/g)) {
    const bytes = Buffer.from(encoded, "base64");
    embedded.set(digest(bytes), bytes);
  }
  mkdirSync("public/deck", {recursive: true});
  for (const [file, hash] of Object.entries(manifest)) {
    if (!/^(?:engravings\.webp|uncial-antiqua\.ttf|deck\/\d+\.webp)$/.test(file)) throw Error("Invalid asset name");
    const target = "public/" + file;
    if (existsSync(target)) continue;
    if (!embedded.has(hash)) throw Error("Missing asset in index.html: " + file);
    writeFileSync(target, embedded.get(hash), {flag: "wx"});
  }
}
const data = (file, type) => {
  const bytes = readFileSync("public/" + file);
  manifest[file] = digest(bytes);
  return "data:" + type + ";base64," + bytes.toString("base64");
};
const sprite = data("engravings.webp", "image/webp");
const cards = Array.from({length: 70}, (_, i) => data("deck/" + (8+i) + ".webp", "image/webp"));
function replace(source, before, after) {
  if (!source.includes(before)) throw Error("Missing static build substitution: " + before);
  return source.replaceAll(before, () => after);
}
const pages = {
  name: "static-pages",
  setup(builder) {
    builder.onLoad({filter: /[\\/]deck\.ts$/}, ({path}) => {
      const code = replace(text(path), '"/deck/"+index+".webp":"/engravings.webp"', 'pictures[index-8]:sheet');
      return {loader: "ts", contents: code + "\nconst pictures=" + JSON.stringify(cards) + ",sheet=" + JSON.stringify(sprite) + ";"};
    });
    builder.onLoad({filter: /[\\/]page\.tsx$/}, ({path}) => {
      let code = text(path);
      if (path === resolve("app/page.tsx")) {
        code = replace(code, '"/reading"+key', 'location.pathname+"?reading"+key');
      } else {
        code = replace(code, 'location.replace("/")', 'location.replace(location.pathname)');
        code = replace(code, 'href="/"', 'href={location.pathname}');
        code = replace(code, '"/"+spread.hash', 'location.pathname+spread.hash');
      }
      return {loader: "tsx", contents: code};
    });
  }
};
const bundle = await build({
  entryPoints: ["main.tsx"], bundle: true, write: false, minify: true,
  format: "iife", platform: "browser", target: "es2022", jsx: "automatic",
  define: {"process.env.NODE_ENV": '"production"'}, plugins: [pages],
  legalComments: "inline", charset: "utf8"
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const source = replace(text("app/globals.css"), '@import "tailwindcss";', '@import "tailwindcss" source("./");');
const styles = await postcss([tailwindcss({optimize: true})]).process(source, {from: resolve("app/globals.css")});
let css = replace(styles.css, "/engravings.webp", sprite);
css = replace(css, "/uncial-antiqua.ttf", data("uncial-antiqua.ttf", "font/ttf"));
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARCANA / 01 — 三张牌占卜</title>
<meta name="description" content="从 78 张塔罗牌中抽取三张，读一读过去、现在与未来之间的联系。">
<style>${css}</style></head><body class="antialiased"><div id="root"></div>
<script>${script}</script></body></html>
`;
writeFileSync("index.html", html);
writeFileSync("artwork.json", JSON.stringify(manifest, null, 2) + "\n");
