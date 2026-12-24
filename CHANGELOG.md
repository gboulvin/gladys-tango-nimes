# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-15

### Added

- First version of the Tango Nîmes integration, created from the Gladys JavaScript template.
- "Tango Nîmes network" device: active alerts and vehicles in service, read from the public GTFS-RT feeds (cloud, France only).
- Scene trigger `new_alert`, scene action `refresh_network` and dashboard widget `network_status`.
- Configuration: feed URLs, followed lines, refresh interval, "Test the feeds" button.
- Manifest texts, documentation and messages in English, French, German and Spanish.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and their tests.

### Checked

- `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-tango-nimes/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-tango-nimes/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-tango-nimes/releases/tag/v1.1.0
