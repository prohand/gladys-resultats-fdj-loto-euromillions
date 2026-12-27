# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-27

### Fixed

- Memory growth: the date formatters are now reused instead of being created again for every date, which could fill the memory of the container over time.

## [1.1.1] - 2026-12-22

- Maintenance release, no functional change.

## [1.1.0] - 2026-12-07

### Added

- First version of the Résultats FDJ integration, created from the Gladys JavaScript template.
- Loto and EuroMillions devices: last draw combination and date, next draw date and jackpot, read from the public FDJ results (no account).
- Your own Loto and EuroMillions grids in the configuration, checked locally against every draw: prize rank and gain on the devices.
- Scene triggers "New draw results" and "My grid won", scene actions "Read the FDJ results" and "Check a grid", dashboard widget "FDJ draw results" (last draw, prizes by rank, next jackpot, your grid).
- "Read the results now" button in the Configuration screen, which also checks the grids you typed.
- Documentation in English, French, German and Spanish, and a cover image.

### Changed

- `@gladysassistant/integration-sdk` checked at its latest version (0.16.1).
- The manifest declares the `cloud` transport only and the `FR` country (Gladys 5.3.0 or later).

### Removed

- The template's demonstration devices, weather driver, actions, scene entries and widget.

[Unreleased]: https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/prohand/gladys-resultats-fdj-loto-euromillions/releases/tag/v1.1.0
