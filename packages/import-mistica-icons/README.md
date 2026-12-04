# import-mistica-icons

Imports all icons from [`mistica-icons`](https://github.com/Telefonica/mistica-icons) and converts them into
React components.

Use this script to get latest changes from `mistica-icons` repository.

## Usage

Execute:

```sh
yarn start
```

## Deduplication

The generator compares the JSX after SVG conversion, including the view box and all SVG attributes. Identical
content is emitted once per component. Skin selection still uses the original ordered, case-insensitive prefix
matches and fallback; `useTheme` is omitted only when every skin shares the same content.

Within one icon concept, weight variants with exactly the same skin selection and JSX share an implementation
with an explicit preference for `regular`, then `light`, then `filled`. The comparison runs before the
component template and prettier, so only the shared implementation is formatted; the other weights re-export
it. Every public icon module remains available. Different concepts and visually similar but nonidentical
artwork stay separate.

The generator warns about unknown skin folders, repeats the warnings next to the final `Done!` message, and
continues with a deterministic fallback order. Known skins have explicit priorities, including
`vivo-evolution` before `vivo`.

Run the generator tests from the repository root with:

```sh
yarn test packages/import-mistica-icons/__tests__/deduplicate-icons-test.tsx
```
