# Yunite Replay

Cross-platform Fortnite scrim replay analysis for Windows and iOS/iPadOS.

## Current implementation

- Windows desktop: imports local Fortnite `.replay` files and parses them with the MIT-licensed `fortnite-replay-parser` library.
- Parsed match metadata, player entries, storm updates and replay events are shown in the app.
- iOS/iPadOS: Capacitor app shell and interface; native on-device replay parsing is not integrated yet.
- Real island-map projection, time-scrubbing playback, player rotation trails and automatic Yunite match importing remain in development. The app does not invent player positions or storm paths when that data is unavailable.

## Development

```bash
npm install
npm run dev
```

## Windows installer

```bash
npm run dist:win
```

Output: `release/`.

## iOS project

On macOS:

```bash
npm run cap:sync
npx cap open ios
```

## Releases

Run **Build and publish Yunite Replay** from GitHub Actions, or push a version tag such as `v0.1.0`. The release workflow publishes:
- Windows installer (.exe)
- Unsigned iOS/iPadOS IPA (re-sign with ESign/Scarlet before installing)

The GitHub repository must be public if the release downloads are to be publicly accessible without repository access.

## Replay parser

Windows uses [xNocken/replay-reader](https://github.com/xNocken/replay-reader), distributed as `fortnite-replay-parser` under the MIT license. It parses replay buffers locally. Parser output can vary with Fortnite replay versions and the data recorded in a particular replay.
