import {createVar, style} from '@vanilla-extract/css';
import {sprinkles} from './sprinkles.css';
import {vars as skinVars} from './skins/skin-contract.css';
import * as mq from './media-queries.css';

const top = createVar();
const left = createVar();
const width = createVar();
const maxHeight = createVar();
const maxWidth = createVar();
const transformOrigin = createVar();

const MENU_MIN_WIDTH = 136;
export const MENU_MAX_WIDTH = 280;

export const vars = {
    top,
    left,
    width,
    maxHeight,
    maxWidth,
    transformOrigin,
};

export const menuContainer = style([
    sprinkles({
        padding: 8,
        background: skinVars.colors.backgroundContainer,
        borderRadius: skinVars.borderRadii.popup,
        display: 'flex',
        flexDirection: 'column',
        position: 'absolute',
    }),
    {
        top,
        left,
        width,
        minWidth: `min(${MENU_MIN_WIDTH}px, ${maxWidth})`,
        maxWidth: `min(${MENU_MAX_WIDTH}px, ${maxWidth})`,
        maxHeight,
        transformOrigin,
        listStyleType: 'none',
        margin: 0,
        overflowY: 'auto',
        boxShadow: `0 0 0 1px ${skinVars.colors.popupBorder}, 0px 2px 4px rgba(0,0,0,0.2)`,
    },
]);

export const menuTransitionClasses = {
    enter: style({
        opacity: 0,
        transform: 'scale(0)',
    }),
    enterActive: style({
        opacity: 1,
        transform: 'scale(1)',
        transition: 'opacity .12s linear,transform .12s cubic-bezier(0,0,.2,1)',
    }),
    exit: style({
        opacity: 1,
    }),
    exitActive: style({
        opacity: 0,
        transition: 'opacity .12s linear',
    }),
};

export const menuItem = style({
    userSelect: 'none',
    transition: 'background-color 0.1s ease-in-out',
    borderRadius: skinVars.borderRadii.popup,
    backgroundColor: 'transparent',
    '@media': {
        [mq.touchableOnly]: {
            transition: 'none',
        },
    },
});

export const menuItemFocused = style({
    ':focus-within': {
        backgroundColor: skinVars.colors.backgroundContainerHover,
    },
    selectors: {
        '&:focus-within:active': {
            backgroundColor: skinVars.colors.backgroundContainerPressed,
        },
    },
    '@media': {
        [mq.touchableOnly]: {
            selectors: {
                '&:focus-within': {
                    backgroundColor: 'transparent',
                },
            },
        },
    },
});

export const menuItemFocusedDestructive = style({
    ':focus-within': {
        backgroundColor: skinVars.colors.buttonLinkDangerBackgroundPressed,
    },
    selectors: {
        '&:focus-within:active': {
            backgroundColor: skinVars.colors.buttonLinkDangerBackgroundPressed,
        },
    },
    '@media': {
        [mq.touchableOnly]: {
            selectors: {
                '&:focus-within': {
                    backgroundColor: 'transparent',
                },
            },
        },
    },
});

export const menuItemEnabled = style({
    '@media': {
        [mq.touchableOnly]: {
            selectors: {
                '&:active:not([menuItemDisabled])': {
                    backgroundColor: skinVars.colors.backgroundContainerPressed,
                },
            },
        },
    },
});

export const menuItemDisabled = style({
    userSelect: 'none',
    opacity: 0.5,
});

export const menuSectionDivider = style([
    sprinkles({paddingY: 8}),
    {
        ':last-child': {
            display: 'none',
        },
    },
]);

export const itemContent = style({
    display: 'flex',
    alignItems: 'center',
});

export const itemTextContent = style({
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
});

export const assetContainer = style({
    display: 'flex',
    paddingRight: 8,
});
