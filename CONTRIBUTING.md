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

From a clean, up-to-date `main`, run:

```sh
pnpm release
```

Choose the version in bumpp and confirm the release PR. For the first unpublished `3.0.0-rc.0`, select **as-is**. This finalizes its pending changelog entry. While on an RC, choose **next** for another RC or **custom** for an exact stable version. An explicit argument such as `pnpm release 3.0.0` skips interactive confirmation and pushes the release branch immediately.

The command updates the CLI version, workspace catalog and changelog on `release/v<version>`, pushes that branch and returns to `main`. Install and authenticate GitHub CLI (`gh auth login`) for automatic PR creation. Without it, follow the comparison link printed by bumpp. Review the changelog and wait for Stability before merging.

Only a merged release PR from this repository into `main` can start publication. The Release workflow verifies the branch version against the CLI manifest, runs the full suite and tags the tested merge commit. It publishes the verified archive to npm and creates a GitHub release. Candidates use `next` and GitHub prereleases. Stable versions use `latest`. Ordinary PRs and manually pushed tags do not publish.

### One-time configuration

Configure npm trusted publishing for `@wry-smile/flowup` with GitHub owner `wry-smile`, repository `flowup`, workflow `release.yml` and environment `npm`. Allow deployments from `main` in that GitHub environment and enable reviewer approval where available. Allow GitHub Actions to create release tags. See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

To rehearse locally, use an absolute output path outside the checkout. Never pack the source directory with npm because it preserves workspace catalog references.

```sh
archive="$(mktemp -d)/flowup.tgz"
FLOWUP_REQUIRE_NODE_RED_INTEGRATION=1 FLOWUP_VERIFIED_TARBALL="$archive" pnpm check
version=$(node -p "require('./cli/package.json').version")
channel=$(pnpm exec tsx scripts/release/channel.ts "v$version")
npm publish "$archive" --dry-run --access public --tag "$channel" --ignore-scripts
```
