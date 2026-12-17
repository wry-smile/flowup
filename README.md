# Flowup

Flowup builds Node-RED nodes and plugins with TypeScript and Vite. Use the CLI to scaffold an editor, preview it in Node-RED and package one entry or a collection.

## Start here

- [CLI guide](cli/README.md) covers scaffolding, configuration, development and packaging.
- [Simple node](examples/simple-node) and [simple plugin](examples/simple-plugin) show the single-entry layout.
- [Framework gallery](examples/framework-gallery) puts Vue, Solid and React editors in one project.

## Develop locally

Use Node.js 22.12 or later and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --dir examples/framework-gallery dev
```

Read [Contributing](CONTRIBUTING.md) before opening a pull request. Flowup is released under the [MIT license](LICENSE).
