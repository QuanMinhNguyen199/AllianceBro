// Builds the static demo for GitHub Pages into out/. The real app needs a server, so this works on a copy:
// server-only files are left out and the ones in pages-demo/ take their place. Nothing in src/ changes.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const work = join(root, ".pages");
const out = join(root, "out");
const base = process.env.PAGES_BASE_PATH ?? "/AllianceBro";

// No server, no cookies: each language and UI is its own site, and the switches move between them.
const variants = [
  { ui: "new", locale: "vi", dir: "" },
  { ui: "new", locale: "en", dir: "/en" },
  { ui: "classic", locale: "vi", dir: "/classic" },
  { ui: "classic", locale: "en", dir: "/classic/en" },
];

const serverOnly = ["src/proxy.ts", "src/app/api", "src/lib/auth", "src/lib/bff/forward.ts", "src/lib/same-origin.ts"];
const isCopied = (file) => {
  const path = relative(root, file).split(sep).join("/");
  return !path.endsWith(".test.ts") && !serverOnly.some((entry) => path === entry || path.startsWith(`${entry}/`));
};

function edit(path, from, to) {
  const file = join(work, path);
  const text = readFileSync(file, "utf8");
  if (!text.includes(from)) throw new Error(`${path} no longer contains ${from}`);
  writeFileSync(file, text.replace(from, to));
}

rmSync(work, { recursive: true, force: true });
rmSync(out, { recursive: true, force: true });
mkdirSync(work);
for (const entry of ["src", "public", "package.json", "tsconfig.json", "postcss.config.mjs"]) {
  cpSync(join(root, entry), join(work, entry), { recursive: true, filter: isCopied });
}
cpSync(join(root, "pages-demo"), work, { recursive: true });

edit("src/lib/bff/me.fixture.ts", 'import "server-only";', "");
edit("src/app/layout.tsx", 'title: "PPM",', 'title: "PPM", robots: { index: false, follow: false },');
edit("src/features/resources/people-import.ts", '"/templates/', 'process.env.NEXT_PUBLIC_BASE_PATH + "/templates/');
edit("tsconfig.json", '"@/*"', '"next-auth/react": ["./src/demo/next-auth-react.ts"],\n      "@/*"');
// Tailwind skips git-ignored folders unless they are named.
edit("src/app/globals.css", '@import "tailwindcss";', '@import "tailwindcss";\n@source "../";');

for (const [index, { ui, locale, dir }] of variants.entries()) {
  console.log(`\n== ${ui} ${locale}: ${base}${dir}/`);
  rmSync(join(work, ".next"), { recursive: true, force: true });
  // Webpack, because Turbopack also picks up src/proxy.ts of the folder above.
  const build = spawnSync(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"], {
    cwd: work,
    stdio: "inherit",
    env: {
      ...process.env,
      PPM_API_MOCK: "1",
      NEXT_PUBLIC_SITE_ROOT: base,
      NEXT_PUBLIC_BASE_PATH: base + dir,
      NEXT_PUBLIC_UI: ui,
      NEXT_PUBLIC_LOCALE: locale,
      // The four builds share their source, so types are checked once.
      PAGES_SKIP_TYPES: index > 0 ? "1" : "",
    },
  });
  if (build.status !== 0) process.exit(build.status ?? 1);
  cpSync(join(work, "out"), join(out, dir), { recursive: true });
}

// A record created in the browser has no page of its own: open the shared one and pass the id along.
writeFileSync(join(out, "404.html"), `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>PPM</title><script>
const base = ${JSON.stringify(base)};
const match = location.pathname.slice(base.length).match(/^((?:\\/classic)?(?:\\/en)?)\\/(business-cases|finance\\/funding)\\/([^/]+)(\\/edit)?\\/?$/);
const query = new URLSearchParams(location.search);
if (match && match[3] !== "local") {
  query.set("id", decodeURIComponent(match[3]));
  location.replace(base + match[1] + "/" + match[2] + "/local" + (match[4] ?? "") + "/?" + query);
} else location.replace(base + "/");
</script></head><body></body></html>
`);
rmSync(work, { recursive: true, force: true });
console.log(`\nStatic demo is in out/, to be served at ${base}/`);
