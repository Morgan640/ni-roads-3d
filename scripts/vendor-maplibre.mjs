/**
 * Copies the MapLibre GL (CSP build) + maplibre-gl-leaflet files from node_modules into ./vendor/maplibre
 * so the app (plain static site, no bundler) can load them from its own origin — offline-friendly and
 * no third-party CDN. Run: `npm run vendor:maps` after changing either package version.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'vendor', 'maplibre');
fs.mkdirSync(OUT, { recursive: true });

const FILES = [
  ['node_modules/maplibre-gl/dist/maplibre-gl-csp.js', 'maplibre-gl-csp.js'],
  ['node_modules/maplibre-gl/dist/maplibre-gl-csp-worker.js', 'maplibre-gl-csp-worker.js'],
  ['node_modules/maplibre-gl/dist/maplibre-gl.css', 'maplibre-gl.css'],
  ['node_modules/maplibre-gl/LICENSE.txt', 'LICENSE-maplibre-gl.txt'],
  ['node_modules/@maplibre/maplibre-gl-leaflet/leaflet-maplibre-gl.js', 'leaflet-maplibre-gl.js'],
  ['node_modules/@maplibre/maplibre-gl-leaflet/LICENSE', 'LICENSE-maplibre-gl-leaflet.txt']
];

for (const [src, name] of FILES) {
  fs.copyFileSync(path.join(process.cwd(), src), path.join(OUT, name));
  console.log('vendored', name);
}
