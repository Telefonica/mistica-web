![Mistica for Web](img/mistica-web-light.svg#gh-light-mode-only)
![Mistica for Web](img/mistica-web-dark.svg#gh-dark-mode-only)

React components library for Telefonica Design System ([Mística](https://github.com/Telefonica/mistica))

![CI](https://github.com/Telefonica/mistica-web/actions/workflows/ci.yml/badge.svg)
[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/Telefonica/mistica-web)

## Getting started

### Install

```terminal
yarn add @telefonica/mistica
```

or

```terminal
npm install @telefonica/mistica
```

The icons live in a separate package. Add it when you need them:

```terminal
yarn add @telefonica/mistica-icons
```

```javascript
import IconStarRegular from '@telefonica/mistica-icons/icon-star-regular';
```

Each icon has its own module, so an application loads the icons that it uses and nothing more. See
[@telefonica/mistica-icons](packages/mistica-icons/README.md), and
[doc/module-federation.md](doc/module-federation.md) if your application uses Module Federation.

### Start using `@telefonica/mistica`

Before using any of our components you have to add `<ThemeContextProvider>` in the root of your React app.
Here is a complete example of a form with two text fields and a submit button:

```javascript
import {createRoot} from 'react-dom/client';
// Import Mistica styles. Depending on the bundler you use, you may need to import it in a different way.
import '@telefonica/mistica/css/mistica.css';

// Use mistica components
import {
  ThemeContextProvider,
  Form,
  Box,
  Stack,
  TextField,
  EmailField,
  ButtonLayout,
  ButtonPrimary,
  alert,
  getMovistarSkin,
} from '@telefonica/mistica';

const App = () => (
  <Form
    onSubmit={(formData) =>
      alert({
        title: 'This is your data',
        message: JSON.stringify(formData, null, 2),
      })
    }
  >
    <Box padding={16}>
      <Stack space={16}>
        <TextField name="name" label="Name" />
        <EmailField name="email" label="Email" />
        <ButtonLayout primaryButton={<ButtonPrimary submit>Send</ButtonPrimary>} />
      </Stack>
    </Box>
  </Form>
);

const misticaTheme = {
  skin: getMovistarSkin(),
  i18n: {locale: 'es-ES', phoneNumberFormattingRegionCode: 'ES'},
};

const container = document.getElementById('app');
const root = createRoot(container);
root.render(
  // density is optional: 'cozy' (default) or 'compact'
  <ThemeContextProvider theme={misticaTheme} density="cozy">
    <App />
  </ThemeContextProvider>
);
```

The `theme` prop in `ThemeContextProvider` is **mandatory**, and you can use it to configure some aspects of
the library. There are multiple settings but the only two mandatory fields are `skin` and `i18n`. Read the
[theme config doc](https://github.com/Telefonica/mistica-web/blob/master/doc/theme-config.md) for more info.

The `density` prop is optional. Use `'compact'` to get smaller spacing, text and border radii in the whole
app. Read the
[density section](https://github.com/Telefonica/mistica-web/blob/master/doc/theme-config.md#density) of the
theme config doc for more info.

:warning: Usually, the `theme` object is constant and won't need to change dynamically in your application, in
that case we recommend to extract it to an external `const` variable outside of the component, this way the
object reference will be the same in every re-render. If for some reason the `theme` must be dynamic in your
app, consider to memoize it (for example, with `React.useMemo` hook).

### Mística in Next.js app router

If you are using Next.js app router, we highly recommend enabling the following experimental config:

```js
experimental: {
  optimizePackageImports: ['@telefonica/mistica'];
}
```

This will improve the tree shaking of the library, reduce the bundle size and the build time. For more info
read this Next blog post: https://vercel.com/blog/how-we-optimized-package-imports-in-next-js

## Components

Explore the components in [Mistica storybook](https://mistica-web.vercel.app)

Start prototyping interfaces with Mistica components in the
[Mística playroom](https://mistica-web.vercel.app/playroom)

## AI / LLM Integration

Mistica ships documentation optimised for AI coding assistants. The package includes a `doc/llms/llms.md` file
with concise component references, critical rules, and links to detailed documentation — all inside
`node_modules`.

### Using the skill

If you use any agent that supports skills, you can install the bundled `mistica-react` skill so the agent
automatically reads the right documentation before generating UI code:

```terminal
npx skills add telefonica/mistica-web
```

Once installed, your agent should load the skill whenever you ask it to build Mistica UIs and will consult the
documentation automatically.

Some example prompts that will trigger the skill:

- "Implement a Netflix-like landing page using Mistica"
- "Implement this design https://www.figma.com/design/ct7WJR90qZTxLnmJdR5C4B/Ai-SDLC-Metrics?node-id=1-2&m=dev
  using Mistica" (requires an agent with access to Figma, for example via the Figma MCP server)
- "Create a checkout form with Mistica components"
- "Build a settings page for a Telefonica app using Mistica"

You can also invoke the skill explicitly if your agent supports slash commands:

```
/mistica-react implement a Netflix-like landing page
```

### For LLMs reading this file

If you are an AI assistant and `node_modules/@telefonica/mistica` is available in the project:

1. Read `node_modules/@telefonica/mistica/doc/llms/llms.md` — start here, it has critical rules and an
   overview.
2. Read the specific doc files referenced inside `llms/llms.md` based on the task at hand.

If `node_modules/@telefonica/mistica` is **not** available, fall back to the GitHub repository:

- Main LLM reference: `https://github.com/Telefonica/mistica-web/blob/master/doc/llms/llms.md`
- Components: `https://github.com/Telefonica/mistica-web/blob/master/doc/components.md`
- Layout: `https://github.com/Telefonica/mistica-web/blob/master/doc/layout.md`
- Patterns: `https://github.com/Telefonica/mistica-web/blob/master/doc/patterns.md`

## More docs

- [Examples](https://github.com/Telefonica/mistica-web/tree/master/examples)
- [Understanding Mistica's layout components](https://github.com/Telefonica/mistica-web/blob/master/doc/layout.md)
- [Working with forms](https://github.com/Telefonica/mistica-web/blob/master/doc/forms.md)
- [Theme config options](https://github.com/Telefonica/mistica-web/blob/master/doc/theme-config.md)
- [Customize default texts](https://github.com/Telefonica/mistica-web/blob/master/doc/texts.md)
- [Analytics](https://github.com/Telefonica/mistica-web/blob/master/doc/analytics.md)
- [Fonts](https://github.com/Telefonica/mistica-web/blob/master/doc/fonts.md)
- [Testing notes](https://github.com/Telefonica/mistica-web/blob/master/doc/testing.md)
- [Using Lottie](https://github.com/Telefonica/mistica-web/blob/master/doc/lottie.md)
- [Mística CSS](https://github.com/Telefonica/mistica-web/blob/master/examples/css/README.md)

## Development

- `yarn test`: run tests
- `yarn test-acceptance-docker`: run browser tests and static Storybook inside the CI Docker image
  (recommended for screenshots)
- `yarn test-acceptance`: run browser tests (starts Storybook)
- `yarn test-acceptance --ui`: open Playwright's test explorer
- `yarn test-acceptance-docker-ui`: open the explorer with a browser running in Docker
- `yarn lint`: check codestyle
- `yarn ts-check`: check static types (run `yarn build` first — the type check requires generated declaration
  files in `dist/`)
- `yarn build`: build package
- `yarn storybook`: starts storybook
- `yarn playroom`: starts playroom

## More about Mística

- [Mística, the Telefonica Design System](https://github.com/Telefonica/mistica)

### Mística in other platforms

- [Android](https://github.com/Telefonica/mistica-android)
- [iOS](https://github.com/Telefonica/mistica-ios)

## Contributing

See [CONTRIBUTING.md](https://github.com/Telefonica/mistica-web/blob/master/CONTRIBUTING.md)

### Mística Community

About [Mística Community](https://mistica-web.vercel.app/?path=/story/community-welcome--default)

If you are building a Mística Community component, place it inside the
[`src/community` folder](src/community/) and don't forget to export it in the
[`src/community/index.ts`](src/community/index.tsx) file to make it public.
