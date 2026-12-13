# Yunite Replay

Fortnite scrim replay analysis for Windows and iOS/iPadOS.

## Current implementation

- Connects to a Yunite server using a Yunite API v3 token and Discord server ID.
- Loads tournaments and their hosted matches from the Yunite API.
- Loads match leaderboard results, storm analytics and per-player location histories when the API token has permission to access them.
- Draws actual storm circles and recorded player rotation trails on a coordinate map.
- Windows desktop imports local Fortnite `.replay` files using the MIT-licensed `fortnite-replay-parser` library.
- iOS/iPadOS imports local `.replay` files from the Files app and parses them on-device using FortniteReplayReader compiled to WebAssembly. Local parsing does not require Yunite Premium or upload the replay file.

The API token is held in app memory for the current session and is not written into the repository or persisted by the app. Enter it again after restarting the app.

The coordinate map plots the actual positions returned by Yunite; a Fortnite island artwork overlay and frame-by-frame replay playback are still future work. If Yunite does not return location history for a match, the app will show the available match results and storm analytics without inventing player paths.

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

Run **Build and publish Yunite Replay** from GitHub Actions, or push a version tag such as `v0.2.0`. The release workflow publishes:
- Windows installer (.exe)
- Unsigned iOS/iPadOS IPA (re-sign with ESign/Scarlet before installing)

The iOS workflow builds the WebAssembly replay parser and bundles it into the IPA before signing.

## APIs and parser

- [Yunite API v3](https://yunite.xyz/developers) provides tournaments, matches, leaderboard data, storm analytics and location histories.
- Windows local replay parsing uses [xNocken/replay-reader](https://github.com/xNocken/replay-reader), distributed as `fortnite-replay-parser` under the MIT license.
