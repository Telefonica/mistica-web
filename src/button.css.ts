import {style, globalStyle, styleVariants, createVar} from '@vanilla-extract/css';
import {sprinkles} from './sprinkles.css';
import {vars} from './skins/skin-contract.css';
import * as mq from './media-queries.css';
import {pxToRem} from './utils/css';

import type {ComplexStyleRule, StyleRule} from '@vanilla-extract/css';

const minWidth = createVar();
export const buttonVars = {minWidth};

const colorTransitionTiming = '0.1s ease-in-out';

export const buttonMinWidth = {
    default: '104px',
    small: '80px',
};

export const linkMinWidth = {
    default: '24px',
    small: '24px',
};

export const borderSize = '1.5px';
export const iconMargin = '8px';
export const chevronMarginLeft = '2px';

export const iconSize = {
    default: pxToRem(24),
    small: pxToRem(20),
};

export const spinnerSize = {
    default: pxToRem(20),
    small: pxToRem(16),
};

export const buttonPaddingLeft = {
    default: `calc(${vars.spacing.buttonDefaultPadding.left} - ${borderSize})`,
    small: `calc(${vars.spacing.buttonSmallPadding.left} - ${borderSize})`,
};

export const buttonPaddingRight = {
    default: `calc(${vars.spacing.buttonDefaultPadding.right} - ${borderSize})`,
    small: `calc(${vars.spacing.buttonSmallPadding.right} - ${borderSize})`,
};

export const buttonPaddingTop = {
    default: `calc(${vars.spacing.buttonDefaultPadding.top} - ${borderSize})`,
    small: `calc(${vars.spacing.buttonSmallPadding.top} - ${borderSize})`,
};

export const buttonPaddingBottom = {
    default: `calc(${vars.spacing.buttonDefaultPadding.bottom} - ${borderSize})`,
    small: `calc(${vars.spacing.buttonSmallPadding.bottom} - ${borderSize})`,
};

const smallButtonHeight = `calc(${pxToRem(20)} + ${buttonPaddingTop.small} + ${buttonPaddingBottom.small} + ${borderSize} + ${borderSize})`;
const minTouchableAreaHeight = '48px';
const smallTouchableAreaExtraSpace = `max(0px, calc((${minTouchableAreaHeight} - ${smallButtonHeight}) / 2))`;

const disabledStyle = {opacity: 0.5};

export const isLoading = style({});

export const smallTouchableContainer = style({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: smallButtonHeight,
    overflow: 'visible',
    verticalAlign: 'bottom',
});

export const smallTouchableArea = style([
    sprinkles({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: 'none',
        background: 'transparent',
        padding: 0,
    }),
    {
        borderRadius: vars.borderRadii.button,
        overflow: 'visible',
        width: '100%',
        '@media': {
            [mq.touchableOnly]: {
                selectors: {
                    [`${smallTouchableContainer} > &`]: {
                        paddingTop: smallTouchableAreaExtraSpace,
                        paddingBottom: smallTouchableAreaExtraSpace,
                        marginTop: `calc(-1 * ${smallTouchableAreaExtraSpace})`,
                        marginBottom: `calc(-1 * ${smallTouchableAreaExtraSpace})`,
                    },
                },
            },
        },
    },
]);

export const smallTouchableVisual = style({
    width: '100%',
    pointerEvents: 'none',
});

const button = style([
    sprinkles({
        display: 'inline-block',
        position: 'relative',
        width: 'auto',
        borderRadius: vars.borderRadii.button,
        overflow: 'hidden',
        padding: 0,
    }),
    {
        minWidth: buttonVars.minWidth,
        border: `${borderSize} solid transparent`,
        transition: `background-color ${colorTransitionTiming}, color ${colorTransitionTiming}, border-color ${colorTransitionTiming}`,

        selectors: {
            [`&[disabled]:not(${isLoading})`]: disabledStyle,
            [`${smallTouchableArea}[disabled]:not(${isLoading}) &`]: disabledStyle,
        },
        '@media': {
            [mq.touchableOnly]: {
                transition: 'none',
            },
        },
    },
]);

export const small = style({});
export const smallLink = style({});

export const slideSwap = style({
    width: '100%',
    verticalAlign: 'top',
});

export const loadingContent = style([
    sprinkles({
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
    }),
    {
        paddingLeft: buttonPaddingLeft.default,
        paddingRight: buttonPaddingRight.default,

        selectors: {
            [`${small} &`]: {
                paddingLeft: buttonPaddingLeft.small,
                paddingRight: buttonPaddingRight.small,
            },
        },
    },
]);

export const textContent = style([
    sprinkles({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
    }),
    {
        padding: `${buttonPaddingTop.default} ${buttonPaddingRight.default} ${buttonPaddingBottom.default} ${buttonPaddingLeft.default}`, // height 48 in cozy density

        selectors: {
            [`${small} &`]: {
                padding: `${buttonPaddingTop.small} ${buttonPaddingRight.small} ${buttonPaddingBottom.small} ${buttonPaddingLeft.small}`, // height 32
            },
        },
    },
]);

globalStyle(`${textContent} svg`, {
    display: 'block',
});

export const text = style({
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    lineHeight: 0,
});

const inlineChevronAdvance = `calc(${chevronMarginLeft} + 0.5em)`;

export const textWithInlineChevron = style({
    paddingRight: inlineChevronAdvance,
});

export const inlineChevron = style({
    display: 'inline-block',
    marginLeft: chevronMarginLeft,
    marginRight: `calc(-1 * ${inlineChevronAdvance})`,
});

const interactiveStyles = ({active, hover = active}: {active: StyleRule; hover?: StyleRule}): StyleRule => ({
    selectors: {
        '&:not([disabled]):active': active,
        [`${smallTouchableArea}:not([disabled]):active &`]: active,
    },

    '@media': {
        [mq.supportsHover]: {
            selectors: {
                '&:hover:not([disabled])': hover,
                [`${smallTouchableArea}:hover:not([disabled]) &`]: hover,
                '&:not([disabled]):active': active,
                [`${smallTouchableArea}:not([disabled]):active &`]: active,
            },
        },
    },
});

const lightPrimary: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonPrimary,
        background: vars.colors.buttonPrimaryBackground,
    }),
    interactiveStyles({
        active: {backgroundColor: vars.colors.buttonPrimaryBackgroundPressed},
        hover: {backgroundColor: vars.colors.buttonPrimaryBackgroundHover},
    }),
];

const lightPrimaryOverBrand: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonPrimaryBrand,
        background: vars.colors.buttonPrimaryBackgroundBrand,
    }),
    interactiveStyles({
        active: {
            backgroundColor: vars.colors.buttonPrimaryBackgroundBrandPressed,
            color: vars.colors.textButtonPrimaryBrandPressed,
        },
    }),
];

const lightPrimaryOverNegative: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonPrimaryNegative,
        background: vars.colors.buttonPrimaryBackgroundNegative,
    }),
    interactiveStyles({
        active: {
            backgroundColor: vars.colors.buttonPrimaryBackgroundNegativePressed,
            color: vars.colors.textButtonPrimaryNegativePressed,
        },
    }),
];

const lightPrimaryMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonPrimaryMedia,
        background: vars.colors.buttonPrimaryBackgroundMedia,
    }),
    interactiveStyles({
        active: {
            backgroundColor: vars.colors.buttonPrimaryBackgroundMediaPressed,
            color: vars.colors.textButtonPrimaryMediaPressed,
        },
    }),
];

const lightSecondary: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonSecondary,
        background: vars.colors.buttonSecondaryBackgroundBrand,
    }),
    {
        borderColor: vars.colors.buttonSecondaryBorder,
    },
    interactiveStyles({
        active: {
            color: vars.colors.textButtonSecondaryPressed,
            borderColor: vars.colors.buttonSecondaryBorderPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundPressed,
        },
        hover: {
            color: vars.colors.textButtonSecondaryPressed,
            borderColor: vars.colors.buttonSecondaryBorderPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundHover,
        },
    }),
];

const lightSecondaryOverBrand: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonSecondaryBrand,
        background: vars.colors.buttonSecondaryBackgroundBrand,
    }),
    {
        borderColor: vars.colors.buttonSecondaryBorderBrand,
    },
    interactiveStyles({
        active: {
            borderColor: vars.colors.buttonSecondaryBorderBrandPressed,
            color: vars.colors.textButtonSecondaryBrandPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundBrandPressed,
        },
        hover: {
            borderColor: vars.colors.buttonSecondaryBorderBrandPressed,
            color: vars.colors.textButtonSecondaryBrandPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundBrandHover,
        },
    }),
];

const lightSecondaryOverNegative: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonSecondaryNegative,
        background: 'transparent',
    }),
    {
        borderColor: vars.colors.buttonSecondaryBorderNegative,
    },
    interactiveStyles({
        active: {
            borderColor: vars.colors.buttonSecondaryBorderNegativePressed,
            color: vars.colors.textButtonSecondaryNegativePressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundNegativePressed,
        },
        hover: {
            borderColor: vars.colors.buttonSecondaryBorderNegativePressed,
            color: vars.colors.textButtonSecondaryNegativePressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundNegativeHover,
        },
    }),
];

const lightSecondaryMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonSecondaryMedia,
        background: vars.colors.buttonSecondaryBackgroundBrand,
    }),
    {
        borderColor: vars.colors.buttonSecondaryBorderMedia,
    },
    interactiveStyles({
        active: {
            borderColor: vars.colors.buttonSecondaryBorderMediaPressed,
            color: vars.colors.textButtonSecondaryMediaPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundMediaPressed,
        },
        hover: {
            borderColor: vars.colors.buttonSecondaryBorderMediaPressed,
            color: vars.colors.textButtonSecondaryMediaPressed,
            backgroundColor: vars.colors.buttonSecondaryBackgroundMediaHover,
        },
    }),
];

const danger: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonPrimary,
        background: vars.colors.buttonDangerBackground,
    }),
    interactiveStyles({
        active: {backgroundColor: vars.colors.buttonDangerBackgroundPressed},
        hover: {backgroundColor: vars.colors.buttonDangerBackgroundHover},
    }),
];

const dangerMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textButtonDangerMedia,
        background: vars.colors.buttonDangerBackgroundMedia,
    }),
    interactiveStyles({
        active: {
            backgroundColor: vars.colors.buttonDangerBackgroundPressed,
            color: vars.colors.textButtonPrimary,
        },
        hover: {
            backgroundColor: vars.colors.buttonDangerBackgroundHover,
            color: vars.colors.textButtonPrimary,
        },
    }),
];

export const defaultLink: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLink,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkBackgroundPressed}}),
];

export const defaultLinkOverBrand: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkBrand,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkBackgroundBrandPressed}}),
];

export const defaultLinkOverNegative: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkNegative,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkBackgroundNegativePressed}}),
];

export const defaultLinkMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkMedia,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkBackgroundMediaPressed}}),
];

const dangerLink: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDanger,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundPressed}}),
];

const dangerLinkOverBrand: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDanger,
        background: vars.colors.buttonLinkDangerBackgroundBrand,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundBrandPressed}}),
];

const dangerLinkOverNegative: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDanger,
        background: vars.colors.buttonLinkDangerBackgroundNegative,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundNegativePressed}}),
];

const dangerLinkMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDangerMedia,
        background: vars.colors.buttonLinkDangerBackgroundMedia,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundMediaPressed}}),
];

const dangerLinkOverBrandDark: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDanger,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundBrandPressed}}),
];

const dangerLinkOverNegativeDark: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkDanger,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkDangerBackgroundNegativePressed}}),
];

const neutralLink: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkNeutral,
        background: 'transparent',
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkNeutralBackgroundPressed}}),
];

const neutralLinkOverBrand: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkNeutralBrand,
        background: vars.colors.buttonLinkNeutralBackgroundBrand,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkNeutralBackgroundBrandPressed}}),
];

const neutralLinkOverNegative: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkNeutralNegative,
        background: vars.colors.buttonLinkNeutralBackgroundNegative,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkNeutralBackgroundNegativePressed}}),
];

const neutralLinkMedia: ComplexStyleRule = [
    button,
    sprinkles({
        color: vars.colors.textLinkNeutralMedia,
        background: vars.colors.buttonLinkNeutralBackgroundMedia,
    }),
    interactiveStyles({active: {backgroundColor: vars.colors.buttonLinkNeutralBackgroundMediaPressed}}),
];

export const buttonVariants = styleVariants({
    primary: lightPrimary,
    secondary: lightSecondary,
    danger,
    link: defaultLink,
    linkDanger: dangerLink,
    linkDangerDark: dangerLink,
    linkNeutral: neutralLink,
});

export const overBrandButtonVariants = styleVariants({
    primary: lightPrimaryOverBrand,
    secondary: lightSecondaryOverBrand,
    danger,
    link: defaultLinkOverBrand,
    linkDanger: dangerLinkOverBrand,
    linkDangerDark: dangerLinkOverBrandDark,
    linkNeutral: neutralLinkOverBrand,
});

export const overNegativeButtonVariants = styleVariants({
    primary: lightPrimaryOverNegative,
    secondary: lightSecondaryOverNegative,
    danger,
    link: defaultLinkOverNegative,
    linkDanger: dangerLinkOverNegative,
    linkDangerDark: dangerLinkOverNegativeDark,
    linkNeutral: neutralLinkOverNegative,
});

export const overMediaButtonVariants = styleVariants({
    primary: lightPrimaryMedia,
    secondary: lightSecondaryMedia,
    danger: dangerMedia,
    link: defaultLinkMedia,
    linkDanger: dangerLinkMedia,
    linkDangerDark: dangerLinkMedia,
    linkNeutral: neutralLinkMedia,
});
