# Testing notes

## Environment variables

Our code uses the NODE_ENV var to define code blocks that should be executed in specific environments, like
`'test'` or `'production'`.

For example:

```js
if (process.env.NODE_ENV !== 'test') {
  // this will only be executed if not inside a test
}
```

Make sure your bundler (webpack, rollup, parcel, etc) makes the correct substitutions and the minifier
effectively removes unused code.

## Unit tests

Unit tests usually don't require CSS because they test component functionality. Some Mistica components have
different layouts in mobile and desktop, and there are cases in which we use CSS styles to achieve this
result. If you are trying to test something that depends on these styles, you can either import `mistica.css`
classes in the HTML content you render in the test or write acceptance/screenshot tests instead.

## Acceptance and screenshot tests

Install Chromium with `yarn playwright install chromium`. Run `yarn test-acceptance` to start Storybook and
run the tests. Use `--headed` to see the browser or `--ui` to open Playwright's test explorer.

`openStoryPage` adds `acceptance-test` to the user agent so `isRunningAcceptanceTest` returns true.

Screenshot differences are saved under `reports/playwright/`. To update the reference images, use the
`update_screenshots` workflow or run the tests locally with Docker Desktop running:

```sh
yarn test-acceptance-docker src/__screenshot_tests__/popover-screenshot-test.tsx
yarn test-acceptance-docker src/__screenshot_tests__/popover-screenshot-test.tsx --update-snapshots
```

This command builds a fresh static Storybook, then runs the tests, static server and Chromium inside the same
Linux image and `linux/amd64` platform as CI. Test files, `--grep` and snapshot update flags are forwarded to
Playwright. Reference images keep their existing paths. The container is removed when the command ends;
reports and updated references remain in the checkout. Restart the command after component changes to rebuild
the static Storybook. Its server uses port 6006 inside the container, so a local Storybook can stay running.

To explore tests in the browser UI, use:

```sh
yarn test-acceptance-docker-ui src/__screenshot_tests__/popover-screenshot-test.tsx
```

This debugging command runs the UI and static server on your machine and connects to Chromium in Docker. It
requires port 6006 to be free. Its captures can differ from CI, including the antialiased edges of stacked
photo avatars; use `test-acceptance-docker` for reference updates and the final visual check. Both commands
keep the shared screenshot tolerance unchanged. Stop the debugging browser container with
`docker compose -f docker-compose.playwright.yml down`.

## Accessibility audit

Build Storybook with `yarn storybook-static`, then run `yarn audit-accessibility`. Use
`yarn audit-accessibility --grep "components-switch"` to audit only the Switch stories, or add `--ui` to open
the test explorer and filter there.

`yarn audit-accessibility-docker` builds a fresh static Storybook and uses the same Docker browser as the
screenshot tests. It also accepts `--grep` and `--ui`.

The Playwright HTML report is in `reports/playwright-a11y-html/`, failure traces are in
`reports/playwright-a11y/`, and axe JSON results are in `reports/accessibility/`.

## Server rendering

`yarn test-ssr` builds the library and checks the server-rendered pages before and after hydration. Run
`NO_BUILD=true yarn test-ssr` to reuse the output of `yarn build`.

## Questions?

Don't hesistate to ask at
[Mistica Teams Channel](https://teams.microsoft.com/l/channel/19%3ad2e3607a32ec411b8bf492f43cd0fe0c%40thread.tacv2/General?groupId=e265fe99-929f-45d1-8154-699649674a40&tenantId=9744600e-3e04-492e-baa1-25ec245c6f10)
