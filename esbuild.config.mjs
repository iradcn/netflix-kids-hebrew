import * as esbuild from "esbuild";
import { cpSync } from "fs";

const watch = process.argv.includes("--watch");

const ctx = await esbuild.context({
  entryPoints: ["src/popup.ts", "src/content.ts"],
  bundle: true,
  outdir: "dist",
  format: "iife",
  target: "chrome120",
  minify: false,
});

if (watch) {
  await ctx.watch();
  console.log("Watching for changes...");
} else {
  await ctx.rebuild();
  ctx.dispose();
}

cpSync("src/popup.html", "dist/popup.html");
cpSync("src/styles.css", "dist/styles.css");
cpSync("src/page-script.js", "dist/page-script.js");
cpSync("manifest.json", "dist/manifest.json");
cpSync("icons", "dist/icons", { recursive: true });

console.log("Build complete!");
