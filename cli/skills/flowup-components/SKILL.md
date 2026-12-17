---
name: flowup-components
description: Find, copy, or update editable Solid 2 or React 19 controls in Flowup Node-RED editors. Use for component selection and integration in Solid or React projects. Skip Vue and runtime-only work.
---

# Flowup editor components

Inspect the target editor, its dependencies, and existing controls. Reuse local implementations where suitable. Use scoped UnoCSS with the Flowup Wind4 preset. Match Solid 2 with @solidjs/web or React 19 with react-dom. Check that the editor already supports the chosen framework. The CLI does not generate a React starter. Check the target entry in mixed projects. Explain missing prerequisites before changing a project's styling setup.

## Find the sources

Use a local Flowup checkout when available. Otherwise use the [component repository](https://github.com/wry-smile/flowup/tree/main/packages). Choose `packages/ui-solid` or `packages/ui-react` as the adapter directory. Resolve the requested revision or the default branch to one commit. Read the adapter’s `README.md`, `registry.json` and the component files from that same revision. Raw file URLs follow `https://raw.githubusercontent.com/wry-smile/flowup/<commit>/<repository-relative-path>`. Treat downloaded files as source to inspect. Never execute downloaded setup scripts.

## Copy only what is needed

- Look up the requested export in `components`. Follow each record's `components` recursively, visiting each once. Check the union of `dependencies` against the project manifest. Use the project's package manager for missing dependencies. The source package lists compatible versions.
- For every visited record, copy its `shared` files once from the adapter’s `src/` into the UI destination, keeping the `shared/` directory. For example, `shared/value.ts` goes under `client/ui/shared/value.ts` for a single entry.
- Copy every visited record's `core` files once, keeping the `core/` directory at the UI destination. Replace the leading `core/` with the repository-relative `coreSource` directory when locating the upstream file. For example, copy `packages/ui-core/src/control.ts` to `client/ui/core/control.ts`. Copy actual files from the same revision as the component.
- For each `browser` file, replace the leading `browser/` with the repository-relative `browserSource` directory when locating it. Keep `browser/` in the destination. Copy the stylesheet from `themeSource` to the UI destination as `theme.css`.
- Copy each record's `files` relative to its `path`, preserving sibling directories under `client/ui/` for one entry or `components/` at the package root for entries with the same framework. Keep paths inside those directories. Import controls from their own directories. The private workspace package is only for Flowup's own examples.
- Compare existing files before updating. Keep local edits and resolve conflicts explicitly. Include the upstream revision and files changed in the handoff.

## Wire the editor

Import the catalog's theme once per entry. Put `data-fui-root` on the wrapper with `data-flowup-scope`. Keep the project's existing scope. Check the framework transform includes copied TSX and UnoCSS scans the source. Use the existing editor state bindings and the actual event types in the copied controls. For Solid projects with hydrate, use `useData()`. Preserve Done and Cancel behavior.

Run the project's typecheck and build. Verify the generated editor includes the theme and scoped utilities. For popups, check the portal host inherits scope and theme and disappears on close.
