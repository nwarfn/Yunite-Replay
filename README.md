# Yunite Replay

Cross-platform Fortnite scrim replay-analysis app targeting Windows (.exe) and iOS/iPadOS (.ipa).

## Prototype status
This first scaffold contains a match-library interface, sample match cards, an illustrative storm map, and a zone timeline. Sample content is explicitly demo data. **Replay decoding and Yunite integration are not implemented yet.**

## Development
```bash
npm install
npm run dev
```

## Windows
```bash
npm run dist:win
```
Creates a Windows NSIS installer in `release/`.

## iOS
On macOS:
```bash
npm run cap:sync
npx cap open ios
```
Build and sign with Xcode. A device-installable IPA requires an Apple signing certificate, provisioning profile, and team configuration.

## Next milestones
1. Verify what match/replay access Yunite exposes.
2. Integrate a Fortnite replay parser and normalized match-data schema.
3. Implement real storm phases, player positions, eliminations and rotations.
4. Add signed iOS builds and release automation.
