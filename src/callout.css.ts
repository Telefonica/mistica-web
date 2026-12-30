import {style, styleVariants} from '@vanilla-extract/css';
import {sprinkles} from './sprinkles.css';
import * as skin from './skins/skin-contract.css';
import {iconContainerSize, iconSize} from './icon-button.css';

export const container = style([
    sprinkles({
        display: 'flex',
        borderRadius: skin.vars.borderRadii.container,
        padding: 16,
        overflow: 'hidden',
    }),
    {
        minHeight: 56,
        flexWrap: 'wrap',
        rowGap: 16,
    },
]);

export const content = style([
    sprinkles({position: 'relative'}),
    {
        alignSelf: 'center',
        flex: '1 1 10rem',
        minWidth: 0,
        overflowWrap: 'anywhere',
    },
]);

export const closeButtonContainer = style([
    sprinkles({
        position: 'absolute',
        right: 0,
    }),
    {
        // Align the X with the text content
        top: '0.125rem',
    },
]);

export const closeButtonContainerSize = style({
    // IconButton's width and left padding
    width: `calc((${iconContainerSize.small} + ${iconSize.small}) / 2)`,
    // IconButton's height + extra space required to align the X with the text content
    height: `calc(${iconSize.small} + 0.125rem)`,
    flexShrink: 0,
});

export const background = styleVariants({
    'default-over-brand': [sprinkles({background: skin.vars.colors.backgroundContainer})],
    'default-over-negative': [sprinkles({background: skin.vars.colors.backgroundContainer})],
    'default-over-alternative': [
        sprinkles({background: skin.vars.colors.backgroundContainerAlternativeOverAlternative}),
    ],
    'default-over-default': [sprinkles({background: skin.vars.colors.backgroundContainerAlternative})],
    'default-over-media': [sprinkles({background: skin.vars.colors.backgroundContainer})],

    'brand-over-brand': [sprinkles({background: skin.vars.colors.backgroundContainerAlternativeOverBrand})],
    'brand-over-negative': [sprinkles({background: skin.vars.colors.backgroundContainerBrandOverInverse})],
    'brand-over-alternative': [sprinkles({background: skin.vars.colors.backgroundContainerBrand})],
    'brand-over-default': [sprinkles({background: skin.vars.colors.backgroundContainerBrand})],
    'brand-over-media': [sprinkles({background: skin.vars.colors.backgroundContainerBrand})],
});
