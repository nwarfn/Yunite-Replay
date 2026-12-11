# Yunite Replay

Cross-platform Fortnite scrim replay-analysis app for Windows and iOS/iPadOS.

## Current status
The current UI contains a sample match library, an illustrative storm map, and a zone timeline. Sample matches and map markers are demo-only. **Fortnite replay decoding, real player tracking, real storm telemetry, eliminations, rotations, and automatic Yunite import are not implemented yet.**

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

## GitHub Releases
Run the **Build and publish Yunite Replay** workflow from the Actions tab, or push a version tag such as `v0.1.0`. The workflow builds:
- Windows installer: `Yunite Replay Setup.exe`
- Unsigned iOS/iPadOS package: `Yunite-Replay-unsigned.ipa`

The IPA is unsigned so it can be re-signed with a personal certificate using ESign/Scarlet or another sideloading tool. It will not install directly until signed. To publish a fully signed Ad Hoc IPA, use an Apple Distribution certificate and a provisioning profile that includes the device UDIDs.

## Remaining product work
1. Confirm Yunite's available match/replay API or file access.
2. Integrate and test a Fortnite replay parser using real .replay files.
3. Replace demo content with parsed storm phases, player positions, eliminations and rotation paths.
4. Validate release artifacts on Windows and iOS devices.
