# Contributing to nanonext

### Initial Steps:

1. Fork this repository and clone it to your local machine.
2. Make sure you have Node 24 or newer, and turn on `pnpm` with `corepack enable`.
3. Install all packages with `pnpm install` in the project root.
4. Install the browser the tests use with `pnpm exec playwright install chromium`.

Once you're set up, read the code! Each folder in [`src`](../src) is named after where its code runs, and the [README](../README.md#reading-the-code) walks through them in the order a request travels.

## Useful Commands:

- `pnpm test` runs the tests: the router's unit tests, a fixture app in a real browser, and a production build.
- `pnpm typecheck` checks types with TypeScript.
- `pnpm check` checks formatting and linting with [Biome](https://biomejs.dev), and `pnpm check:fix` fixes what it can.
- `pnpm check:strict` is what CI runs, so make sure it passes before you open a pull request.

## Next Steps + Useful Info:

- nanonext stays small on purpose. A change that makes the code shorter is welcome; a change that makes it longer needs a good reason, so explain it in your pull request.
- Every bug fix comes with a test that fails without the fix. Most tests live in [`test/app.test.ts`](../test/app.test.ts) and use the fixture app in [`test/fixture`](../test/fixture).
- Write commit messages as one line in the [Conventional Commits](https://www.conventionalcommits.org) format, such as `fix(navigation): keep the error page when navigating to the same page`. Keep one change per commit.
- We use `pnpm` as our package manager, so please don't commit a `package-lock.json` or `yarn.lock`.
- Submit a [pull request](https://github.com/tunardev/nanonext/pulls)!
