import {createVar, style} from '@vanilla-extract/css';
import {vars as skinVars} from './skins/skin-contract.css';

const top = createVar();
const left = createVar();
const maxHeight = createVar();
const maxWidth = createVar();

export const vars = {top, left, maxHeight, maxWidth};

// TODO #1804 panel sizes, placement and spacing are not specified yet, these values mirror Menu until design confirms them
export const PANEL_MIN_WIDTH = 136;
export const PANEL_MAX_WIDTH = 280;

export const panel = style({
    position: 'absolute',
    top,
    left,
    maxHeight,
    minWidth: `min(${PANEL_MIN_WIDTH}px, ${maxWidth})`,
    maxWidth: `min(${PANEL_MAX_WIDTH}px, ${maxWidth})`,
    overflowY: 'auto',
    background: skinVars.colors.backgroundContainer,
    borderRadius: skinVars.borderRadii.popup,
    boxShadow: `0 0 0 1px ${skinVars.colors.popupBorder}, 0px 2px 4px rgba(0,0,0,0.2)`,
    // Avoid flashing the panel in the wrong position before it's measured
    selectors: {
        '&:not([data-positioned])': {
            visibility: 'hidden',
        },
    },
});

export const panelTransitionClasses = {
    enter: style({
        opacity: 0,
        transform: 'scale(0.95)',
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
