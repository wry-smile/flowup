# Flowup

Flowup builds Node-RED nodes and plugins with TypeScript and Vite. Use the CLI to scaffold an editor, preview it in Node-RED and package one entry or a collection.

## Create a node

Flowup 3 requires Node.js 22.12 or later. The commands below use the `next` channel once the first candidate is published. Until then, use the local workspace instructions below. The npm 2.x release uses the previous API.

```sh
pnpm dlx @wry-smile/flowup@next gen --type node --name hello-flow --framework vue --locales en-US --unocss --non-interactive
cd hello-flow
pnpm install
pnpm dev
```

Open the URL printed by the CLI and drag the new node from the **function** category. Edit `client/App.vue` for the editor or `runtime/index.ts` for message handling. Stop the preview and run `pnpm build` to produce the installable module in `dist/`.

The generator supports Vue and Solid. React is available as a gallery example with a custom editor integration.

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
