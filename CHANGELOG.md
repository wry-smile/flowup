# Changelog

## 3.0.0-rc.0 (unreleased)

### Breaking changes

- The CLI no longer provides `assemble`. Configure `entries` and run `flowup build`. For a shared Node-RED package, set `package: { mode: 'collection' }`.
- Node.js 22.12 or newer is required. The Solid templates use Solid 2 and `@solidjs/web`.

### Editor development

- Generate Vue and Solid nodes and plugins. Share project configuration across entries.
- Bind editor data with `defineData` and `defineEditor`. Inline field hints are optional.
- Edit translations through per-entry x18n configuration and preview changes with `flowup dev`.

See the [CLI guide](cli/README.md) for configuration, packaging and editor examples.
