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

Within one icon concept, weight variants with exactly the same generated component source (apart from the
component name) reexport the first implementation in alphabetical filename order. Every public icon module
remains available. Different concepts and visually similar but nonidentical artwork stay separate.

Run the generator tests from this directory with:

```sh
yarn test
```
