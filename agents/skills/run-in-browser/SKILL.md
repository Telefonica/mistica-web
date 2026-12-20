---
name: run-in-browser
description:
  Drive a component in the dockerized Playwright Chromium that CI uses, to interact with it, catch runtime
  errors, measure it, screenshot it, and read its accessibility tree
applyTo: 'src/**/*.tsx,src/**/*.css.ts,src/**/__screenshot_tests__/**,playroom/**'
globs: src/**/*.tsx,src/**/*.css.ts,src/**/__screenshot_tests__/**,playroom/**
alwaysApply: false
---

# Run a component in a real browser

Before you claim that a component works or matches its specification, drive it in a browser. A unit test in
jsdom proves logic. It does not prove layout, appearance, or interaction.

This repository ships one browser for that purpose: the Chromium of the `playwright` service in
`docker-compose.playwright.yml`, on port 3000. CI runs the screenshot tests in the same image
(`mcr.microsoft.com/playwright`), with the same Playwright version.

## What the browser answers

1. **Interaction.** Does a real click reach the element? Does the keyboard close the panel? Does a hover
   paint?
2. **Runtime errors.** An uncaught exception, a React warning, a failed request.
3. **Measurement.** A rect and the computed styles, against the numbers of the specification.
4. **Appearance.** A screenshot that you read yourself.
5. **Structure.** The rendered HTML and the ARIA snapshot, which tell you what a screen reader announces.

## Rules

1. Measure and screenshot in the dockerized Chromium. A local browser answers a question about behaviour,
   never a question about a pixel. `--ui` is the one exception, and a human asks for it.
2. Do not change `platform: linux/amd64` in `docker-compose.playwright.yml`. The team pinned that architecture
   so that gradients, backgrounds, and antialiasing render exactly as they do in CI. The emulation costs time
   on an arm64 Mac, and the team accepts that price.
3. Keep the image tag and the Playwright version of `docker-compose.playwright.yml` aligned with
   `package.json` and `.github/workflows/ci.yml`.
4. Take every number with `getBoundingClientRect` or `getComputedStyle`. Never estimate from an image.
5. Report the measured values against the specification values, in a table.
6. Look at the screenshot. A correct number can still look wrong.

## The command

Storybook must run first. Reuse the one on port 6006 if it answers, otherwise run `yarn storybook`. Read the
story id from `http://localhost:6006/index.json`, because Storybook shortens a title in ways that surprise
you.

```bash
yarn browse <story-id> [options] [steps…]
```

If port 3000 is silent, the command runs
`docker compose -f docker-compose.playwright.yml up -d --wait playwright`. It applies each step in the order
you write it, then prints a JSON report with the results, the console messages, the uncaught errors, and the
failed requests.

Options: `--device`, `--skin`, `--density`, `--args`, `--dark`, `--real-motion`, `--fail-on-console`, `--ui`.
Steps: `--click`, `--click-text`, `--hover`, `--press`, `--wait`, `--measure`, `--html`, `--a11y`, `--shot`.
Run `yarn browse` with no argument for the full list.

Example, which opens the first accordion item on an iPhone in dark mode, and measures it:

```bash
yarn browse components-accordions--accordion-story --device MOBILE_IOS --dark \
    --click 'role=button' \
    --measure 'main' \
    --a11y main \
    --shot main
```

- A selector is a Playwright selector, so CSS, `text=…`, and `role=…` all work.
- `--press` takes a Playwright key name, for example `Escape`, `Tab`, or `Shift+Tab`.
- `--a11y [selector]` prints the ARIA snapshot of Playwright, in YAML.
- `--shot` writes the PNG in the temporary directory of the system and prints the path. Read that file.

The browser in the container reaches the Storybook of your machine as `localhost`, because the connection
exposes the loopback network (`exposeNetwork: '<loopback>'`). Set `PLAYWRIGHT_WS_ENDPOINT` to use a different
Playwright server.

By default the page runs in acceptance mode, the same as a screenshot test: the user agent carries
`acceptance-test`, animations and transitions stop, and the scrollbars hide. Add `--real-motion` when you must
debug a transition, and never for a baseline.

## Watch the page with your own eyes

`--ui` opens a local Chromium window of Playwright, and it slows every action by 50 ms, so your eye follows
it. It applies your steps, then it waits for you. Press Enter to close the browser.

```bash
yarn browse components-accordions--accordion-story --ui --real-motion
```

That window is not the engine of CI. Trust it for a behaviour, never for a pixel. If the browser does not
start, run `yarn playwright install chromium`.

`--ui` needs a human. Do not use it in an automated run: it holds the browser until Enter, or for five minutes
when no terminal answers.

## Anything the command cannot express

Import `scripts/open-story.js` in a throwaway script at the root of the repository, so that `require`
resolves:

```js
const {openStory, measure} = require('./scripts/open-story');

const {page, errors, close} = await openStory('components-accordions--accordion-story', {
  device: 'DESKTOP',
  args: {title: 'Hello'},
});

await page.getByRole('button', {name: /Hello/}).first().click();
console.log(await measure(page, 'main'), errors);
await close();
```

`page` is a Playwright `Page`. `errors` collects from before the first navigation, because React logs its
warnings during the first render. Delete the script when you finish.

## Screenshot baselines

Never write a baseline by hand. Run the screenshot test of the repository in Docker, which matches CI:

```bash
yarn test-acceptance-docker src/<path>/__screenshot_tests__/<name>-screenshot-test.tsx
```

That command builds the static Storybook first, which takes some minutes. For many runs, start the server
once, build the static Storybook once, and connect to the server:

```bash
docker compose -f docker-compose.playwright.yml up -d --wait playwright
yarn storybook-static
PLAYWRIGHT_WS_ENDPOINT=ws://127.0.0.1:3000/ yarn test-acceptance <file> -g "<test title>"
```

- With `PLAYWRIGHT_WS_ENDPOINT`, the configuration serves the static Storybook. Build it again after each
  change to the source, and stop any server on port 6006 first.
- Filter with a file, `file:line`, or `-g`. Jest's `-t` does not exist in Playwright.
- To write a new baseline, add `--update-snapshots` to a filtered run, so that no other baseline changes.
- The configuration has `updateSnapshots: 'none'`, so a run without that flag fails on a missing baseline.

If a baseline file is new, say so, and let the author decide whether to keep it or to let CI write it.

## Troubleshooting

| Symptom                                                                              | Cause                                         | Action                                                                        |
| ------------------------------------------------------------------------------------ | --------------------------------------------- | ----------------------------------------------------------------------------- |
| `Storybook does not answer`                                                          | No server on port 6006                        | Run `yarn storybook`                                                          |
| The story does not exist                                                             | A guessed id                                  | Read `http://localhost:6006/index.json`                                       |
| `ECONNREFUSED 127.0.0.1:3000`                                                        | The `playwright` container stopped or crashed | Run `docker compose -f docker-compose.playwright.yml up -d --wait playwright` |
| `Target page, context or browser has been closed`, or every later test fails in 0 ms | The server crashed under x86_64 emulation     | Run the command again, which starts the server. Run the failed tests alone    |
| `Cannot start the local Chromium`                                                    | `--ui` and no local browser of Playwright     | Run `yarn playwright install chromium`                                        |
| `Cannot find module 'playwright'`                                                    | The script sits outside the repository        | Move it to the root of the repository                                         |
| A screenshot test shows old code                                                     | The static Storybook is stale                 | Run `yarn storybook-static` again                                             |
| `yarn` dies on a shell error                                                         | The shell of the agent loads `nvm` lazily     | Run `node scripts/browse-story.js …`                                          |
