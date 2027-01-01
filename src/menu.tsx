'use client';
import * as React from 'react';
import classnames from 'classnames';
import {ESC, LEFT, RIGHT, UP, DOWN, ENTER, SPACE, TAB} from './utils/keys';
import {cancelEvent, getPrefixedDataAttributes} from './utils/dom';
import Overlay from './overlay';
import FocusTrap from './focus-trap';
import * as styles from './menu.css';
import {useWindowSize} from './hooks';
import {Portal} from './portal';
import Box from './box';
import Inline from './inline';
import Touchable from './touchable';
import {Text2, Text3} from './text';
import {vars} from './skins/skin-contract.css';
import Divider from './divider';
import Checkbox from './checkbox';
import {CSSTransition} from 'react-transition-group';
import {combineRefs} from './utils/common';
import {applyCssVars} from './utils/css';
import {isRunningAcceptanceTest} from './utils/platform';
import * as mediaStyles from './image.css';

import type {ExclusifyUnion} from './utils/utility-types';
import type {DataAttributes, IconProps} from './utils/types';

const MENU_TRANSITION_DURATION_IN_MS = 120;

type MenuContextType = {
    isMenuOpen: boolean;
    closeMenu: () => void;
};

const MenuContext = React.createContext<MenuContextType>({
    isMenuOpen: false,
    closeMenu: () => {},
});

const useMenuContext = (): MenuContextType => React.useContext(MenuContext);

const MENU_ITEM_SELECTOR = '[role=menuitem],[role=menuitemcheckbox]';
const OTHER_CONTROL_SELECTOR = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex="0"]']
    .map((selector) => `${selector}:not([role=menuitem]):not([role=menuitemcheckbox])`)
    .join();

const getMenuItems = (menu: HTMLElement | null): Array<HTMLElement> =>
    menu ? Array.from(menu.querySelectorAll(MENU_ITEM_SELECTOR)) : [];

const TEXT_ENTRY_SELECTOR = 'input,textarea,select,[contenteditable]';

const focusMenu = (menu: HTMLElement | null) => {
    menu?.closest<HTMLElement>('[role=menu]')?.focus({preventScroll: true});
};

const getItemIndexInMenu = (menu: HTMLElement | null, item: HTMLElement | null): number | null => {
    if (!item) {
        return null;
    }
    const itemIndex = getMenuItems(menu).indexOf(item);
    return itemIndex < 0 ? null : itemIndex;
};

interface MenuItemBaseProps {
    label: string;
    description?: string;
    Icon?: (props: IconProps) => JSX.Element;
    asset?: React.ReactElement;
    destructive?: boolean;
    disabled?: boolean;
    dataAttributes?: DataAttributes;
}

interface MenuItemOnPressProps extends MenuItemBaseProps {
    onPress: (item: number) => void;
    controlType?: 'checkbox';
    checked?: boolean;
    href?: undefined;
    to?: undefined;
}

interface MenuItemHrefProps extends MenuItemBaseProps {
    href: string;
    newTab?: boolean;
    loadOnTop?: boolean;
    onNavigate?: () => void | Promise<void>;
    onPress?: undefined;
    to?: undefined;
    controlType?: undefined;
    checked?: undefined;
}

interface MenuItemToProps extends MenuItemBaseProps {
    to: string;
    newTab?: boolean;
    fullPageOnWebView?: boolean;
    onNavigate?: () => void | Promise<void>;
    onPress?: undefined;
    href?: undefined;
    controlType?: undefined;
    checked?: undefined;
}

type MenuItemProps = ExclusifyUnion<MenuItemOnPressProps | MenuItemHrefProps | MenuItemToProps>;

export const MenuItem = ({
    label,
    Icon,
    asset,
    destructive,
    disabled,
    onPress,
    href,
    to,
    newTab,
    loadOnTop,
    fullPageOnWebView,
    onNavigate,
    controlType,
    checked,
    description,
    dataAttributes,
}: MenuItemProps): JSX.Element => {
    const {closeMenu, isMenuOpen} = useMenuContext();
    const itemRef = React.useRef<HTMLDivElement | null>(null);

    const contentColor = destructive ? vars.colors.textLinkDanger : vars.colors.neutralHigh;

    const item = itemRef?.current;
    const menu: HTMLElement | null = item?.closest('[role=menu]') || null;
    const itemIndex = getItemIndexInMenu(menu, item);

    // The pointer moves the focus, so the highlighted item is always the one that the keyboard activates
    const handleMouseMove = () => {
        const activeElement = document.activeElement;
        if (!isMenuOpen || activeElement === itemRef.current || activeElement?.matches(TEXT_ENTRY_SELECTOR)) {
            return;
        }
        if (disabled) {
            focusMenu(menu);
        } else {
            itemRef.current?.focus({preventScroll: true});
        }
    };

    const handleMouseLeave = () => {
        if (isMenuOpen && document.activeElement === itemRef.current) {
            focusMenu(menu);
        }
    };

    const menuItemDataAttributes = {testid: 'MenuItem', ...dataAttributes};

    const renderTextContent = (id?: string) => (
        <div id={id} className={styles.itemTextContent}>
            <Text3 regular color={contentColor}>
                {label}
            </Text3>
            {description && (
                <Text2 regular color={vars.colors.textSecondary}>
                    {description}
                </Text2>
            )}
        </div>
    );

    const renderItemContent = (labelId?: string) => (
        <div className={styles.itemContent}>
            {(asset || Icon) && (
                <div
                    className={styles.assetContainer}
                    {...(asset ? getPrefixedDataAttributes({testid: 'asset'}) : {})}
                    style={
                        asset
                            ? applyCssVars({
                                  [mediaStyles.vars.mediaBorderRadius]: vars.borderRadii.mediaSmall,
                              })
                            : undefined
                    }
                >
                    {asset || (Icon && <Icon size={24} color={contentColor} />)}
                </div>
            )}
            {renderTextContent(labelId)}
        </div>
    );

    const renderContent = () =>
        controlType === 'checkbox' ? (
            <Checkbox
                ref={itemRef}
                name={label}
                checked={checked}
                onChange={() => {
                    if (isMenuOpen && itemIndex !== null) {
                        onPress?.(itemIndex);
                    }
                }}
                disabled={disabled}
                role="menuitemcheckbox"
                dataAttributes={menuItemDataAttributes}
                render={({controlElement, labelId}) => (
                    <Box paddingX={8} paddingY={12}>
                        <Inline space="between" alignItems="center">
                            {renderItemContent(labelId)}
                            <Box paddingLeft={16}>{controlElement}</Box>
                        </Inline>
                    </Box>
                )}
            />
        ) : href ? (
            <Touchable
                ref={itemRef}
                href={href}
                newTab={newTab}
                loadOnTop={loadOnTop}
                onNavigate={() => {
                    closeMenu();
                    onNavigate?.();
                }}
                disabled={disabled}
                role="menuitem"
                dataAttributes={menuItemDataAttributes}
            >
                <Box paddingX={8} paddingY={12}>
                    {renderItemContent()}
                </Box>
            </Touchable>
        ) : to ? (
            <Touchable
                ref={itemRef}
                to={to}
                newTab={newTab}
                fullPageOnWebView={fullPageOnWebView}
                onNavigate={() => {
                    closeMenu();
                    onNavigate?.();
                }}
                disabled={disabled}
                role="menuitem"
                dataAttributes={menuItemDataAttributes}
            >
                <Box paddingX={8} paddingY={12}>
                    {renderItemContent()}
                </Box>
            </Touchable>
        ) : (
            <Touchable
                ref={itemRef}
                onPress={() => {
                    if (isMenuOpen && itemIndex !== null) {
                        onPress?.(itemIndex);
                        closeMenu();
                    }
                }}
                disabled={disabled}
                role="menuitem"
                dataAttributes={menuItemDataAttributes}
            >
                <Box paddingX={8} paddingY={12}>
                    {renderItemContent()}
                </Box>
            </Touchable>
        );

    return (
        <div
            className={classnames(styles.menuItem, {
                [styles.menuItemEnabled]: !disabled,
                [styles.menuItemDisabled]: disabled,
                [styles.menuItemFocused]: !disabled && !destructive,
                [styles.menuItemFocusedDestructive]: !disabled && destructive,
            })}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            {renderContent()}
        </div>
    );
};

type MenuSectionProps = {
    children?: React.ReactNode;
};

export const MenuSection = ({children}: MenuSectionProps): JSX.Element => {
    return children ? (
        <>
            {children}
            <div className={styles.menuSectionDivider}>
                <Divider />
            </div>
        </>
    ) : (
        <></>
    );
};

const MENU_OFFSET_FROM_TARGET = 8;
const REFLECTED_PLACEMENT = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'} as const;
const TRANSFORM_ORIGINS = {
    top: 'center bottom',
    bottom: 'center top',
    left: 'right center',
    right: 'left center',
} as const;

type MenuRenderProps = {
    ref: (element: HTMLElement | null) => void;
    className: string;
    close: () => void;
};

type TargetRenderProps = {
    ref: (element: HTMLElement | null) => void;
    onPress: () => void;
    isMenuOpen: boolean;
};

export type MenuProps = {
    /**
     * Width in pixels. Values are clamped to the range 136–280.
     * The final width never exceeds the viewport width, even if that
     * means going below the 136px minimum.
     *
     * Examples: 100 → 136, 200 → 200, 500 → 280.
     */
    width?: number;
    renderTarget: (props: TargetRenderProps) => React.ReactNode;
    renderMenu: (props: MenuRenderProps) => React.ReactNode;
    children?: void;
    dataAttributes?: DataAttributes;
} & ExclusifyUnion<
    | {
          /** @deprecated Use placement and alignment instead. */
          position?: 'left' | 'right';
      }
    | {
          placement?: 'top' | 'bottom' | 'left' | 'right';
          alignment?: 'start' | 'middle' | 'end';
      }
>;

export const Menu = ({
    renderTarget,
    renderMenu,
    width,
    position = 'left',
    placement = 'bottom',
    alignment = position === 'left' ? 'start' : 'end',
    dataAttributes,
}: MenuProps): JSX.Element => {
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
    const [target, setTarget] = React.useState<HTMLElement | null>(null);
    const [menu, setMenu] = React.useState<HTMLElement | null>(null);
    const isUsingPointerRef = React.useRef(false);
    const menuRef = React.useRef<HTMLDivElement | null>(null);

    const [itemsComputedProps, setItemsComputedProps] = React.useState<{
        left: number;
        top: number;
        maxHeight: number;
        transformOrigin: string;
    } | null>(null);

    const windowSize = useWindowSize();

    React.useEffect(() => {
        const targetRect = target?.getBoundingClientRect();

        if (!menu || !targetRect || !isMenuOpen) {
            return;
        }

        const availableSpace = {
            top: targetRect.top - MENU_OFFSET_FROM_TARGET,
            bottom: windowSize.height - targetRect.bottom - MENU_OFFSET_FROM_TARGET,
            left: targetRect.left - MENU_OFFSET_FROM_TARGET,
            right: windowSize.width - targetRect.right - MENU_OFFSET_FROM_TARGET,
        };
        const menuSize = placement === 'top' || placement === 'bottom' ? menu.scrollHeight : menu.offsetWidth;
        const candidateReflectedPlacement = REFLECTED_PLACEMENT[placement];
        let finalPlacement =
            availableSpace[placement] < menuSize &&
            availableSpace[candidateReflectedPlacement] > availableSpace[placement]
                ? candidateReflectedPlacement
                : placement;
        if (
            (finalPlacement === 'left' || finalPlacement === 'right') &&
            availableSpace[finalPlacement] < menu.offsetWidth
        ) {
            finalPlacement = availableSpace.bottom >= availableSpace.top ? 'bottom' : 'top';
        }

        const isVertical = finalPlacement === 'top' || finalPlacement === 'bottom';
        const maxHeight = Math.max(0, isVertical ? availableSpace[finalPlacement] : windowSize.height);
        const heightMenu = Math.min(menu.scrollHeight, maxHeight);
        const widthMenu = menu.offsetWidth;
        const targetStart = isVertical ? targetRect.left : targetRect.top;
        const targetSize = isVertical ? targetRect.width : targetRect.height;
        const alignmentSize = isVertical ? widthMenu : heightMenu;
        const alignmentOffset = alignment === 'start' ? 0 : alignment === 'end' ? 1 : 0.5;
        const alignedPosition = targetStart + (targetSize - alignmentSize) * alignmentOffset;
        const shiftedPosition = Math.max(
            0,
            Math.min(alignedPosition, (isVertical ? windowSize.width : windowSize.height) - alignmentSize)
        );
        const positions = {
            top: {left: shiftedPosition, top: targetRect.top - MENU_OFFSET_FROM_TARGET - heightMenu},
            bottom: {left: shiftedPosition, top: targetRect.bottom + MENU_OFFSET_FROM_TARGET},
            left: {left: targetRect.left - MENU_OFFSET_FROM_TARGET - widthMenu, top: shiftedPosition},
            right: {left: targetRect.right + MENU_OFFSET_FROM_TARGET, top: shiftedPosition},
        };

        setItemsComputedProps({
            ...positions[finalPlacement],
            maxHeight,
            transformOrigin: TRANSFORM_ORIGINS[finalPlacement],
        });
    }, [placement, alignment, isMenuOpen, menu, target, width, windowSize]);

    const targetProps = React.useMemo(
        () => ({
            ref: setTarget,
            onPress: () => {
                if (isMenuOpen) setIsMenuOpen(false);
                else setIsMenuOpen(true);
            },
        }),
        [setTarget, isMenuOpen]
    );

    const menuProps = {
        ref: combineRefs(setMenu, menuRef),
        className: styles.menuContainer,
        close: () => setIsMenuOpen(false),
    };

    const setNextFocusableItem = React.useCallback(
        (reverse?: boolean) => {
            const items = getMenuItems(menu);
            if (reverse) {
                items.reverse();
            }
            const activeItem = getItemIndexInMenu(menu, document.activeElement as HTMLElement | null);
            const currentItem =
                activeItem === null ? -1 : reverse ? items.length - 1 - activeItem : activeItem;

            let nextItem = items.findIndex(
                (item, index) => !item.getAttribute('aria-disabled') && index > currentItem
            );
            if (nextItem === -1) {
                nextItem = items.findIndex((item) => !item.getAttribute('aria-disabled'));
            }

            items[nextItem]?.focus();
        },
        [menu]
    );

    React.useEffect(() => {
        // FocusTrap focuses the first item or control. After a pointer, that focus would not be visible
        if (isMenuOpen && isUsingPointerRef.current) {
            focusMenu(menu);
        }
    }, [isMenuOpen, menu]);

    React.useEffect(() => {
        const handleItemKeyDown = (e: KeyboardEvent) => {
            isUsingPointerRef.current = false;
            const items = getMenuItems(menu);
            const element = e.target as HTMLElement;
            const isOtherControl = menu?.contains(element) && !element.closest(MENU_ITEM_SELECTOR);

            // Other controls, like radios or buttons, keep their own keys
            if (!isMenuOpen || !items.length || isOtherControl) {
                return;
            }

            switch (e.key) {
                case RIGHT:
                case DOWN:
                    cancelEvent(e);
                    setNextFocusableItem();
                    break;
                case LEFT:
                case UP:
                    cancelEvent(e);
                    setNextFocusableItem(true);
                    break;
                case SPACE:
                case ENTER:
                    cancelEvent(e);
                    items.find((item) => item === document.activeElement)?.click();
                    break;
                case TAB:
                    if (!menu?.querySelector(OTHER_CONTROL_SELECTOR)) {
                        cancelEvent(e);
                    }
                    break;
                default:
                // do nothing
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (isMenuOpen && e.key === ESC) {
                setIsMenuOpen(false);
            } else if (!isMenuOpen && e.key === DOWN && target === document.activeElement) {
                setIsMenuOpen(true);
            }
        };

        const handlePointerDown = () => {
            isUsingPointerRef.current = true;
        };

        // Capture the keys of the items, because some items also press themselves with Enter or Space
        document.addEventListener('keydown', handleItemKeyDown, true);
        document.addEventListener('keydown', handleKeyDown, false);
        document.addEventListener('pointerdown', handlePointerDown, true);
        return () => {
            document.removeEventListener('keydown', handleItemKeyDown, true);
            document.removeEventListener('keydown', handleKeyDown, false);
            document.removeEventListener('pointerdown', handlePointerDown, true);
        };
    });

    React.useEffect(() => {
        target?.setAttribute('aria-haspopup', 'menu');
        target?.setAttribute('aria-expanded', String(isMenuOpen));
    }, [target, isMenuOpen]);

    return (
        <div {...getPrefixedDataAttributes({testid: 'Menu', ...dataAttributes})}>
            {renderTarget({...targetProps, isMenuOpen})}

            <Portal>
                <CSSTransition
                    in={isMenuOpen}
                    nodeRef={menuRef}
                    timeout={isRunningAcceptanceTest() ? 0 : MENU_TRANSITION_DURATION_IN_MS}
                    classNames={styles.menuTransitionClasses}
                    mountOnEnter
                    unmountOnExit
                    onExit={() => target?.focus()}
                >
                    <Overlay
                        onPress={(e) => {
                            cancelEvent(e);
                            setIsMenuOpen(false);
                        }}
                        disableScroll
                        role="presentation"
                    >
                        <FocusTrap disabled={!isMenuOpen} returnFocus={false}>
                            <div
                                style={{
                                    outline: 'none',
                                    ...applyCssVars({
                                        [styles.vars.maxWidth]:
                                            `${Math.min(styles.MENU_MAX_WIDTH, Math.max(0, windowSize.width))}px`,
                                        ...(width && {
                                            [styles.vars.width]: `${width}px`,
                                        }),
                                        ...(itemsComputedProps
                                            ? {
                                                  [styles.vars.top]: `${itemsComputedProps.top}px`,
                                                  [styles.vars.left]: `${itemsComputedProps.left}px`,
                                                  [styles.vars.maxHeight]:
                                                      `${itemsComputedProps.maxHeight}px`,
                                                  [styles.vars.transformOrigin]:
                                                      itemsComputedProps.transformOrigin,
                                              }
                                            : {}),
                                    }),
                                }}
                                role="menu"
                                tabIndex={-1}
                            >
                                <MenuContext.Provider
                                    value={{
                                        isMenuOpen,
                                        closeMenu: () => setIsMenuOpen(false),
                                    }}
                                >
                                    {renderMenu(menuProps)}
                                </MenuContext.Provider>
                            </div>
                        </FocusTrap>
                    </Overlay>
                </CSSTransition>
            </Portal>
        </div>
    );
};
