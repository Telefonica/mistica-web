'use client';
import * as React from 'react';
import classNames from 'classnames';
import IconArrowUpDownRegular from '@telefonica/mistica-icons/icon-arrow-up-down-regular';
import IconArrowLineUpRegular from '@telefonica/mistica-icons/icon-arrow-line-up-regular';
import IconArrowLineDownRegular from '@telefonica/mistica-icons/icon-arrow-line-down-regular';
import * as styles from './table.css';
import {vars} from './skins/skin-contract.css';
import {Text1} from './text';
import {BaseTouchable} from './touchable';
import {InternalIconButton} from './icon-button';
import {iconSize} from './icon-button.css';
import Tooltip from './tooltip';
import ScreenReaderOnly from './screen-reader-only';
import {useScreenSize} from './hooks';
import {useThemeVariant} from './theme-variant-context';
import {
    TableSortAnnouncement,
    getNextSort,
    useTableSortAnnouncementText,
    useTableSortTexts,
} from './table-sort';
import {isSortableHeading, isTableHeadingCell} from './table-heading';

import type {SortableHeadingCell, TableHeading} from './table-heading';
import type {TableSort} from './table-sort';
import type {ExclusifyUnion} from './utils/utility-types';

const getHeadingTitle = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.title : heading;

const getHeadingColumnName = (heading: TableHeading): string | undefined => {
    if (isSortableHeading(heading) && heading.columnName !== undefined) {
        return heading.columnName;
    }

    const title = getHeadingTitle(heading);
    return typeof title === 'string' ? title : undefined;
};

const getHeadingSlot = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.slot : undefined;

/**
 * VoiceOver reads a description again when its text changes, also before a live region. While the focus is
 * inside the element, the hook keeps the value of the moment the focus entered, and it catches up when the
 * focus leaves. Native listeners, because a table and a th are not interactive elements and do not take
 * React focus handlers
 */
const useValueFrozenWhileFocusWithin = <T,>(
    elementRef: React.RefObject<HTMLElement | null>,
    value: T,
    isEnabled = true
): {value: T; isFocusWithin: boolean} => {
    // A box, because null and undefined are valid values to keep
    const [frozen, setFrozen] = React.useState<{value: T} | null>(null);
    const valueRef = React.useRef(value);
    valueRef.current = value;

    React.useEffect(() => {
        const element = elementRef.current;
        if (!element || !isEnabled) {
            return;
        }

        const handleFocusIn = () => {
            setFrozen((current) => current ?? {value: valueRef.current});
        };

        const handleFocusOut = (event: FocusEvent) => {
            if (element.contains(event.relatedTarget as Node | null)) {
                return;
            }

            setFrozen(null);
        };

        element.addEventListener('focusin', handleFocusIn);
        element.addEventListener('focusout', handleFocusOut);

        return () => {
            element.removeEventListener('focusin', handleFocusIn);
            element.removeEventListener('focusout', handleFocusOut);
        };
    }, [elementRef, isEnabled]);

    return frozen ? {value: frozen.value, isFocusWithin: true} : {value, isFocusWithin: false};
};

/** A sort control tells the table which column it sorted, so the announcement can add the next action */
const TableSortPressContext = React.createContext<(column: number) => void>(() => {});

// Figma: the sort control is 32 px wide and the cell keeps 12 px of padding on each side
const SORTABLE_COLUMN_MIN_WIDTH = '56px';

const getSortableMinWidth = (columnWidth: number | string | undefined) => {
    // max() accepts only lengths: a keyword such as "auto" would make the whole declaration invalid
    if (columnWidth === undefined || (typeof columnWidth === 'string' && /^[a-z-]+$/i.test(columnWidth))) {
        return SORTABLE_COLUMN_MIN_WIDTH;
    }

    return `max(${SORTABLE_COLUMN_MIN_WIDTH}, ${typeof columnWidth === 'number' ? `${columnWidth}px` : columnWidth})`;
};

const getSortIcon = (direction: TableSort['direction'] | undefined) => {
    if (direction === 'ascending') {
        return IconArrowLineUpRegular;
    }

    return direction === 'descending' ? IconArrowLineDownRegular : IconArrowUpDownRegular;
};

/** The Table sends `onSortChange` only to a sortable heading, so the check on it also narrows `heading` */
export type TableHeaderCellSortProps = ExclusifyUnion<
    | {
          heading: SortableHeadingCell;
          sort: TableSort | null;
          onSortChange: (sort: TableSort | null) => void;
          sortDisabled?: boolean;
      }
    | {
          heading: TableHeading;
          /** Gives aria-sort to a column sorted from outside. undefined when the Table has no sort props */
          sort?: TableSort | null;
          onSortChange?: undefined;
      }
>;

type TableHeaderCellProps = {
    column: number;
    columnWidth?: number | string;
    textAlign: 'left' | 'right' | 'center';
    verticalAlign: 'top' | 'middle';
    className: string;
} & TableHeaderCellSortProps;

/**
 * The th of a column. It lives in a client component because of useId and the sort handlers: the Table
 * itself does not need the "use client" directive
 */
export const TableHeaderCell = ({
    heading,
    column,
    columnWidth,
    sort,
    onSortChange,
    sortDisabled,
    textAlign,
    verticalAlign,
    className,
}: TableHeaderCellProps): JSX.Element => {
    const titleId = React.useId();
    const descriptionId = React.useId();
    const {isDesktopOrBigger} = useScreenSize();
    const themeVariant = useThemeVariant();
    const {getNextActionText, getNextActionHint} = useTableSortTexts();
    const notifySortPress = React.useContext(TableSortPressContext);
    const headerCellRef = React.useRef<HTMLTableCellElement>(null);

    const title = getHeadingTitle(heading);
    const slot = getHeadingSlot(heading);

    // aria-sort also goes on a column with no sort control, when an element outside the Table sorts it
    const direction = sort?.column === column ? sort.direction : undefined;
    const style = {minWidth: columnWidth, width: columnWidth};

    const nextSort = getNextSort(sort ?? null, column);
    const sortLabels = isSortableHeading(heading) ? heading.sortLabels : undefined;
    const nextActionText = getNextActionText(nextSort, sortLabels);
    // The announcement already says the next action after a press, so the description must stay silent
    const {value: describedActionHint} = useValueFrozenWhileFocusWithin(
        headerCellRef,
        getNextActionHint(nextSort, sortLabels),
        !!onSortChange
    );

    if (!onSortChange) {
        if (!slot) {
            return (
                <th scope="col" aria-sort={direction} className={className} style={style}>
                    {title}
                </th>
            );
        }

        return (
            // Without aria-labelledby, the slot content would be part of the name of the column
            <th
                scope="col"
                aria-sort={direction}
                aria-labelledby={titleId}
                className={className}
                style={style}
            >
                <div
                    className={classNames(
                        styles.headerCell,
                        styles.headerCellAlign[textAlign],
                        styles.headerCellVerticalAlign[verticalAlign]
                    )}
                >
                    <span id={titleId} className={styles.headerTitle}>
                        {title}
                    </span>
                    <div className={styles.headerSlot}>{slot}</div>
                </div>
            </th>
        );
    }

    const SortIcon = getSortIcon(direction);
    // A node title can hold its own press handlers, so only the sort icon button sorts, like with a slot
    const isFullCellButton = !slot && typeof title === 'string';

    const handleSortPress = () => {
        // aria-disabled keeps the control focusable, so a keyboard press still arrives here
        if (sortDisabled) {
            return;
        }

        notifySortPress(column);
        onSortChange(nextSort);
    };

    const sortControl = isFullCellButton ? (
        <div className={styles.fullCellSortButtonContainer}>
            <BaseTouchable
                className={styles.fullCellSortButton}
                onPress={handleSortPress}
                aria-describedby={descriptionId}
                aria-disabled={sortDisabled}
            >
                <ScreenReaderOnly>
                    <span>{title}</span>
                </ScreenReaderOnly>
                <span
                    aria-hidden
                    className={classNames(styles.fullCellSortIcon, {
                        [styles.sortIconHiddenUntilInteraction]: !direction,
                    })}
                >
                    {/* A separate element, so the hover rule of the parent does not cancel the opacity */}
                    <span
                        className={classNames(styles.fullCellSortIcon, {
                            [styles.sortIconDisabled]: sortDisabled,
                        })}
                    >
                        <SortIcon size={iconSize.small} color={vars.colors.neutralHigh} />
                    </span>
                </span>
            </BaseTouchable>
        </div>
    ) : (
        <div
            className={classNames(styles.iconButtonSortControl, {
                [styles.sortIconHiddenUntilInteraction]: !direction,
            })}
        >
            <InternalIconButton
                Icon={SortIcon}
                small
                bleedY
                type="neutral"
                backgroundType="transparent"
                onPress={handleSortPress}
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                aria-disabled={sortDisabled}
            />
        </div>
    );

    const hasVisibleTooltip = !!heading.sortTooltip && isDesktopOrBigger;

    const cellContent = (
        <div
            className={classNames(
                styles.headerCell,
                styles.headerCellAlign[textAlign],
                styles.headerCellVerticalAlign[verticalAlign],
                {
                    // A press on the title reaches the ::after of the button, which covers the cell
                    [styles.headerCellClickThrough]: isFullCellButton,
                }
            )}
        >
            {/**
             * When the whole cell is the button, this title is only visual. The button holds a screen reader
             * copy, so the button is the only readable child of the th and both get the name from its text,
             * like in the APG example. A readable title made iOS VoiceOver say "Calories, Calories", and an
             * explicit name on the th did the same on macOS
             */}
            <span id={titleId} className={styles.headerTitle} aria-hidden={isFullCellButton || undefined}>
                {title}
            </span>
            {slot && <div className={styles.headerSlot}>{slot}</div>}
            <div
                className={classNames(styles.headerControls, {
                    [styles.headerControlsAtEnd]: textAlign === 'left',
                })}
            >
                {hasVisibleTooltip && !isFullCellButton ? (
                    <Tooltip description={nextActionText} target={sortControl} />
                ) : (
                    sortControl
                )}
            </div>
        </div>
    );

    return (
        <th
            ref={headerCellRef}
            scope="col"
            aria-sort={direction}
            aria-labelledby={isFullCellButton ? undefined : titleId}
            className={classNames(className, styles.sortableHeader, {
                [styles.fullCellSortHeader]: isFullCellButton,
                [styles.fullCellSortHeaderBrand]: isFullCellButton && themeVariant === 'brand',
            })}
            style={{...style, minWidth: getSortableMinWidth(columnWidth)}}
        >
            {hasVisibleTooltip && isFullCellButton ? (
                /**
                 * Figma: when the whole cell is the sort button, the tooltip points to the middle of the
                 * cell, not to the icon. The wrapper lets the presses through to the ::after of the
                 * button, and the hover and focus events of the button still bubble up to it
                 */
                <Tooltip
                    description={nextActionText}
                    target={cellContent}
                    targetStyle={{pointerEvents: 'none'}}
                />
            ) : (
                cellContent
            )}
            {/* The name is only the title (spec 2880:5310): screen readers hear the action here, also without tooltip */}
            <span id={descriptionId} hidden>
                {describedActionHint}
            </span>
        </th>
    );
};

/**
 * The sentence about a sort: "Ordenado por {columnName}, {words}" or "Tabla sin ordenar". undefined when it
 * cannot name the column: an element outside the Table can sort a column with a node title and no columnName
 */
const useGetSortText = (heading: ReadonlyArray<TableHeading>) => {
    const getAnnouncementText = useTableSortAnnouncementText();

    return (sort: TableSort | null): string | undefined => {
        const sortedHeading = sort ? heading[sort.column] : undefined;
        const sortedColumnName = getHeadingColumnName(sortedHeading);

        if (sort && sortedColumnName === undefined) {
            return undefined;
        }

        return getAnnouncementText(
            sort,
            sortedColumnName ?? '',
            isSortableHeading(sortedHeading) ? sortedHeading.sortLabels : undefined
        );
    };
};

type TableElementWithSortStatusProps = {
    heading: ReadonlyArray<TableHeading>;
    /** undefined when the Table has no sort props: no live region and no description */
    sort: TableSort | null | undefined;
    className: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
    children: React.ReactNode;
};

/**
 * The live region announces every sort change. A user who comes back to the table did not hear it, so the
 * table also describes its current sort. An unsorted table has nothing to tell.
 *
 * After a press, the announcement says the new state and then the next action of the pressed control:
 * "Ordenado por Calories, en orden ascendente. Pulsa para ordenar descendente". The descriptions of the
 * table and of the control do not change while the focus is inside, so VoiceOver says nothing before it.
 * The Table is a server component, so the id of the description comes from this client component
 */
export const TableElementWithSortStatus = ({
    heading,
    sort,
    children,
    'aria-describedby': ariaDescribedBy,
    ...tableProps
}: TableElementWithSortStatusProps): JSX.Element => {
    const sortDescriptionId = React.useId();
    const tableRef = React.useRef<HTMLTableElement>(null);
    const [pressedColumn, setPressedColumn] = React.useState<number>();
    const getSortText = useGetSortText(heading);
    const {getNextActionHint} = useTableSortTexts();
    const {value: describedSort, isFocusWithin} = useValueFrozenWhileFocusWithin(
        tableRef,
        sort,
        sort !== undefined
    );

    const descriptionText = describedSort ? getSortText(describedSort) : undefined;
    const describedBy = [ariaDescribedBy, descriptionText ? sortDescriptionId : undefined]
        .filter(Boolean)
        .join(' ');

    const getAnnouncementText = (currentSort: TableSort | null) => {
        const stateText = getSortText(currentSort);
        // A change from outside the table has no pressed control, so there is no next action to tell
        if (!stateText || !isFocusWithin || pressedColumn === undefined) {
            return stateText;
        }

        const pressedHeading = heading[pressedColumn];
        const actionHint = getNextActionHint(
            getNextSort(currentSort, pressedColumn),
            isSortableHeading(pressedHeading) ? pressedHeading.sortLabels : undefined
        );

        return `${stateText}. ${actionHint}`;
    };

    return (
        <>
            <table {...tableProps} ref={tableRef} aria-describedby={describedBy || undefined}>
                <TableSortPressContext.Provider value={setPressedColumn}>
                    {children}
                </TableSortPressContext.Provider>
            </table>
            {sort !== undefined && <TableSortAnnouncement sort={sort} text={getAnnouncementText(sort)} />}
            {descriptionText && (
                <span id={sortDescriptionId} hidden>
                    {descriptionText}
                </span>
            )}
        </>
    );
};

/**
 * The column label of a collapse-rows card. It is aria-hidden because screen readers already read the
 * column name from the th. The slot stays outside, because it can hold a focusable element
 */
export const TableCardColumnLabel = ({heading}: {heading: TableHeading}): JSX.Element => {
    const slot = getHeadingSlot(heading);
    const label = (
        <Text1 medium color={vars.colors.textSecondary}>
            {getHeadingTitle(heading)}
        </Text1>
    );

    if (!slot) {
        return (
            <div className={styles.mobileCellHeading} aria-hidden>
                {label}
            </div>
        );
    }

    return (
        <div className={classNames(styles.mobileCellHeading, styles.mobileCellHeadingWithSlot)}>
            <div className={styles.mobileCellHeadingTitle} aria-hidden>
                {label}
            </div>
            <div className={styles.cardSlot}>{slot}</div>
        </div>
    );
};
