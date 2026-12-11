# Theme config

The `ThemeContextProvider` component receives a `theme` prop where you can customize some aspects of the lib.
The `theme` prop must have the following type:

```ts
type SnackbarPosition =
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'top-left'
  | 'top-right';

type ThemeConfig = {
  skin: Skin;
  colorScheme?: ColorScheme;
  i18n: {
    locale: Locale;
    phoneNumberFormattingRegionCode: RegionCode;
  };
  platformOverrides?: {
    platform?: 'ios' | 'android';
    insideNovumNativeApp?: boolean;
    userAgent?: string;
  };
  texts?: Partial<Dictionary>;
  analytics?: {
    logEvent: (event: TrackingEvent) => Promise<void>;
    eventFormat?: 'universal-analytics' | 'google-analytics-4';
    trackEventsByDefault?: boolean;
  };
  Link?: LinkComponent;
  useHrefDecorator: () => (href: string) => string;
  preventCopyInFormFields?: boolean;
  defaultSnackbarPosition?: SnackbarPosition;
};
```

Only `skin` and `i18n` are mandatory.

Here is a description of every attribute:

- `skin`: determines the look and feel used by the lib (colors, font weight, etc). You can use
  `getMovistarSkin`, `getVivoSkin` to use a specific skin or `getSkinByName`. You can also create your own
  custom skin.
- `colorScheme`: used to enable/disable the dark mode support. It can be `'light'` (force light mode),
  `'dark'` (force dark mode), or `'auto'` (uses OS/browser settings, this is the default behavior). We
  recommend using the default setting (`'auto'`) if you want to support dark mode in your app.
- `i18n`: we use this to localize some messages or formatting dates phone numbers, etc.
  - `locale`: a valid locale (language and region codes separated by `'-'`). For example `'es-ES'`.
  - `phoneNumberFormattingRegionCode`: region code used to format phone numbers (for example in
    `PhoneNumberField`).
- `platformOverrides?`:
  - `platform?`: the lib applies some style differences depending on the current platform.
    `@telefonica/mistica` will try to automatically detect the platform, but you can manually set this setting
    to `'ios'` or `'android'`
  - `insideNovumNativeApp?:` some components have different behavior if the web is running inside a webview in
    the native Novum App. The lib can autodetect it, but you can force it by setting this to `true`.
  - `userAgent:` **IMPORTANT** In case you are using SSR, you should set this value with the user-agent header
    you receive on every request to your server, otherwise the server-side render won't take the user agent
    into account.
- `texts?`: some copies you can customize. See [texts doc](./texts.md).
- `t`: this is the translate funtion. It accepts a token as exported by `textTokens`. See
  [texts doc](./texts.md).
- `analytics?`: see [analytics docs](./analytics.md).
- `Link?`: the `Link` component you want to use by Touchables that use the prop `to`. By default, the lib uses
  an anchor tag (`<a>`). Use this prop to use the Link component from ReactRouter, Next.js or any other
  library. Please read the [LinkComponent](#linkcomponent) section for more info.
- `useHrefDecorator`: it is a React hook that a function that takes a `href` and returns a new `href`. This is
  useful to automatically add parameters to the `href` being used in Touchable components (for example, to add
  a `utm_source` parameter to the `href`).
- `preventCopyInFormFields?`: this is used as the default value for `preventCopy` prop in form fields. `false`
  by default.
- `defaultSnackbarPosition?`: default desktop position for `<Snackbar>` and `openSnackbar`. Supports
  `bottom-center`, `bottom-left`, `bottom-right`, `top-center`, `top-left` and `top-right`. An explicit
  `position` takes precedence. The library default is `bottom-center`. On mobile and tablet, Snackbars always
  appear at the bottom.

```tsx
<ThemeContextProvider theme={{...theme, defaultSnackbarPosition: 'top-right'}}>
  <App />
</ThemeContextProvider>
```

## Density

The density is not part of the `theme` object. It is a separate prop of `ThemeContextProvider`:

```tsx
<ThemeContextProvider theme={theme} density="compact">
  <App />
</ThemeContextProvider>
```

- `density?`: `'cozy'` (default) or `'compact'`. The compact density uses smaller spacing, text presets and
  border radii. The skin defines the values of each density.

Use `DensityProvider` to change the density of a part of your app only, and `useDensity` to read the current
density:

```tsx
import {DensityProvider, useDensity} from '@telefonica/mistica';

const DensityLabel = () => {
  const density = useDensity(); // 'cozy' | 'compact'
  return <Text2 regular>{density}</Text2>;
};

<ThemeContextProvider theme={theme}>
  <DensityLabel /> {/* cozy */}
  <DensityProvider density="compact">
    <DensityLabel /> {/* compact */}
  </DensityProvider>
</ThemeContextProvider>;
```

`DensityProvider` renders a wrapper `div` with `display: contents`, so it does not change the layout.

## LinkComponent

You can use a custom component or use a built in one. Mistica has built in support for: `Next12`, `Next13`,
`Next14`, `Next16`, `ReactRouter5` and `ReactRouter6`.

### Next example

```ts
import Link from 'next/link';

const theme: ThemeConfig = {
  ...
  Link: {type: 'Next16', Component: Link}
}
```

### React Router example

```ts
import {Link} from 'react-router-dom';

const theme: ThemeConfig = {
  ...
  Link: {type: 'ReactRouter6', Component: Link}
}
```

## Create a custom skin

If your app doesn't follow the branding of mistica builtin skins (Movistar, Vivo, O2, Telefonica, etc.), you
can still use mistica with your custom skin. Just import the `Skin` type and create a new skin config that
implements the `Skin` interface (you need to define all the required color constants):

If you need to customize default component colors, border radii, or similar visual tokens and there is no
component prop for that, prefer a custom skin over ad hoc CSS/style overrides. You can:

- start from a built-in skin like `getMovistarSkin()` and override the tokens you need
- start from a built-in palette export like `movistarPalette`
- define your own palette/colors from scratch

```ts
import type {Skin} from '@telefonica/mistica';

const skin: Skin = {
  name: 'your skin name',
  colors: {
    // define here the required color constants
  },
  darkModeColors: {
    // optionally define here the color constant overrides for dark mode
  },
};

<ThemeContextProvider
  theme={{
    skin,
    i18n: {
      locale: 'es-ES',
      phoneNumberFormattingRegionCode: 'ES',
    },
  }}
>
  <App />
</ThemeContextProvider>;
```

You can also extend an existing skin instead of defining everything from scratch:

```ts
import {getMovistarSkin, movistarPalette, type Skin} from '@telefonica/mistica';

const baseSkin = getMovistarSkin();
const palette = {
  ...movistarPalette,
  brandPrimary: '#0050D8',
};

const skin: Skin = {
  ...baseSkin,
  name: 'Acme',
  colors: {
    ...baseSkin.colors,
    brand: palette.brandPrimary,
    backgroundBrand: palette.brandPrimary,
    backgroundBrandTop: palette.brandPrimary,
    backgroundBrandBottom: palette.blue800,
    buttonPrimaryBackground: palette.brandPrimary,
    buttonPrimaryBackgroundHover: palette.blue800,
    buttonPrimaryBackgroundPressed: palette.blue800,
    textButtonPrimary: palette.white,
  },
};
```

If you also need different default radii, override `borderRadii` in the custom skin rather than setting border
radius ad hoc in component styles.

In `textPresets`, `borderRadii` and `spacing`, a value can change with the [density](#density). Use the
`{density: {cozy, compact}}` form. The `cozy` value is mandatory, and the compact density uses it when you do
not give a `compact` value:

```ts
const skin: Skin = {
  ...baseSkin,
  textPresets: {
    ...baseSkin.textPresets,
    cardTitleDefault: {
      lineHeight: {desktop: {density: {cozy: 24, compact: 22}}, mobile: 22},
      size: {desktop: {density: {cozy: 18, compact: 16}}, mobile: 16},
    },
  },
};
```

You can see an example in the [examples folder](../examples/custom-skin/).
