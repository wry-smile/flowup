# Contributing to Flowup

## Start a change

Use a branch for each change and open a pull request against `main`. Keep `main` for merged work. If you do not have write access, fork the repository and open the pull request from your fork.

```sh
git switch main
git pull --ff-only
git switch -c fix/editor-reload
pnpm install --frozen-lockfile
pnpm build
```

Choose a descriptive branch name such as `feat/node-scaffold`, `fix/editor-reload` or `docs/cli-options`. Discuss substantial changes to public APIs in an issue first.

## Verify the change

Run `pnpm check` from the repository root. The suite includes component tests, type checks, CLI tests, Node-RED integration tests and example builds. Allow local ports for Node-RED. Report checks you could not run in the pull request.

Add a regression test for a bug fix when possible. Update the CLI guide and affected examples when behavior changes. Keep generated output, private projects, credentials and local Node-RED data out of commits.

## Open and merge a pull request

1. Push your branch and target `main`. Use a Conventional Commit title such as `fix(cli): restore the editor after reload`.
2. Explain the problem, the change and how to verify it. Link related issues and include screenshots for visible changes.
3. Mark breaking changes with `!` in the title and include migration steps.
4. Resolve review comments and wait for the Stability workflow to pass. Maintainers use **Squash and merge** with the pull request title as the commit subject.
5. Delete the merged branch and update your local `main` before starting the next change.

## Release the CLI

1. Configure npm trusted publishing for `@wry-smile/flowup` with GitHub owner `wry-smile`, repository `flowup`, workflow `release.yml` and environment `npm`. Restrict the GitHub environment to release tags and enable reviewer approval where available. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).
2. Prepare a PR updating `cli/package.json`, the Flowup catalog range in `pnpm-workspace.yaml` and `CHANGELOG.md`. Use `X.Y.Z-rc.N` for candidates or `X.Y.Z` for stable releases. Update quick-start commands to use the stable channel for the final release.
3. After checks pass and the PR merges, tag the reviewed commit on `main` with `v` followed by the exact CLI version. Push only that tag. Merging alone does not publish.
4. The release workflow runs the suite and publishes the tested pnpm archive via npm OIDC. Candidates use `next` and GitHub prereleases. Stable versions use `latest`. Verify the npm dist-tags and GitHub release before announcing.

To rehearse locally, use an absolute output path outside the checkout. Never pack the source directory with npm because it preserves workspace catalog references.

```sh
archive="$(mktemp -d)/flowup.tgz"
FLOWUP_REQUIRE_NODE_RED_INTEGRATION=1 FLOWUP_VERIFIED_TARBALL="$archive" pnpm check
version=$(node -p "require('./cli/package.json').version")
channel=$(node scripts/release/channel.mjs "v$version")
npm publish "$archive" --dry-run --access public --tag "$channel" --ignore-scripts
```
