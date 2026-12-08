# Music Wrapped

A static Wrapped-style page about a home music library. Vite, React, TypeScript. No backend.

## How the data is made

Run once, outside the repo's build. `~/Music` is only read, never written.

1. `scripts/extract.py` reads tags with mutagen and writes `data/albums.json` and cover art as 300px webp in `public/art/`. It copies a fixed list of fields only. No play counts, ratings, last played, skips or file paths are read or written. It skips the Music.app library folder.
2. `scripts/lookup_mb.py` looks up each artist's origin on MusicBrainz (1 request per second, generic user agent) and caches it in `data/mb_cache.json`.
3. `scripts/build_data.py` merges them into `src/data/collection.json`. `scripts/build-map.mjs` projects the world map into `src/data/map.json`.

`src/data/spotify.json` maps an album id to its Spotify album id. It holds 224 of 297 albums, found by catalog search on artist and album name and then checked by name. `src/data/spotify-artists.json` maps an artist to their Spotify artist page. An album without an exact entry links to its artist page, because Spotify's mobile site drops search terms from links. The catalog tool hides some artists' albums for licensing reasons, so those cannot get exact links. No listening data is used.

## Run

```
npm install
npm run dev
npm run build
```

`scripts/shoot.mjs` and `scripts/interact.mjs` drive a built copy with the system Chrome for screenshots and a click-through.
