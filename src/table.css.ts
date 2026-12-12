import {createVar, fallbackVar, globalStyle, style, styleVariants} from '@vanilla-extract/css';
import * as mq from './media-queries.css';
import {vars as skinVars} from './skins/skin-contract.css';
import {vars as responsiveLayoutVars} from './responsive-layout.css';
import {bleedArea, iconContainerSize} from './icon-button.css';
import {browserDefaultFocusOutline} from './text-field-components.css';

const responsiveLayoutSideMargin = fallbackVar(responsiveLayoutVars.sideMargin, '0px');

const maxHeight = createVar();

export const vars = {maxHeight};

export const table = style({
    borderCollapse: 'separate',
    borderSpacing: 0,
    position: 'relative',
});

export const fullWidth = style({minWidth: '100%'});

// In mobile, we have 2 rendering modes: horizontal scroll, or collapsed rows. In collapsed rows mode, every row is rendered as a card
export const collapsedRowsInMobile = style({});

export const hiddenHeadersInMobile = style({});
export const hiddenHeadersInDesktop = style({});

const BOXED_PADDING_Y_DESKTOP = 8;

export const boxed = style({
    padding: '0 16px',
    paddingBottom: BOXED_PADDING_Y_DESKTOP,
    '@media': {
        [mq.tabletOrSmaller]: {
            paddingBottom: 0,
            selectors: {
                [`${collapsedRowsInMobile}&`]: {
                    padding: 0,
                },
            },
        },
    },
});

const baseTextAlign = style({
    selectors: {
        [`${collapsedRowsInMobile} &`]: {
            '@media': {
                [mq.tabletOrSmaller]: {
                    textAlign: 'initial',
                },
            },
        },
    },
});

export const cellTextAlign = styleVariants({
    left: [baseTextAlign, {textAlign: 'left'}],
    right: [baseTextAlign, {textAlign: 'right'}],
    center: [baseTextAlign, {textAlign: 'center'}],
});

export const scrollContainer = style({
    overflowY: 'auto',
    maxHeight,
    maxWidth: '100%',
    width: 'fit-content',

    selectors: {
        [`${collapsedRowsInMobile}&`]: {
            '@media': {
                [mq.tabletOrSmaller]: {
                    minWidth: '100%', // always render the table fullWidth in mobile
                    // revert styles
                    overflow: 'visible',
                    maxHeight: 'none',
                    maxWidth: 'none',
                    width: 'auto',
                },
            },
        },
    },
});

export const scrollOverResponsiveLayout = style({
    '@media': {
        [mq.tabletOrSmaller]: {
            display: 'flex',
            boxSizing: 'content-box', // because we need the padding to be included in the width (we need width: fit-content + paddings)
            margin: `0 calc(${responsiveLayoutSideMargin} * -1)`,
            padding: `0 ${responsiveLayoutSideMargin}`,
            selectors: {
                // The Controls area goes above the cards, not next to them
                [`${collapsedRowsInMobile}&`]: {
                    flexDirection: 'column',
                },
            },
        },
    },
});

// Figma 2938:47902: 16 px between the Select, the direction button and the filter trigger
const CONTROLS_SPACE = 16;

/** Figma 2936:47447: only in collapse-rows on mobile, where the header is hidden */
export const controls = style({
    display: 'none',
    '@media': {
        [mq.tabletOrSmaller]: {
            display: 'flex',
            alignItems: 'center',
            gap: CONTROLS_SPACE,
            paddingTop: 16,
            paddingBottom: 16,
        },
    },
});

// Figma "Filtrado" (194:13941): with only the filter trigger, 8 px below
export const controlsFilterOnly = style({
    '@media': {
        [mq.tabletOrSmaller]: {
            paddingBottom: 8,
        },
    },
});

// Figma 2938:47902: the Select takes the width that the buttons leave
export const controlsSelect = style({
    flex: 1,
    minWidth: 0,
});

export const controlsFilterTrigger = style({
    display: 'flex',
    marginLeft: 'auto',
});

// A Mística Menu wraps the trigger in a block div, which would give the inline-flex IconButton a line box
globalStyle(`${controlsFilterTrigger} > *`, {
    display: 'flex',
});

// Figma: the last icon button bleeds to the right, so its icon lines up with the edge of the cards
globalStyle(`${controls} > :last-child`, {
    marginRight: `calc(-1 * ${bleedArea.small})`,
});

export const verticalAlign = styleVariants({
    top: {verticalAlign: 'top'},
    middle: {verticalAlign: 'middle'},
});

export const actionsHeaderText = style({
    position: 'absolute',
    top: -9999,
    left: -9999,
});

export const actionsTableCell = style({});
export const topActions = style({});

// we can only apply sticky head to boxed tables, because non-boxed tables don't have a background
globalStyle(`${boxed} thead`, {
    position: 'sticky',
    top: 0,
    background: skinVars.colors.backgroundContainer,
    // render on top of the table rows
    zIndex: 1,
});

const ROW_MIN_HEIGHT = 56;

globalStyle(`${table} th, ${table} td`, {
    borderBottom: `1px solid ${skinVars.colors.divider}`,
    padding: '16px 12px',
    height: ROW_MIN_HEIGHT, // height behaves like a min-height in table layout
});

globalStyle(`${boxed} thead th`, {
    '@media': {
        [mq.desktopOrBigger]: {
            paddingTop: 16 + BOXED_PADDING_Y_DESKTOP,
        },
    },
});

globalStyle(`${table} tbody tr:last-child td, ${table} tbody tr:last-child th`, {
    borderBottom: 'none',
});

globalStyle(
    `${collapsedRowsInMobile}, ${collapsedRowsInMobile} thead, ${collapsedRowsInMobile} tbody, ${collapsedRowsInMobile} th, ${collapsedRowsInMobile} td, ${collapsedRowsInMobile} tr`,
    {
        '@media': {
            [mq.tabletOrSmaller]: {
                display: 'block',
            },
        },
    }
);

globalStyle(`${collapsedRowsInMobile} tr`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            // Using flexbox so we can move the row's header to the top of the row
            display: 'flex',
            flexDirection: 'column',
        },
    },
});

export const collapsedRowHeaderItem = style({
    '@media': {
        [mq.tabletOrSmaller]: {
            order: -1,
        },
    },
});

export const mobileCellHeading = style({
    paddingBottom: 4,
    '@media': {
        [mq.desktopOrBigger]: {
            display: 'none',
        },
    },
});

const HEADER_CELL_CONTENT_SPACE = 8;

export const headerCell = style({
    display: 'flex',
    gap: HEADER_CELL_CONTENT_SPACE,
});

export const headerCellAlign = styleVariants({
    left: {justifyContent: 'flex-start'},
    right: {justifyContent: 'flex-end'},
    center: {justifyContent: 'center'},
});

export const headerCellVerticalAlign = styleVariants({
    top: {alignItems: 'flex-start'},
    middle: {alignItems: 'center'},
});

// A long title wraps instead of pushing the slot out of the cell
export const headerTitle = style({
    minWidth: 0,
});

export const headerSlot = style({
    display: 'flex',
    flexShrink: 0,
    // the header row text is uppercased, but the slot content is defined by the product
    textTransform: 'none',
});

export const mobileCellHeadingWithSlot = style({
    display: 'flex',
    alignItems: 'center',
    gap: HEADER_CELL_CONTENT_SPACE,
});

export const mobileCellHeadingTitle = style({
    minWidth: 0,
});

// The column label wraps when the slot needs more space
const CARD_SLOT_MAX_WIDTH = '40%';

export const cardSlot = style({
    display: 'flex',
    flexShrink: 0,
    maxWidth: CARD_SLOT_MAX_WIDTH,
});

/**
 * The content of the cell sits above the ::after of the sort button, so it lets the presses through.
 * The button itself takes them again (fullCellSortButton)
 */
export const headerCellClickThrough = style({
    pointerEvents: 'none',
});

// Figma 2903:7234: the sort and the filter controls are 8 px apart
export const headerControls = style({
    display: 'flex',
    flexShrink: 0,
    alignItems: 'center',
    gap: HEADER_CELL_CONTENT_SPACE,
});

// Figma: in a left aligned column the title and the slot stay together, and the controls go to the end
export const headerControlsAtEnd = style({
    marginLeft: 'auto',
});

export const sortableHeader = style({});

const sortHoverBackground = createVar();

/**
 * Without a slot, the whole cell is the sort button: the ::after of the button covers the th, so it gets
 * the press, the hover background and the focus ring. The th is the stacking context, so the ::after
 * stays under the title
 */
export const fullCellSortHeader = style({
    position: 'relative',
    zIndex: 0,
    vars: {
        // todo https://github.com/Telefonica/mistica-web/issues/1804 confirm the hover token with the designers
        [sortHoverBackground]: skinVars.colors.backgroundContainerHover,
    },
});

export const fullCellSortHeaderBrand = style({
    vars: {
        [sortHoverBackground]: skinVars.colors.backgroundContainerBrandHover,
    },
});

// The same width as a small IconButton, so both kinds of sort control end at the same place
export const fullCellSortButtonContainer = style({
    display: 'flex',
    justifyContent: 'center',
    flexShrink: 0,
    width: iconContainerSize.small,
});

// A block parent would give the inline-flex IconButton a line box, which makes the header taller
export const iconButtonSortControl = style({
    display: 'flex',
});

// BaseTouchable only resets the cursor and the font, so the native button look goes away here
export const fullCellSortButton = style({
    display: 'flex',
    border: 'none',
    padding: 0,
    background: 'transparent',
    color: 'inherit',
    // The parent lets the presses through. With aria-disabled, BaseTouchable sets "none" inline, which wins
    pointerEvents: 'auto',
});

export const fullCellSortIcon = style({
    display: 'flex',
});

/**
 * Figma 2945:66358: the filter trigger sits above the sort area of the cell and takes its own presses, also
 * inside a cell that lets the presses through to the sort button
 */
export const filterTrigger = style({
    display: 'flex',
    pointerEvents: 'auto',
});

// A Mística Menu wraps the trigger in a block div, which would give the inline-flex IconButton a line box.
// The hidden description of an active filter must keep its display: none
globalStyle(`${filterTrigger} > *:not([hidden])`, {
    display: 'flex',
});

// Figma comment 2028366975: a disabled control has 50% opacity
export const sortIconDisabled = style({
    opacity: 0.5,
});

globalStyle(`${fullCellSortButton}::after`, {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
});

/**
 * The hover of the button, not of the th: the pointer on the title reaches the ::after, but the pointer on
 * the filter trigger does not, so the filter trigger does not show the sort hover background
 */
globalStyle(`${fullCellSortButton}:hover:not([aria-disabled])::after`, {
    '@media': {
        [mq.supportsHover]: {
            background: sortHoverBackground,
        },
    },
});

globalStyle(`${fullCellSortButton}:focus-visible`, {
    outline: 'none',
});

globalStyle(`${fullCellSortButton}:focus-visible::after`, {
    outline: browserDefaultFocusOutline,
    outlineOffset: -2,
});

/**
 * The icon of an unsorted column shows on hover and on keyboard focus; on a touch screen it always
 * shows. Only :focus-visible counts: after a press the button keeps the focus, and the icon must go away
 * when the pointer leaves
 */
export const sortIconHiddenUntilInteraction = style({
    '@media': {
        [mq.supportsHover]: {
            opacity: 0,
            selectors: {
                [`${sortableHeader}:hover &, ${fullCellSortButton}:focus-visible &`]: {
                    opacity: 1,
                },
                // Its own rule: a browser without :has() drops only this selector (the CI Chromium is 93)
                '&:has(:focus-visible)': {
                    opacity: 1,
                },
            },
        },
    },
});

// A visually hidden header must not keep a reachable slot or control, which can hold a focusable element
globalStyle(
    `${hiddenHeadersInDesktop} thead ${headerSlot}, ${hiddenHeadersInDesktop} thead ${headerControls}`,
    {
        '@media': {
            [mq.desktopOrBigger]: {
                display: 'none',
            },
        },
    }
);

globalStyle(
    `${hiddenHeadersInMobile} thead ${headerSlot}, ${hiddenHeadersInMobile} thead ${headerControls}`,
    {
        '@media': {
            [mq.tabletOrSmaller]: {
                display: 'none',
            },
        },
    }
);

export const collapsedRowTitle = style({
    '@media': {
        [mq.tabletOrSmaller]: {
            fontWeight: skinVars.textPresets.cardTitle.weight,
            paddingBottom: 8,
        },
    },
});

globalStyle(`${collapsedRowsInMobile} tbody td, ${collapsedRowsInMobile} tbody th`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            verticalAlign: 'initial',
            border: 'none',
            height: 'auto', // reset min-height
            padding: '0 0 8px 0',
        },
        [mq.desktopOrBigger]: {
            marginRight: 0, // remove right space occupied by actions
        },
    },
});

globalStyle(`${table} tbody th`, {
    // Weight in th is bold if not specified, and we don't want this in the table's body
    fontWeight: 'inherit',
});

export const rowFirstItem = style({});
export const rowLastItem = style({});
export const rowLastCollapsedItem = style({});

globalStyle(`${table} ${rowFirstItem}`, {
    paddingLeft: 0,
});

globalStyle(`${table} ${rowLastItem}`, {
    paddingRight: 0,
});

globalStyle(`${collapsedRowsInMobile} ${rowLastCollapsedItem}`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            paddingBottom: 0,
        },
    },
});

globalStyle(`${collapsedRowsInMobile} tbody tr`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            padding: '16px 0',
        },
    },
});

globalStyle(`${collapsedRowsInMobile} tbody tr:not(:last-child)`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            borderBottom: `1px solid ${skinVars.colors.divider}`,
        },
    },
});

globalStyle(`${collapsedRowsInMobile}${boxed} tbody tr`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            border: `1px solid ${skinVars.colors.border}`,
            background: skinVars.colors.backgroundContainer,
            borderRadius: skinVars.borderRadii.container,
            padding: '24px 16px',
            marginBottom: 16,
        },
    },
});

globalStyle(`${collapsedRowsInMobile}${boxed} tbody tr:last-child`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            marginBottom: 0,
        },
    },
});

// Hide headers from UI. Dont use display: none for screen readers
globalStyle(`${hiddenHeadersInDesktop} thead tr`, {
    '@media': {
        [mq.desktopOrBigger]: {
            position: 'absolute',
            top: -9999,
            left: -9999,
        },
    },
});

globalStyle(`${hiddenHeadersInMobile} thead tr`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            position: 'absolute',
            top: -9999,
            left: -9999,
        },
    },
});

// In collapse-rows mode, we don't render actions as a table cell in mobile
globalStyle(`${collapsedRowsInMobile} ${actionsTableCell}`, {
    '@media': {
        [mq.tabletOrSmaller]: {
            display: 'none',
        },
    },
});

// In collapse-rows mode, we don't render top actions in desktop
globalStyle(`${collapsedRowsInMobile} ${topActions}`, {
    display: 'none',
    '@media': {
        [mq.tabletOrSmaller]: {
            display: 'block',
        },
    },
});
