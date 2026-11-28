# usewagen

Reactive state for URL and storage in Vue. `packages/usewagen` is the published package and `docs` the documentation site.

The contributor workflow lives in @CONTRIBUTING.md. This file holds what applies across the repo: the conventions review holds code to, releases and tooling. A path, name or value that the code already shows stays out of it.

## Code conventions

- No comments. Names and structure carry the meaning.
- The one exception is short JSDoc on the public API, which is what the four entries (`usewagen`, `usewagen/router`, `usewagen/storage` and `usewagen/vite`) export. TypeDoc builds the API reference from it.
  - Every export has a `@category`, which groups the API reference. `categoryOrder` in `docs/typedoc.json` orders the categories.
  - A summary goes only where the name and type do not say it. Behaviour that surprises, such as what a parser does with a string it does not accept or where a storage falls back, goes there.
  - An option with a default has a `@defaultValue`. There is no `@param`, `@returns` or `@example`, because examples live in the guide.
  - Plumbing that an entry exports only for the package itself is `@internal`.
  - Each entry file opens with a `@module` comment, which names the import path in the reference.
- A type that a public signature uses but no entry exports is listed in `intentionallyNotExported` in `docs/typedoc.json`. TypeDoc treats every other such type as an error, so the docs build fails.

## Releases

- Maintainers write the changesets, on a contributor's PR too, for any change to the package's API or behaviour; docs and tests need none.
- The Changesets config has `format: false` because the formatter is `vp fmt`, configured in `vite.config.ts` where Changesets cannot find it; `pnpm version-packages` runs `changeset version && vp fmt`.
- The changelog reads GitHub, so a local `pnpm version-packages` needs `GITHUB_TOKEN=$(gh auth token)`.
- A prerelease starts with `pnpm changeset pre enter <tag>` and ends with `pnpm changeset pre exit`. The stable changelog is built from `.changeset/pre/`, so trim those files to what matters for the stable version first.
- The CI job is named `ci`, the name a ruleset on `main` requires, so renaming it blocks every merge.
- npm auth is trusted publishing (OIDC) with no token, and the trusted publisher allows only staging ("Allow npm publish" unticked), so CI never puts a version live. A maintainer approves each staged version on npmjs.com with 2FA. Only the `stage` job has `id-token: write`.
- `stage` stages each package of the publish plan with `npm stage publish`. Changesets cannot stage yet, so the job reads the `publish-plan.json` and `packages/*.tgz` that `changesets/action/pack` writes and runs npm itself, without a checkout, since npm refuses to run in a repo whose `devEngines` names pnpm. A tarball path starts with `./`, or npm reads it as a GitHub shorthand. npm runs through `npx` at a pinned version, since staging needs npm 11.15 or later, and Dependabot does not update that pin.
- A staged version counts as unpublished, so until it is approved every push to `main` plans it again and npm answers `E409 … previously staged`. `stage` skips such a version and fails only on other errors.
- `github-release` opens a draft GitHub release for each version `stage` staged, with its CHANGELOG section as the notes. A draft has no tag, and the tag ruleset keeps the Actions token from creating one, so no tag points at a version that is not approved. After approving on npm, the maintainer publishes the draft, which creates the tag. When `github-release` fails after staging, "Re-run failed jobs" runs it again for the same versions.
- Tags up to `v0.3.1` were pushed by hand as `v<version>`. Releases from Changesets are tagged `usewagen@<version>`, the name of the draft release.
- `stage` passes `--provenance`, and provenance fails unless the package's `repository` (with `directory`) matches the repo.
- npm lets a package trust a workflow only once it exists. The package's Trusted Publisher settings trust `release.yml` of `tinas/usewagen` with no environment and "Allow npm publish" unticked; ticking it would let CI publish without approval.
- The version PR is opened with the Actions token, so GitHub holds CI on it until it is approved ("Approve and run workflows"); `pack` runs `vp run ready` before anything is staged either way.
- `changeset-status.yml` runs on `pull_request_target` so fork PRs get the comment; it checks out and reads, never runs the PR's code.
- Actions are pinned to commit SHAs with the tag in a comment; Dependabot groups their updates monthly. `setup-vp` takes Node from `engines.node` (the newest release in the range), Vite+ from the catalog and pnpm from `devEngines`, so the catalog pins Vite+ to an exact version.
- pnpm refuses versions younger than a day (`minimumReleaseAge`). A dependency that is too new waits, rather than going into `minimumReleaseAgeExclude`.

## Tooling

- The package uses TypeScript 7 (tsgo) and builds its declarations with it. `docs` pins TypeScript ~5.9, because vue-tsc, TypeDoc and twoslash need the TypeScript JS API, which TypeScript 7 does not have.
- `vp check` type-checks each package against its own tsconfig, but not `.vue` files, so the docs build runs `vue-tsc --noEmit` first.
- The docs resolve `usewagen` and its subpaths to the package sources through tsconfig `paths`, Vite aliases and the twoslash `paths`, so the site needs no build of the package.
- `docs` lists `vite` itself, so VitePress and vitepress-plugin-group-icons resolve one copy of Vite+ core. With two copies, vue-tsc fails on the config with "Excessive stack depth comparing types 'Plugin<any>'".
- Code blocks in the docs are `ts twoslash`, type-checked at build. Setup lines go above `// ---cut---`. A hidden file that augments `usewagen` is `.ts`, since twoslash skips errors in `.d.ts`, and a block that only augments `usewagen` needs a hidden file that imports it. The twoslash `paths` map `vite` to the copy in `docs`, because checking the package's plugin against a second copy crashes TypeScript 5.9.
- TypeDoc writes `docs/api` (gitignored) before `dev` and `build`, one page per symbol, linked to its source on GitHub at the built commit. The sidebar is read from `docs/api/typedoc-sidebar.json`, which nests the subpath modules under `usewagen` because their names share that prefix, so `apiSidebar` in the config lifts them to the top level.
- At build, `docs/.vitepress/page-markdown.ts` writes every page as plain Markdown next to its HTML, plus `llms.txt` and `llms-full.txt`, and in dev a middleware serves the same files; the Copy page button copies that Markdown. A page that uses a Markdown extension or component it does not know yet needs a case there, or the syntax leaks into what agents read.
- `og:image` is the site's absolute URL, since most link previews ignore a relative one. `docs/public/og-image.png` is rendered from `docs/.vitepress/og-image.html` at 1200×630 with headless Chrome (`--window-size=1200,630 --force-device-scale-factor=1 --allow-file-access-from-files --screenshot`), so a change to the template needs a new render.

## Open work

- GitHub setup: Actions allowed to create pull requests (for the version PR), a `main` ruleset with squash merges and the `ci` check required, and a ruleset that lets only admins create tags.
- npm setup: the Trusted Publisher of `usewagen` described above.
- Changesets cannot stage yet ([changesets/changesets#2025](https://github.com/changesets/changesets/issues/2025)). Once it can, `stage` becomes `changesets/action/publish` with that option.
