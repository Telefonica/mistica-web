'use client';
import * as React from 'react';
import IconControlsRegular from '@telefonica/mistica-icons/icon-controls-regular';
import IconControlsFilled from '@telefonica/mistica-icons/icon-controls-filled';
import {InternalIconButton} from './icon-button';
import {useTheme} from './hooks';
import * as tokens from './text-tokens';
import {combineRefs} from './utils/common';

import type {TableHeadingFilter} from './table-heading';
import type {TouchableElement} from './touchable';
import type {ExclusifyUnion} from './utils/utility-types';

type TableFilterPopupProps = ExclusifyUnion<
    | {
          /** Leave both out with a Mística Menu, which sets them by itself, and when the press opens nothing */
          'aria-haspopup'?: undefined;
          'aria-expanded'?: undefined;
      }
    | {
          /** A Drawer, a Dialog or a Sheet */
          'aria-haspopup': 'dialog';
          /**
           * Optional, because a modal makes the trigger inert while it is open. Pass it for a Drawer that the
           * product mounts
           */
          'aria-expanded'?: boolean;
      }
    | {
          /** A non modal popup that is not a Mística Menu */
          'aria-haspopup': 'menu' | 'listbox' | 'tree' | 'grid';
          /** Required, because the trigger stays reachable while the popup is open */
          'aria-expanded': boolean;
      }
>;

export type TableFilterTriggerProps = {
    /**
     * Runs after the Table moves the focus to the trigger, so a Dialog or a Sheet returns the focus to it.
     * `trigger` is the trigger button, the anchor for a popover that is not a Mística Menu
     */
    onPress: (trigger: HTMLElement) => void;
    /** A Mística Menu passes it through `renderTarget` and anchors itself to the trigger */
    ref?: (element: HTMLElement | null) => void;
} & TableFilterPopupProps;

export type TableFilterRenderProps = {
    /** Index of the column of the trigger in `heading` */
    column: number | undefined;
    /**
     * Renders the filter trigger of the Table. Call it at most once, and return null instead to render no
     * trigger for this column
     */
    renderTrigger: (props: TableFilterTriggerProps) => React.ReactNode;
};

type TableFilterTriggerElementProps = Omit<TableFilterTriggerProps, 'ref'> & {
    /** undefined for the single trigger of the collapse-rows Controls area: "Filtrar", translated */
    'aria-label': TableHeadingFilter['aria-label'] | undefined;
    active: TableHeadingFilter['active'];
    /** headerControlsDisabled of the Table: aria-disabled keeps the trigger focusable, like the sort control */
    disabled?: boolean;
};

/**
 * forwardRef and not a ref prop: React 18 takes `ref` out of the props that renderTrigger spreads, and a
 * Mística Menu needs it to anchor itself
 */
export const TableFilterTrigger = React.forwardRef<TouchableElement, TableFilterTriggerElementProps>(
    (
        {
            onPress,
            'aria-haspopup': ariaHasPopup,
            'aria-expanded': ariaExpanded,
            'aria-label': ariaLabel,
            active,
            disabled,
        },
        ref
    ) => {
        const triggerRef = React.useRef<TouchableElement | null>(null);
        const activeDescriptionId = React.useId();
        const {texts, t} = useTheme();

        const handlePress = () => {
            const trigger = triggerRef.current;
            // aria-disabled keeps the trigger focusable, so a keyboard press still arrives here
            if (!trigger || disabled) {
                return;
            }

            // Safari does not focus a button on click, and useDialog and showSheet return the focus to the active element
            trigger.focus();
            onPress(trigger);
        };

        // The filled icon shows the state only to the eye: the description gives it to screen readers
        return (
            <>
                <InternalIconButton
                    ref={combineRefs<TouchableElement>(triggerRef, ref)}
                    Icon={active ? IconControlsFilled : IconControlsRegular}
                    small
                    bleedY
                    type="neutral"
                    backgroundType="transparent"
                    aria-label={ariaLabel ?? (texts.tableFilterLabel || t(tokens.tableFilterLabel))}
                    aria-describedby={active ? activeDescriptionId : undefined}
                    aria-disabled={disabled}
                    aria-haspopup={ariaHasPopup}
                    aria-expanded={ariaHasPopup ? ariaExpanded : undefined}
                    onPress={handlePress}
                />
                {active && (
                    <span id={activeDescriptionId} hidden>
                        {texts.tableFilterActive || t(tokens.tableFilterActive)}
                    </span>
                )}
            </>
        );
    }
);
