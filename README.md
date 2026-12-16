# ACTIVATE

A responsive product gallery with a Vite entry point. Six Three.js bottles share a lathed mesh. The material uses a generated packshot with separate flavor treatments and view-dependent highlights. A canvas fallback runs when WebGL 2 is unavailable.

## Run locally

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm run build` to create the static site in `dist/`.

Run `npm test` with the dev server running. The browser checks use Chromium at `/usr/bin/chromium` and the site at `http://localhost:3000/` by default. Set `CHROME_BIN` and `APP_URL` as needed.

## Customize

- Change flavor names, descriptions, colors and layout positions in `src/products.js`.
- Edit dialogs, the example contact address and the store search in `src/menu.js`. The search opens Google Maps without checking retailer inventory.
- The label artwork and copy are concepts made for this design. Confirm them with the brand before publishing.
