# Christmas Miracle

**[Open your Christmas gift →](https://bruce666-ppp.github.io/Christmas-Miracle/)**

A snowy night, a ribbon coming loose and a star waiting for the first notes of *Jingle Bells*. A small interactive Christmas card for friends.

[![Live scene with the illuminated tree and Chinese wishes](public/cover.jpg)](https://bruce666-ppp.github.io/Christmas-Miracle/)

## The experience

Open the gift to start the score. Follow the lights up the tree, then drag to turn the branches, pinch or scroll to zoom, and touch the star to scatter gold dust. The corner controls toggle music, replay the reveal or share the card.

Three.js renders procedural evergreen sprays, instanced ornaments, a scalloped ribbon and shader-driven fairy lights. Canvas layers add the forest, snow and highlights. TypeScript synchronizes the animation with the Web Audio clock. The scene supports reduced motion and a simplified Canvas rendering when WebGL 2 is unavailable.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the printed URL under `/Christmas-Miracle/`. Run `npm run build` for type checking and a production build, then `npm run preview` to test the output.

Edit [src/config.ts](src/config.ts) to change the wishes, timing, palette, snowfall or soundtrack settings. Times are in seconds. Leave `musicPath` empty for the synthesized score. A custom chorus loop can be placed in `public/` and referenced by filename. New Chinese characters outside the bundled subset use the device’s serif font.

## GitHub Pages

In **Settings → Pages**, select **GitHub Actions**. Each push to `main` runs the [deployment workflow](.github/workflows/deploy.yml), which installs locked dependencies, checks types, builds with Vite and publishes `dist/`. For manual deployment, select **Actions → Christmas Miracle → Run workflow**. Forks should update the canonical URL in the configuration before building. The same URL sets the Vite base path and share metadata.

## Credits and licenses

- Original code, procedural geometry, vector artwork and generated scene images are covered by the repository’s [MIT license](LICENSE).
- [The score](src/audio.ts) synthesizes an original instrumental arrangement of the public-domain *Jingle Bells* melody by James Lord Pierpont. No commercial recording, vocal track or external audio service is used.
- [Great Vibes](public/Great-Vibes-LICENSE.txt) and [Noto Serif SC](public/Noto-LICENSE.txt) are distributed through Fontsource under the SIL Open Font License. The Chinese glyphs are bundled as a local subset.
- [Three.js](public/Three-LICENSE.txt) is MIT licensed. No third-party model or hosted image is required.
