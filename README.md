# Christian Nucifora

Christian Nucifora's portfolio includes an interactive timeline, project
write-ups and UQ Racing's LiDAR recordings at `/uq-racing.html#recordings`.
The [résumé](concept/identity/README.md#update-the-résumé) is available at
`/resume.html` and `/resume.pdf`.

## Build locally

Use Node.js 24.

```sh
npm ci
npm run build
python3 -m http.server 4318 --bind 127.0.0.1 --directory dist
```

The build writes the site to `dist/`. For recorded playback, set
`SWEEP_RECORDING_DIR` to the verified replay export and use a server that sends
the encoding headers described in the [recording notes](concept/identity/README.md#build-the-hero-with-the-recorded-scan).

## Deployment

Vercel runs `npm run build:vercel -- --require-recordings` and serves the
portfolio at the domain root.
The build can load a versioned replay bundle from private Blob storage.
See the [Vercel setup](concept/identity/README.md#vercel) for the build variables.
Each push to `main` deploys the site to [christiannucifora.com](https://christiannucifora.com/).
Pull requests run GitHub CI without creating Vercel previews.

CI runs `npm run lint`, then builds the site with the simulated scan using
`npm run build:vercel`. It runs `npm test` to check the recorded build with
a synthetic replay bundle and verify that incomplete bundles fail.
