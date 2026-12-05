# Changelog

All notable changes to ESP Board Vault are documented in this file.

## 1.0.36

### Added

- Add **Duplicate board** to prefill a new board with shared details such as
  its model, manufacturer, and hardware capacities. The MAC address and scan
  history start blank ([#18](https://github.com/thelastoutpostworkshop/ESPVault/issues/18)).

### Fixed

- Prevent duplicate launches from opening the same local database. Launching
  ESP Board Vault again brings the existing window forward
  ([#19](https://github.com/thelastoutpostworkshop/ESPVault/issues/19)).

## 1.0.35

### Added

- Added ESPImageServer to Maker Tools with a preview, a GitHub repository
  link, and a video tutorial.

### Changed

- Updated Electron to 45.4.1 and refreshed npm dependencies, including Vue,
  Vuetify, and the ESP board scanning library.

### Fixed

- Fixed TypeScript errors in the project editor's status selector.
- Resolved a Vite configuration warning in the development app and browser
  harness.

## 1.0.34

### Fixed

- Detect ESP32-P4 32 MB in-package PSRAM from eFuse metadata during scans,
  keeping unrecognized capacity codes and failed reads marked as unknown
  ([#15](https://github.com/thelastoutpostworkshop/ESPVault/issues/15)).

## 1.0.33

### Changed

- Clarified how to save scan results to an existing board: rescans now explain
  that the saved record remains unchanged until **Save latest scan** is chosen,
  and the action explains which board details it preserves
  ([#13](https://github.com/thelastoutpostworkshop/ESPVault/issues/13)).
- Upgraded Pinia to 4.0.2 and added its Vue Devtools API peer dependency.

## 1.0.32

### Added

- Make HTTP(S) links in board descriptions clickable for fast access to
  datasheets, repositories, and other documentation
  ([#9](https://github.com/thelastoutpostworkshop/ESPVault/issues/9)).
- Add direct board-list sorting by board name, status, or chip model
  ([#8](https://github.com/thelastoutpostworkshop/ESPVault/issues/8)).
- Allow reserved serial ports to remain visible but start unchecked during scans
  ([#11](https://github.com/thelastoutpostworkshop/ESPVault/issues/11)).
- Add a secondary board photo for pinouts, wiring, underside views, or other
  reference images ([#10](https://github.com/thelastoutpostworkshop/ESPVault/issues/10)).
- Open a board's edit dialog by double-clicking its row in the board list
  ([#12](https://github.com/thelastoutpostworkshop/ESPVault/issues/12)).
- Open a project's edit dialog by double-clicking its row in the project list.

## 1.0.31

### Changed

- Updated Electron to 43.1.0 for the Chromium 150 runtime update.

### Fixed

- Prevent ESP32 scans from hanging when Web Serial cleanup stalls after a
  successful scan, preserving detected board data and logging a recovery note
  ([#7](https://github.com/thelastoutpostworkshop/ESPVault/issues/7)).

## 1.0.30

### Fixed

- Actually hide legacy Linux `/dev/ttyS*` rows in the serial picker instead of
  only clearing their selection ([#6](https://github.com/thelastoutpostworkshop/ESPVault/issues/6)).

## 1.0.29

### Fixed

- Fixed missing Linux desktop panel icons ([#5](https://github.com/thelastoutpostworkshop/ESPVault/issues/5)).
- Hide legacy Linux `/dev/ttyS*` ports by default in the serial picker while
  keeping them available behind a toggle ([#6](https://github.com/thelastoutpostworkshop/ESPVault/issues/6)).

## 1.0.28

### Fixed

- Build macOS DMG artifacts with an APFS filesystem to avoid HFS+ disk image
  mount failures on macOS Tahoe.
- Let the native macOS GitHub Actions matrix control x64 and arm64 packaging so
  each macOS job produces only its requested architecture.

## 1.0.27 - 2026-06-25

### Changed

- Recommend the macOS arm64 ZIP as the Apple Silicon download while DMG
  generation is under investigation.
- Validate macOS DMG artifacts in CI before uploading release assets, and omit a
  failing arm64 DMG while keeping the working arm64 ZIP available.

## 1.0.26 - 2026-06-25

### Fixed

- Generate macOS DMG artifacts with the `ULFO` disk image format to match the
  working ESPConnect macOS release packaging path.

## 1.0.25 - 2026-06-25

### Fixed

- Reset the ad-hoc macOS app signature after flipping Electron fuses so unsigned
  Apple Silicon builds are not killed by macOS code-signature validation.

## 1.0.24 - 2026-06-25

### Changed

- Build macOS x64 and arm64 release artifacts on separate native GitHub-hosted
  macOS runners to reduce architecture-specific packaging risk.
- Clarified macOS release architecture notes.
- Include the matching changelog section in generated GitHub release notes.

## 1.0.23 - 2026-06-22

### Added

- Added README support links, including the Buy Me a Coffee link.
- Added release update instructions for installing newer app versions over an
  existing install.

### Changed

- Refined README installation and release guidance.

## 1.0.22 - 2026-06-22

### Added

- Added README installation instructions and a clickable README banner.
- Added release install notes for desktop release assets.

### Changed

- Improved tooling descriptions.
- Updated npm dependencies.
- Moved board metadata fields higher in the editor for easier scan review.
- Show board location in the detail summary.
- Marked scan-detected board fields more clearly.

### Fixed

- Fixed serial scan permission handling for multi-port scan flows.

## 1.0.21 - 2026-06-14

### Changed

- Preferred Windows portable ZIP instructions in release documentation.
- Updated GitHub Actions release builds for newer Node runners.

## 1.0.20 - 2026-06-14

### Changed

- Linked release notes directly to installer assets.
