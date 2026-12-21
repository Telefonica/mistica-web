# useful commands

```
yarn storybook
yarn playroom
yarn ts-check
yarn lint
```

# codestyle
## critical
- NEVER import `@vanilla-extract/css` in `.tsx` files (only in `.css.ts`)
- NEVER import `**/sprinkles.css` in `.tsx` files
- Always namespace React hooks: `React.useState`, `React.useEffect`
- Wrap unit tests with `ThemeContextProvider` + `makeTheme()`
- Prefer semantic queries (`getByRole`, `getByLabelText`) over `getByTestId`

## conventions
- `type` over `interface`, `export type` for types, `'use client';` for client components

## Readability
- Keep vertical rhythm: use blank lines to separate logical steps, especially after guard clauses and before
  derived values or state updates. Keep closely related statements together and follow the surrounding style.

## Conventions
- Read [CONTRIBUTING](./CONTRIBUTING.md) before creating a PR or contributing to Mistica repo;
- Always add the `AI` label to PRs where the code was written by an AI agent.

# Documentation
- **Do NOT read all docs upfront**
- When working on a task, use this map to find and read only the docs relevant to your task:
```
internal-doc/
└── testing/
    └── no-branching-in-tests.md
```