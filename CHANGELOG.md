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

## [1.1.0] - 2026-12-09

### Added

- First version of the Domintell / Teletask integration, created from the Gladys JavaScript template.
- Local connection to a Domintell gateway (secured WebSocket, salted SHA-512 login, keep-alive, reconnection).
- On/off outputs (lights and switches) declared in the configuration, with state feedback and a "Test the connection" action.
- Scene triggers `output_changed` and `gateway_connection`, scene actions `set_output` and `refresh_status`, and the `gateway_status` dashboard widget.
- Cover image, and documentation in English, French, German and Spanish.

### Changed

- Manifest descriptions written in four languages; the integration is local only.

### Removed

- The template's demo devices, weather driver, scene trigger, scene action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-domintell-teletask/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-domintell-teletask/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-domintell-teletask/releases/tag/v1.1.0
