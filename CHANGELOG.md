# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-06-08

### Added
- Go to Definition (F12 / Ctrl+Click) from Gherkin steps to PHP methods
- Hover tooltip showing method name, file path and matched pattern
- Status bar indicator with step count
- Auto-refresh on `*Context.php` file save
- Manual rescan command via status bar click
- Support for `:param` named parameters
- Support for `{param}` Turnip-style parameters
- Support for native regex patterns (`/^…$/`)
- Support for optional tokens `(word)`
- Automatic stripping of double-quoted values before matching
- Cache per file with mtime invalidation
- Configurable glob pattern and context paths
