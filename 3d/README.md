# 3D site yard (preview)

A Three.js version of the site: drive a site pickup around a night-time yard below the dam and spillway; each stop opens a section.

- Source: `src/main.js` (scene, truck, physics), `src/page.html` (panels and styles), `src/projects.json` (project cards).
- Build: `npm i three@0.187.0 esbuild` somewhere, then `NM=<that>/node_modules ./build.sh`. Writes `app.js` (tree-shaken, minified Three.js + scene) and `index.html`.
- build.sh writes the live home page (index.html + app.js in the repo root). The previous site lives at /classic/.
