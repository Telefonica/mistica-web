import {addons} from 'storybook/preview-api';
import '../assets/fonts/roboto-font.css';
import '../assets/fonts/vivo-font.css';
import '../assets/fonts/telefonica-font.css';
import '../assets/fonts/onair-font.css';
import '../assets/fonts/movistar-font.css';
import './css/main.css';
import * as React from 'react';
import {
    ThemeContextProvider,
    MOVISTAR_SKIN,
    VIVO_SKIN,
    VIVO_EVOLUTION_SKIN,
    O2_SKIN,
    TELEFONICA_SKIN,
    BLAU_SKIN,
    skinVars,
    OverscrollColorProvider,
    ESIMFLAG_SKIN,
} from '../src';
import {CYBER_SKIN} from '../src/community/skins/cyber-skin';
import {AVAILABLE_THEMES, Movistar} from './themes';
import {getPlatform} from '../src/utils/platform';

import type {Preview} from '@storybook/react-vite';
import type {Decorator} from '@storybook/react';
import type {ColorScheme, Density, ThemeConfig} from '../src';

type Platform = 'android' | 'desktop' | 'ios';

const getSkin = (searchParams: URLSearchParams) => {
    const qsSkin = searchParams.get('skin');
    return [
        MOVISTAR_SKIN,
        O2_SKIN,
        VIVO_SKIN,
        VIVO_EVOLUTION_SKIN,
        TELEFONICA_SKIN,
        BLAU_SKIN,
        ESIMFLAG_SKIN,
        CYBER_SKIN,
    ].find((skin) => skin === qsSkin);
};

const getColorScheme = (searchParams: URLSearchParams): ColorScheme | undefined => {
    const colorScheme = searchParams.get('colorScheme');
    return colorScheme === 'light' || colorScheme === 'dark' || colorScheme === 'auto'
        ? colorScheme
        : undefined;
};

const getDensityByValue = (value?: string | null): Density | undefined =>
    value === 'cozy' || value === 'compact' ? value : undefined;

const getPlatformByValue = (value?: string | null): Platform | undefined => {
    if (value === 'ios' || value === 'android' || value === 'desktop') {
        return value;
    }

    return value === 'auto' ? getPlatform() : undefined;
};

const getPlatformByUrl = (searchParams: URLSearchParams): Platform | undefined => {
    return getPlatformByValue(searchParams.get('platform'));
};

const getTheme = (
    selectedSkin?: string,
    selectedPlatform?: Platform,
    selectedColorScheme?: ColorScheme,
    defaultSnackbarPosition?: ThemeConfig['defaultSnackbarPosition']
): ThemeConfig => {
    const themeConfig =
        AVAILABLE_THEMES.find(({skin: skinConfig}) => skinConfig.name === selectedSkin) || Movistar;
    return {
        ...themeConfig,
        defaultSnackbarPosition,
        ...(selectedColorScheme ? {colorScheme: selectedColorScheme} : {}),
        ...(selectedPlatform
            ? {
                  platformOverrides: {
                      platform: selectedPlatform,
                      insideNovumNativeApp: selectedPlatform !== 'desktop',
                  },
              }
            : {}),
        dimensions: {
            headerMobileHeight: 'mistica',
        },
    };
};

const MisticaThemeProvider = ({
    Story,
    context,
}: {
    Story: Parameters<Decorator>[0];
    context: Parameters<Decorator>[1];
}): React.ReactElement => {
    const searchParams = new URLSearchParams(location.search);
    const [skin, setSkin] = React.useState(getSkin(searchParams));
    const [platform, setPlatform] = React.useState(getPlatformByUrl(searchParams));
    const [colorScheme, setColorScheme] = React.useState(getColorScheme(searchParams));
    const [density, setDensity] = React.useState(getDensityByValue(searchParams.get('density')));

    const isStoryOnNewTab = window.frameElement === null;
    const defaultSnackbarPosition =
        context.args.defaultSnackbarPosition === 'default' ? undefined : context.args.defaultSnackbarPosition;
    const theme = React.useMemo(
        () => getTheme(skin as string, platform, colorScheme, defaultSnackbarPosition),
        [skin, platform, colorScheme, defaultSnackbarPosition]
    );

    const handlePlatformSelected = React.useCallback((value: string) => {
        setPlatform(getPlatformByValue(value));
    }, []);

    const handleDensitySelected = React.useCallback((value: string) => {
        setDensity(getDensityByValue(value));
    }, []);

    React.useEffect(() => {
        const channel = addons.getChannel();
        channel.on('skin-selected', setSkin);
        channel.on('color-scheme-selected', setColorScheme);
        channel.on('platform-selected', handlePlatformSelected);
        channel.on('density-selected', handleDensitySelected);

        channel.emit('story-mounted');

        return () => {
            channel.off('skin-selected', setSkin);
            channel.off('color-scheme-selected', setColorScheme);
            channel.off('platform-selected', handlePlatformSelected);
            channel.off('density-selected', handleDensitySelected);
        };
    }, [handlePlatformSelected, handleDensitySelected]);

    return (
        <React.StrictMode>
            {/**
             * Avoid rendering story until storybook addons finish loading skin, color scheme and platform.
             * If story is opened in a new tab, we always render it because the addons don't exist in there.
             */}
            {((skin && colorScheme && platform) || isStoryOnNewTab) && (
                <ThemeContextProvider theme={theme} density={density}>
                    <OverscrollColorProvider>
                        {(skin === VIVO_SKIN || skin === VIVO_EVOLUTION_SKIN) && (
                            <style>{`body {font-family: "Vivo Type"}`}</style>
                        )}
                        {skin === TELEFONICA_SKIN && <style>{`body {font-family: "Telefonica Sans"}`}</style>}
                        {(skin === O2_SKIN || skin === ESIMFLAG_SKIN) && (
                            <style>{`body {font-family: "On Air"}`}</style>
                        )}
                        {skin === MOVISTAR_SKIN && <style>{`body {font-family: "Movistar Sans"}`}</style>}
                        <Story {...context} />
                    </OverscrollColorProvider>
                </ThemeContextProvider>
            )}
        </React.StrictMode>
    );
};

const withMisticaThemeProvider: Decorator = (Story, context) => (
    <MisticaThemeProvider Story={Story} context={context} />
);

const Styles = () => {
    const [fontSize, setFontSize] = React.useState(16);
    React.useEffect(() => {
        const channel = addons.getChannel();
        channel.on('font-size-selected', setFontSize);

        return () => {
            channel.off('font-size-selected', setFontSize);
        };
    }, []);
    const fontSizeStyle = `html {font-size: ${fontSize}px}`;
    const bodyBackground = `body {background: ${skinVars.colors.background}}`;
    return <style>{`${fontSizeStyle} ${bodyBackground}`}</style>;
};

const withLayoutDecorator: Decorator = (Story, context) => {
    const isFullscreen = !!context?.parameters?.fullScreen;
    return (
        <>
            <Styles />
            {/* role main required by accessibility rules */}
            <main lang="en" style={{padding: isFullscreen ? 0 : 16}}>
                <Story {...context} />
            </main>
        </>
    );
};

const decorators = [withLayoutDecorator, withMisticaThemeProvider];

const parameters = {
    // https://storybook.js.org/docs/react/configure/story-layout
    layout: 'fullscreen',

    // https://storybook.js.org/docs/7.2/react/writing-stories/naming-components-and-hierarchy#sorting-stories
    options: {
        storySort: {
            method: 'alphabetical',
            order: [
                'Welcome',
                'Components',
                'Patterns',
                'Layout',
                'Icons',
                'Utilities',
                'Hooks',
                'Mística Lab',
                'Community',
                ['Welcome', '*'],
            ],
        },
    },

    controls: {
        matchers: {
            color: /(background|color)$/i,
            date: /Date$/i,
        },
        /** Disable the "You modified this story. Do you want to save your changes?" dialog */
        disableSaveFromUI: true,
    },

    /** Hide actions tab */
    actions: {
        disable: true,
    },
};

const preview: Preview = {
    parameters,
    decorators,
};

export default preview;
