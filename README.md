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

## GitHub Release builds
Push a tag such as `v0.1.0` to run the release workflow. It builds a Windows installer and publishes it as a GitHub Release asset. To publish a device-installable IPA too, configure the following repository Actions secrets:
- `APPLE_CERTIFICATE_BASE64`: base64-encoded Apple Distribution .p12 certificate.
- `APPLE_CERTIFICATE_PASSWORD`: password for the .p12 file.
- `APPLE_PROVISIONING_PROFILE_BASE64`: base64-encoded Ad Hoc provisioning profile.
- `APPLE_TEAM_ID`: Apple Developer Team ID.
- `KEYCHAIN_PASSWORD`: temporary CI keychain password.

Configure this Actions variable:
- `IOS_BUNDLE_ID`: bundle ID matching the profile. The starter app ID is `com.nwarfn.yunitereplay`.

The Ad Hoc profile must include the UDIDs of the iPhone/iPad devices that will install the IPA. The workflow reads the profile's actual name and uses it for signing/export. Never commit signing certificates, profiles, passwords, or private keys to the repository.

## Remaining product work
1. Confirm Yunite's available match/replay API or file access.
2. Integrate and test a Fortnite replay parser using real .replay files.
3. Replace demo content with parsed storm phases, player positions, eliminations and rotation paths.
4. Test signed Windows and iOS builds on real devices.
