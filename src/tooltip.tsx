'use client';
import * as React from 'react';
import {useBoundingRect, useIsomorphicLayoutEffect, useTheme, useWindowSize} from './hooks';
import {Portal} from './portal';
import {FocusTrapGroupContext} from './focus-trap';
import {Transition} from 'react-transition-group';
import * as styles from './tooltip.css';
import Stack from './stack';
import {Text2} from './text';
import {ESC, TAB} from './utils/keys';
import {isTouchableDevice} from './utils/environment';
import {isEqual} from './utils/helpers';
import classNames from 'classnames';
import {vars} from './skins/skin-contract.css';
import {ThemeVariant, useThemeVariant} from './theme-variant-context';
import {combineRefs} from './utils/common';
import {useSetTooltipState, useTooltipState} from './tooltip-context-provider';
import {isRunningAcceptanceTest} from './utils/platform';
import {IconButton} from './icon-button';
import IconCloseRegular from '@telefonica/mistica-icons/icon-close-regular';
import * as tokens from './text-tokens';
import {PopoverTriggerContext, TooltipTargetContext, mergeDescriptionIds} from './tooltip-target-context';

import type {NonDeprecatedVariant} from './theme-variant-context';
import type {PopoverTriggerProps} from './tooltip-target-context';
import type {BoundingRect} from './hooks';
import type {DataAttributes, TrackingEvent} from './utils/types';

const getBorderStyle = (variant: NonDeprecatedVariant): React.CSSProperties => {
    const borderColor = {
        default: vars.colors.tooltipBorder,
        alternative: vars.colors.tooltipBorder,
        brand: vars.colors.popupBorder,
        negative: vars.colors.popupBorder,
        media: vars.colors.popupBorder,
    }[variant];
    return {border: `1px solid ${borderColor}`};
};

const TOOLTIP_MAX_WIDTH = 496;
const TOOLTIP_ENTER_TRANSITION_DURATION_IN_MS = 300;
const TOOLTIP_ENTER_TRANSITION_DELAY_IN_MS = 500;
const TOOLTIP_EXIT_TRANSITION_DURATION_IN_MS = 100;
const ARROW_SIZE = 20;
const TOOLTIP_OFFSET_FROM_TARGET = 6;
const TOOLTIP_BORDER_SIZE = 1;
const TOOLTIP_PADDING_FROM_TARGET = TOOLTIP_OFFSET_FROM_TARGET + ARROW_SIZE / 2 + TOOLTIP_BORDER_SIZE;
const REFLECTED_POSITION = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'} as const;

type Position = 'top' | 'bottom' | 'left' | 'right';

const getTooltipEnterTransform = (position?: Position) => {
    switch (position) {
        case 'left':
            return `translateX(-${TOOLTIP_OFFSET_FROM_TARGET}px)`;
        case 'right':
            return `translateX(${TOOLTIP_OFFSET_FROM_TARGET}px)`;
        case 'top':
            return `translateY(-${TOOLTIP_OFFSET_FROM_TARGET}px)`;
        case 'bottom':
            return `translateY(${TOOLTIP_OFFSET_FROM_TARGET}px)`;
        default:
            return '';
    }
};

const getElementDimensionsWithoutPadding = (element: HTMLElement) => {
    const {paddingLeft, paddingRight, paddingTop, paddingBottom} = getComputedStyle(element);
    const horizontalPadding = (parseFloat(paddingLeft) || 0) + (parseFloat(paddingRight) || 0);
    const verticalPadding = (parseFloat(paddingTop) || 0) + (parseFloat(paddingBottom) || 0);

    // Chromium can return different offsetWidth/offsetHeight values at different subpixel positions.
    // Use position-independent dimensions to avoid a measurement/positioning feedback loop.
    const rect = element.getBoundingClientRect();
    const width = rect.width - horizontalPadding;
    const height = rect.height - verticalPadding;
    return {width, height};
};

const getFinalPosition = (
    targetRect: BoundingRect | undefined,
    tooltip: HTMLElement | undefined | null,
    position: Position,
    windowHeight: number,
    windowWidth: number,
    contentHeight?: number
): Position | undefined => {
    if (!targetRect || !tooltip) {
        return undefined;
    }
    const availableSpace = {
        top: targetRect.top,
        bottom: windowHeight - targetRect.bottom,
        left: targetRect.left,
        right: windowWidth - targetRect.right,
    };
    const dimensions = getElementDimensionsWithoutPadding(tooltip);
    const width = dimensions.width;
    const height = contentHeight === undefined ? dimensions.height : contentHeight + 2 * TOOLTIP_BORDER_SIZE;
    const size = (position === 'top' || position === 'bottom' ? height : width) + TOOLTIP_PADDING_FROM_TARGET;
    const reflected = REFLECTED_POSITION[position];
    const candidateFinalPosition =
        availableSpace[position] < size && availableSpace[reflected] > availableSpace[position]
            ? reflected
            : position;

    if (
        (candidateFinalPosition === 'left' || candidateFinalPosition === 'right') &&
        availableSpace[candidateFinalPosition] < size
    ) {
        return availableSpace.bottom > availableSpace.top ? 'bottom' : 'top';
    }

    return candidateFinalPosition;
};

export type TooltipTargetProps = Pick<React.AriaAttributes, 'aria-describedby'>;

type TooltipTarget = React.ReactNode | ((props: TooltipTargetProps) => React.ReactNode);

const addAriaPropsToFocusableChildren = (
    target: React.ReactNode,
    ariaProps: TooltipTargetProps | PopoverTriggerProps
): React.ReactNode => {
    return React.Children.map(target, (child) => {
        if (
            !React.isValidElement<
                TooltipTargetProps &
                    Pick<React.HTMLAttributes<HTMLElement>, 'children' | 'tabIndex' | 'contentEditable'> & {
                        href?: string;
                    }
            >(child)
        ) {
            return child;
        }

        if (typeof child.type !== 'string' && child.type !== React.Fragment) {
            return child;
        }

        const isFocusable =
            child.props.tabIndex !== undefined ||
            ['button', 'input', 'textarea', 'select', 'summary'].includes(child.type as string) ||
            (['a', 'area'].includes(child.type as string) && !!child.props.href) ||
            ['', 'true', 'plaintext-only'].includes(String(child.props.contentEditable));

        return React.cloneElement(child, {
            ...(isFocusable && {
                ...('aria-expanded' in ariaProps
                    ? ariaProps
                    : {
                          'aria-describedby': mergeDescriptionIds(
                              child.props['aria-describedby'],
                              ariaProps['aria-describedby']
                          ),
                      }),
            }),
            ...(child.props.children !== undefined && {
                children: addAriaPropsToFocusableChildren(child.props.children, ariaProps),
            }),
        });
    });
};

const renderTarget = (
    target: TooltipTarget,
    tooltipId: string | undefined,
    popoverTriggerProps: PopoverTriggerProps | undefined
): React.ReactNode => {
    if (typeof target === 'function') {
        return target({'aria-describedby': tooltipId});
    }

    if (popoverTriggerProps) {
        return addAriaPropsToFocusableChildren(target, popoverTriggerProps);
    }

    return tooltipId ? addAriaPropsToFocusableChildren(target, {'aria-describedby': tooltipId}) : target;
};

type Props = {
    children?: React.ReactNode;
    slot?: React.ReactNode;
    description?: string;
    /** Use a render function to associate a custom target's inner control with the tooltip. */
    target: TooltipTarget;
    /** Keep the tooltip visual when its text already names the target. */
    disableAccessibleDescription?: boolean;
    targetStyle?: React.CSSProperties;
    title?: string;
    position?: Position;
    alignment?: 'start' | 'middle' | 'end';
    width?: number;
    delay?: boolean;
    dataAttributes?: DataAttributes;
    centerContent?: boolean;
    open?: boolean;
};

type BaseTooltipProps = {
    content?: React.ReactNode;
    target: TooltipTarget;
    /** Keep the tooltip visual when its text already names the target. */
    disableAccessibleDescription?: boolean;
    targetStyle?: React.CSSProperties;
    position?: Position;
    alignment?: 'start' | 'middle' | 'end';
    width?: number;
    delay?: boolean;
    dataAttributes?: DataAttributes;
    centerContent?: boolean;
    open?: boolean;
    popover?: {
        labelledBy?: string;
        label?: string;
        /** Element that takes the focus on open. The dialog takes it when this is not set. */
        initialFocusId?: string;
    };
    onClose?: () => void;
    closeButtonLabel?: string;
    trackingEvent?: TrackingEvent | ReadonlyArray<TrackingEvent>;
    trackEvent?: boolean;
};

/**
 * Returns undefined when the browser does not support :focus-visible (Safari < 15.4), so the caller can fall back
 * to the previous behaviour (open only when focus arrives with the Tab key).
 */
const isFocusVisible = (element: EventTarget): boolean | undefined => {
    try {
        return (element as Element).matches(':focus-visible');
    } catch {
        return undefined;
    }
};

export const BaseTooltip = ({
    content,
    target,
    targetStyle,
    width,
    position = 'top',
    alignment = 'middle',
    dataAttributes,
    delay = true,
    centerContent,
    open,
    onClose,
    closeButtonLabel,
    popover,
    disableAccessibleDescription = false,
    trackingEvent,
    trackEvent,
}: BaseTooltipProps): JSX.Element => {
    const {texts, t, borderRadii} = useTheme();
    const isPopover = !!popover;
    const focusTrapGroup = React.useContext(FocusTrapGroupContext);
    const arrowOffsetFromBorder = parseFloat(borderRadii.popup);
    const minSize = Math.max(
        styles.CONTENT_MIN_WIDTH,
        2 * (arrowOffsetFromBorder + TOOLTIP_BORDER_SIZE) + ARROW_SIZE
    );
    const tooltipId = React.useId();
    const {openTooltipId} = useTooltipState();
    const {openTooltip, closeTooltip} = useSetTooltipState();

    const [tooltipComputedStyles, setTooltipComputedStyles] = React.useState<React.CSSProperties>();

    const [arrowComputedStyles, setArrowComputedStyles] = React.useState<React.CSSProperties>();

    const targetContainerRef = React.useRef<HTMLDivElement>(null);
    const [targetElement, setTargetElement] = React.useState<Element | null>(null);
    const targetRef = React.useMemo(() => ({current: targetElement}), [targetElement]);
    useIsomorphicLayoutEffect(() => {
        const container = targetContainerRef.current;
        if (!container) {
            return;
        }

        const updateTarget = () => setTargetElement(container.firstElementChild);
        updateTarget();

        const observer = new MutationObserver(updateTarget);
        observer.observe(container, {childList: true});
        return () => observer.disconnect();
    }, []);

    const tooltipRef = React.useRef<HTMLDivElement | null>(null);
    const contentRef = React.useRef<HTMLDivElement | null>(null);
    const [tooltip, setTooltip] = React.useState<HTMLElement | null>(null);
    const isTouchable = isTouchableDevice();
    const tooltipEnterDelay = delay ? TOOLTIP_ENTER_TRANSITION_DELAY_IN_MS : 0;

    const [isMouseOverTooltip, setIsMouseOverTooltip] = React.useState(false);
    const [isMouseOverTarget, setIsMouseOverTarget] = React.useState(false);

    const hasControlledValue = open !== undefined;
    const [isFocused, setIsFocused] = React.useState(false);
    const isTooltipOpen = hasControlledValue ? open : tooltipId === openTooltipId;
    const themeVariant = useThemeVariant();

    const activatedTriggerRef = React.useRef<HTMLElement | null>(null);
    const focusAtActivationRef = React.useRef<Element | null>(null);
    const restoreFocusOnCloseRef = React.useRef(false);
    const didHandlePopoverOpenRef = React.useRef(false);

    useIsomorphicLayoutEffect(() => {
        if (!isPopover || !tooltip) {
            return;
        }

        if (isTooltipOpen) {
            tooltip.removeAttribute('inert');
            if (tooltipComputedStyles && !didHandlePopoverOpenRef.current) {
                didHandlePopoverOpenRef.current = true;
                const focusAtActivation = focusAtActivationRef.current;
                focusAtActivationRef.current = null;

                const activeElement = document.activeElement;
                const targetHasFocus = targetContainerRef.current?.contains(activeElement);
                const activationRetainedFocus =
                    activatedTriggerRef.current &&
                    (activeElement === focusAtActivation || activeElement === document.body);

                if (targetHasFocus || activationRetainedFocus) {
                    const initialFocus = popover?.initialFocusId
                        ? document.getElementById(popover.initialFocusId)
                        : null;
                    (initialFocus ?? tooltip).focus({preventScroll: true});
                }
            }

            return;
        }

        if (
            tooltip.contains(document.activeElement) ||
            (restoreFocusOnCloseRef.current && document.activeElement === document.body)
        ) {
            const trigger =
                activatedTriggerRef.current ??
                targetContainerRef.current?.querySelector<HTMLElement>('[aria-haspopup="dialog"]');
            trigger?.focus({preventScroll: true});
        }

        tooltip.setAttribute('inert', '');
        didHandlePopoverOpenRef.current = false;
        activatedTriggerRef.current = null;
        focusAtActivationRef.current = null;
        restoreFocusOnCloseRef.current = false;
    }, [isPopover, isTooltipOpen, popover?.initialFocusId, tooltip, tooltipComputedStyles]);

    const targetRect = useBoundingRect(targetRef, isTooltipOpen);
    const tooltipRect = useBoundingRect(tooltipRef, isTooltipOpen, true);
    const contentRect = useBoundingRect(contentRef, isTooltipOpen, true);
    const windowSize = useWindowSize();
    const currentPosition = getFinalPosition(
        targetRect,
        tooltip,
        position,
        windowSize.height,
        windowSize.width,
        contentRect?.height
    );
    const maxHeight = Math.max(
        0,
        (currentPosition === 'top'
            ? targetRect?.top ?? windowSize.height
            : currentPosition === 'bottom'
              ? windowSize.height - (targetRect?.bottom ?? 0)
              : windowSize.height) -
            (currentPosition === 'top' || currentPosition === 'bottom' ? TOOLTIP_PADDING_FROM_TARGET : 0) -
            2 * TOOLTIP_BORDER_SIZE
    );

    const resetTooltipInteractions = React.useCallback(() => {
        setIsFocused(false);
        setIsMouseOverTooltip(false);
        setIsMouseOverTarget(false);
    }, []);

    const handleBlur = React.useCallback(
        (event: Pick<FocusEvent, 'relatedTarget'>) => {
            const nextTarget = event.relatedTarget instanceof Node ? event.relatedTarget : null;
            if (
                isPopover ||
                targetRef.current?.contains(nextTarget) ||
                tooltipRef.current?.contains(nextTarget)
            ) {
                return;
            }

            if (isTouchable) {
                resetTooltipInteractions();
            } else {
                setIsFocused(false);
            }
        },
        [isPopover, isTouchable, resetTooltipInteractions, targetRef]
    );

    React.useEffect(() => {
        if (!isTouchable || isPopover) {
            return;
        }

        const handleNativeBlur = (event: FocusEvent) => {
            if (
                event.target instanceof Node &&
                (targetRef.current?.contains(event.target) || tooltipRef.current?.contains(event.target))
            ) {
                handleBlur(event);
            }
        };

        document.addEventListener('blur', handleNativeBlur, true);
        return () => document.removeEventListener('blur', handleNativeBlur, true);
    }, [isTouchable, isPopover, handleBlur, targetRef]);

    React.useEffect(() => {
        if (!isTooltipOpen) {
            // The target may still be hovered or focused when another tooltip takes priority.
            setIsMouseOverTooltip(false);
            if (isTouchable || isPopover) {
                setIsMouseOverTarget(false);
            }
        }
    }, [isTooltipOpen, isTouchable, isPopover]);

    React.useEffect(() => {
        if (!tooltip || !isTooltipOpen) {
            return;
        }

        if (!currentPosition || !targetRect) {
            setTooltipComputedStyles(undefined);
            setArrowComputedStyles(undefined);
            resetTooltipInteractions();
            return;
        }

        let tooltipStyles: React.CSSProperties;
        let arrowStyles: React.CSSProperties;

        const {left, right, top, bottom} = targetRect;
        const {width: tooltipWidth, height: tooltipHeight} = getElementDimensionsWithoutPadding(tooltip);

        const maxLeftOffset = windowSize.width - tooltipWidth;
        const maxTopOffset = windowSize.height - tooltipHeight;
        const alignmentRatio = alignment === 'start' ? 0 : alignment === 'end' ? 1 : 0.5;
        const leftPropInPx = Math.max(
            0,
            Math.min(maxLeftOffset, left + (right - left - tooltipWidth) * alignmentRatio)
        );
        const topPropInPx = Math.max(
            0,
            Math.min(maxTopOffset, top + (bottom - top - tooltipHeight) * alignmentRatio)
        );

        switch (currentPosition) {
            case 'top':
                tooltipStyles = {
                    left: leftPropInPx,
                    top: top - tooltipHeight - ARROW_SIZE / 2,
                    padding: `0px 0px ${TOOLTIP_PADDING_FROM_TARGET}px 0px`,
                };

                arrowStyles = {
                    left: Math.max(
                        leftPropInPx + arrowOffsetFromBorder,
                        Math.min(
                            leftPropInPx + tooltipWidth - arrowOffsetFromBorder - ARROW_SIZE,
                            (left + right - ARROW_SIZE) / 2
                        )
                    ),
                    top: '100%',
                };

                break;

            case 'bottom':
                tooltipStyles = {
                    left: leftPropInPx,
                    top: bottom - TOOLTIP_OFFSET_FROM_TARGET,
                    padding: `${TOOLTIP_PADDING_FROM_TARGET}px 0px 0px 0px`,
                };

                arrowStyles = {
                    left: Math.max(
                        leftPropInPx + arrowOffsetFromBorder,
                        Math.min(
                            leftPropInPx + tooltipWidth - arrowOffsetFromBorder - ARROW_SIZE,
                            (left + right - ARROW_SIZE) / 2
                        )
                    ),
                    bottom: '100%',
                    transform: 'rotate(180deg)',
                };

                break;

            case 'left':
                tooltipStyles = {
                    left: left - tooltipWidth - ARROW_SIZE / 2,
                    top: topPropInPx,
                    padding: `0px ${TOOLTIP_PADDING_FROM_TARGET}px 0px 0px`,
                };

                arrowStyles = {
                    top: Math.max(
                        topPropInPx + arrowOffsetFromBorder,
                        Math.min(
                            topPropInPx + tooltipHeight - arrowOffsetFromBorder - ARROW_SIZE,
                            (top + bottom - ARROW_SIZE) / 2
                        )
                    ),
                    left: '100%',
                    transform: 'rotate(-90deg)',
                    transformOrigin: 'bottom',
                };

                break;

            case 'right':
                tooltipStyles = {
                    left: right - TOOLTIP_OFFSET_FROM_TARGET,
                    top: topPropInPx,
                    padding: `0px 0px 0px ${TOOLTIP_PADDING_FROM_TARGET}px`,
                };

                arrowStyles = {
                    top: Math.max(
                        topPropInPx + arrowOffsetFromBorder,
                        Math.min(
                            topPropInPx + tooltipHeight - arrowOffsetFromBorder - ARROW_SIZE,
                            (top + bottom - ARROW_SIZE) / 2
                        )
                    ),
                    right: '100%',
                    transform: 'rotate(90deg)',
                    transformOrigin: 'bottom',
                };

                break;
            default: {
                const exhaustiveCheck: never = currentPosition;
                throw new Error(`Invalid tooltip position: ${exhaustiveCheck}`);
            }
        }

        /**
         * Using numbers for top/left positions of arrow element was causing the arrow to
         * be misaligned by +/- 1 pixel in some cases. Using percentages works better when
         * dealing with decimals for some reason.
         */
        if (typeof arrowStyles.top === 'number') {
            arrowStyles.top -= tooltipStyles.top as number;
            arrowStyles.top = `${(arrowStyles.top / tooltipHeight) * 100}%`;
        }
        if (typeof arrowStyles.left === 'number') {
            arrowStyles.left -= tooltipStyles.left as number;
            arrowStyles.left = `${(arrowStyles.left / tooltipWidth) * 100}%`;
        }

        if (!isEqual(tooltipStyles, tooltipComputedStyles)) {
            setTooltipComputedStyles(tooltipStyles);
        }
        if (!isEqual(arrowStyles, arrowComputedStyles)) {
            setArrowComputedStyles(arrowStyles);
        }
    }, [
        tooltip,
        targetRect,
        tooltipRect,
        isTooltipOpen,
        currentPosition,
        alignment,
        windowSize,
        tooltipComputedStyles,
        arrowComputedStyles,
        arrowOffsetFromBorder,
        isTouchable,
        tooltipId,
        resetTooltipInteractions,
    ]);

    // Only used as fallback in browsers without :focus-visible support
    const isTabKeyDownRef = React.useRef(false);
    const isPointerInteractionRef = React.useRef(false);

    React.useEffect(() => {
        const handlePointerDown = (event: PointerEvent) => {
            isPointerInteractionRef.current = true;

            if (!isTouchable && event.target instanceof Node && targetRef.current?.contains(event.target)) {
                setIsFocused(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            isPointerInteractionRef.current = false;

            switch (e.key) {
                case ESC:
                    if (!isPopover) {
                        resetTooltipInteractions();
                    }
                    break;
                case TAB:
                    isTabKeyDownRef.current = true;
                    break;
                default:
                // do nothing
            }
        };

        const handleKeyUp = () => (isTabKeyDownRef.current = false);

        const handleOnClick = (e: MouseEvent) => {
            if (
                !isPopover &&
                isTouchable &&
                e.target instanceof Node &&
                !targetRef.current?.contains(e.target) &&
                !tooltipRef.current?.contains(e.target)
            ) {
                resetTooltipInteractions();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown, true);
        document.addEventListener('keydown', handleKeyDown, true);
        document.addEventListener('keyup', handleKeyUp, false);
        document.addEventListener('click', handleOnClick, true);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
            document.removeEventListener('keyup', handleKeyUp, false);
            document.removeEventListener('click', handleOnClick, true);
        };
    }, [isTouchable, resetTooltipInteractions, isPopover, targetRef]);

    const isHovered = isMouseOverTarget || isMouseOverTooltip;

    React.useEffect(() => {
        if (hasControlledValue || !isHovered) {
            return;
        }

        openTooltip(tooltipId, 'hover');

        // Release the source when it stops, the tooltip becomes controlled or it unmounts
        return () => closeTooltip(tooltipId, 'hover');
    }, [isHovered, tooltipId, openTooltip, closeTooltip, hasControlledValue]);

    React.useEffect(() => {
        if (hasControlledValue || !isFocused) {
            return;
        }

        openTooltip(tooltipId, 'focus');

        // Release the source when it stops, the tooltip becomes controlled or it unmounts
        return () => closeTooltip(tooltipId, 'focus');
    }, [isFocused, tooltipId, openTooltip, closeTooltip, hasControlledValue]);

    // by default, center content only if tooltip has minimum possible width
    const hasCenteredContent = centerContent !== undefined ? centerContent : tooltipRect?.width === minSize;

    const targetDescriptionId = isPopover || disableAccessibleDescription ? undefined : tooltipId;
    const popoverTriggerProps = React.useMemo<PopoverTriggerProps | undefined>(
        () =>
            isPopover
                ? {
                      'aria-expanded': isTooltipOpen,
                      'aria-haspopup': 'dialog',
                      'aria-controls': isTooltipOpen ? tooltipId : undefined,
                  }
                : undefined,
        [isPopover, isTooltipOpen, tooltipId]
    );
    const renderedTarget = renderTarget(target, targetDescriptionId, popoverTriggerProps);

    const closePopover = () => {
        restoreFocusOnCloseRef.current = true;
        setIsMouseOverTarget(false);
        onClose?.();
    };

    const handlePopoverEscape = (event: React.KeyboardEvent) => {
        if (
            event.key === ESC &&
            !event.defaultPrevented &&
            isTooltipOpen &&
            (!hasControlledValue || onClose)
        ) {
            event.preventDefault();
            event.stopPropagation();
            closePopover();
        }
    };

    return (
        <>
            <div
                style={targetStyle}
                data-tooltip-target={tooltipId}
                ref={targetContainerRef}
                onMouseOver={() => {
                    if (!isTouchable && !isPopover) {
                        setIsMouseOverTarget(true);
                    }
                }}
                onMouseLeave={() => {
                    if (!isTouchable && !isPopover) {
                        setIsMouseOverTarget(false);
                    }
                }}
                onKeyDown={isPopover ? handlePopoverEscape : undefined}
                onClickCapture={(event) => {
                    if (isPopover && !isTooltipOpen && event.target instanceof Element) {
                        activatedTriggerRef.current =
                            event.target.closest<HTMLElement>('[aria-haspopup="dialog"]');
                        focusAtActivationRef.current = document.activeElement;
                    }

                    if (isTouchable || isPopover) {
                        setIsMouseOverTarget(isPopover ? !isMouseOverTarget : true);
                    }
                }}
                onFocus={(e) => {
                    if (
                        !isPopover &&
                        (isTouchable || !isPointerInteractionRef.current) &&
                        (isFocusVisible(e.target) ?? isTabKeyDownRef.current)
                    ) {
                        setIsFocused(true);
                    }
                }}
                onBlur={handleBlur}
            >
                <TooltipTargetContext.Provider
                    value={isPopover || typeof target === 'function' ? undefined : targetDescriptionId}
                >
                    {popoverTriggerProps ? (
                        <PopoverTriggerContext.Provider value={popoverTriggerProps}>
                            {renderedTarget}
                        </PopoverTriggerContext.Provider>
                    ) : (
                        renderedTarget
                    )}
                </TooltipTargetContext.Provider>
            </div>

            <Portal>
                <Transition
                    in={isTooltipOpen}
                    nodeRef={tooltipRef}
                    timeout={
                        isRunningAcceptanceTest()
                            ? 0
                            : {
                                  enter: TOOLTIP_ENTER_TRANSITION_DURATION_IN_MS + tooltipEnterDelay,
                                  exit: TOOLTIP_EXIT_TRANSITION_DURATION_IN_MS,
                              }
                    }
                    onExited={() => {
                        setTooltipComputedStyles(undefined);
                        setArrowComputedStyles(undefined);
                    }}
                    mountOnEnter={isPopover}
                    unmountOnExit={isPopover}
                >
                    {(transitionStatus) => {
                        return (
                            <div
                                style={{
                                    /**
                                     * Hack to prevent text from wrapping automatically when touching the viewport's edges,
                                     * even if the content's width didn't reach the max width.
                                     * https://stackoverflow.com/questions/66106629/how-to-disable-text-wrapping-when-viewport-border-is-reached
                                     */
                                    width: `calc(100vw + ${TOOLTIP_MAX_WIDTH}px)`,
                                    top: 0,
                                    left: 0,
                                    position: 'fixed',
                                    visibility: isPopover && !tooltipComputedStyles ? 'hidden' : 'visible',
                                    pointerEvents: tooltipComputedStyles ? undefined : 'none',
                                    opacity: !isPopover && !tooltipComputedStyles ? 0 : undefined,
                                }}
                                {...dataAttributes}
                                role={isPopover ? undefined : 'tooltip'}
                                id={isPopover ? undefined : tooltipId}
                                aria-hidden={!targetElement || undefined}
                                hidden={!isPopover && transitionStatus === 'exited'}
                            >
                                <div
                                    className={classNames(styles.container)}
                                    style={{
                                        pointerEvents: transitionStatus === 'entered' ? 'auto' : 'none',
                                        transform: getTooltipEnterTransform(currentPosition),
                                        ...tooltipComputedStyles,
                                        ...styles.tooltipTransitionClasses[transitionStatus],
                                        transition:
                                            transitionStatus === 'entering'
                                                ? `opacity .1s linear ${tooltipEnterDelay}ms,transform .3s cubic-bezier(0.215,0.61,0.335,1) ${tooltipEnterDelay}ms`
                                                : `opacity .1s linear`,
                                    }}
                                    ref={combineRefs(setTooltip, tooltipRef)}
                                    id={isPopover ? tooltipId : undefined}
                                    data-focus-lock={isPopover && isTooltipOpen ? focusTrapGroup : undefined}
                                    role={isPopover ? 'dialog' : undefined}
                                    aria-labelledby={popover?.labelledBy}
                                    aria-label={
                                        popover && !popover.labelledBy
                                            ? popover.label || t(tokens.popoverLabel)
                                            : undefined
                                    }
                                    aria-hidden={isPopover && !isTooltipOpen ? true : undefined}
                                    tabIndex={isPopover ? -1 : undefined}
                                    onKeyDown={isPopover ? handlePopoverEscape : undefined}
                                    onBlur={handleBlur}
                                    onMouseEnter={() => {
                                        if (!isTouchable && transitionStatus === 'entered' && !isPopover) {
                                            setIsMouseOverTooltip(true);
                                        }
                                    }}
                                    onMouseLeave={() => {
                                        if (!isTouchable && !isPopover) {
                                            setIsMouseOverTooltip(false);
                                        }
                                    }}
                                >
                                    <div
                                        className={styles.tooltip}
                                        style={{
                                            width,
                                            minWidth: minSize,
                                            minHeight:
                                                currentPosition === 'left' || currentPosition === 'right'
                                                    ? minSize
                                                    : undefined,
                                            ...getBorderStyle(themeVariant),
                                            maxWidth: Math.min(TOOLTIP_MAX_WIDTH, windowSize.width),
                                        }}
                                    >
                                        <div
                                            style={{maxHeight}}
                                            className={classNames(styles.contentContainer, {
                                                [styles.tooltipCenter]: hasCenteredContent,
                                            })}
                                        >
                                            <ThemeVariant variant="default">
                                                <div ref={contentRef}>{content}</div>

                                                {(isPopover || onClose) && (
                                                    <div className={styles.closeButtonIcon}>
                                                        <IconButton
                                                            onPress={closePopover}
                                                            trackingEvent={trackingEvent}
                                                            trackEvent={trackEvent}
                                                            aria-label={
                                                                closeButtonLabel ||
                                                                texts.closeButtonLabel ||
                                                                t(tokens.closeButtonLabel)
                                                            }
                                                            Icon={IconCloseRegular}
                                                            small
                                                        />
                                                    </div>
                                                )}
                                            </ThemeVariant>
                                        </div>
                                        <div className={styles.arrowContainer} style={arrowComputedStyles}>
                                            <div
                                                className={classNames(styles.arrow)}
                                                style={getBorderStyle(themeVariant)}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Transition>
            </Portal>
        </>
    );
};

const Tooltip = ({
    centerContent,
    slot,
    children,
    dataAttributes,
    title,
    description,
    ...props
}: Props): JSX.Element => {
    return (
        <BaseTooltip
            content={
                <div className={styles.content}>
                    {(title || description) && (
                        <Stack space={4}>
                            {title && <Text2 medium>{title}</Text2>}
                            {description && <Text2 regular>{description}</Text2>}
                        </Stack>
                    )}
                    {slot ?? children}
                </div>
            }
            centerContent={centerContent}
            dataAttributes={{testid: 'Tooltip', ...dataAttributes}}
            {...props}
        />
    );
};

export default Tooltip;
