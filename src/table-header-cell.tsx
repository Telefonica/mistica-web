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

// Figma 2904:7730: 56 px with one control (12 + 32 + 12), 104 px with the sort and the filter controls
const COLUMN_WITH_ONE_CONTROL_MIN_WIDTH = '56px';
const COLUMN_WITH_TWO_CONTROLS_MIN_WIDTH = '104px';

const getControlsMinWidth = (columnWidth: number | string | undefined, controlsCount: 1 | 2) => {
    const minWidth =
        controlsCount === 2 ? COLUMN_WITH_TWO_CONTROLS_MIN_WIDTH : COLUMN_WITH_ONE_CONTROL_MIN_WIDTH;

    // max() accepts only lengths: a keyword such as "auto" would make the whole declaration invalid
    if (columnWidth === undefined || (typeof columnWidth === 'string' && /^[a-z-]+$/i.test(columnWidth))) {
        return minWidth;
    }

    return `max(${minWidth}, ${typeof columnWidth === 'number' ? `${columnWidth}px` : columnWidth})`;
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
    /** What the renderFilter prop of the Table returned for this column */
    filterTrigger?: React.ReactNode;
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
    filterTrigger,
}: TableHeaderCellProps): JSX.Element => {
    const titleId = React.useId();
    const descriptionId = React.useId();
    const {isDesktopOrBigger} = useScreenSize();
    const themeVariant = useThemeVariant();
    const {getNextActionText} = useTableSortTexts();

    const title = getHeadingTitle(heading);
    const slot = getHeadingSlot(heading);

    // aria-sort also goes on a column with no sort control, when an element outside the Table sorts it
    const direction = sort?.column === column ? sort.direction : undefined;
    const style = {minWidth: columnWidth, width: columnWidth};

    // renderFilter can return null for a column: then the cell has no filter control
    const filterControl =
        filterTrigger === null || filterTrigger === undefined ? null : (
            <div className={styles.filterTrigger}>{filterTrigger}</div>
        );

    const controlsClassName = classNames(styles.headerControls, {
        [styles.headerControlsAtEnd]: textAlign === 'left',
    });

    if (!onSortChange) {
        if (!slot && !filterControl) {
            return (
                <th scope="col" aria-sort={direction} className={className} style={style}>
                    {title}
                </th>
            );
        }

        return (
            // Without aria-labelledby, the slot content and the trigger name would be part of the name of the column
            <th
                scope="col"
                aria-sort={direction}
                aria-labelledby={titleId}
                className={className}
                style={filterControl ? {...style, minWidth: getControlsMinWidth(columnWidth, 1)} : style}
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
                    {slot && <div className={styles.headerSlot}>{slot}</div>}
                    {filterControl && <div className={controlsClassName}>{filterControl}</div>}
                </div>
            </th>
        );
    }

    const nextSort = getNextSort(sort, column);
    const nextActionText = getNextActionText(nextSort, heading.sortLabels);
    const describedBy = heading.sortTooltip ? descriptionId : undefined;
    const SortIcon = getSortIcon(direction);
    // A node title can hold its own press handlers, so only the sort icon button sorts, like with a slot
    const isFullCellButton = !slot && typeof title === 'string';

    const handleSortPress = () => {
        // aria-disabled keeps the control focusable, so a keyboard press still arrives here
        if (sortDisabled) {
            return;
        }

        onSortChange(nextSort);
    };

    const sortControl = isFullCellButton ? (
        <div className={styles.fullCellSortButtonContainer}>
            <BaseTouchable
                className={styles.fullCellSortButton}
                onPress={handleSortPress}
                aria-labelledby={titleId}
                aria-describedby={describedBy}
                aria-disabled={sortDisabled}
            >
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
                aria-describedby={describedBy}
                aria-disabled={sortDisabled}
            />
        </div>
    );

    const hasVisibleTooltip = !!heading.sortTooltip && isDesktopOrBigger;
    /**
     * Figma: when the whole cell is the sort button, the tooltip points to the middle of the cell. With a
     * filter trigger in the cell, the tooltip goes on the sort control instead: the Tooltip opens on the
     * hover and the focus events that bubble from its target, so a cell target would open it on the trigger
     */
    const hasCellTooltip = hasVisibleTooltip && isFullCellButton && !filterControl;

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
            <span id={titleId} className={styles.headerTitle}>
                {title}
            </span>
            {slot && <div className={styles.headerSlot}>{slot}</div>}
            <div className={controlsClassName}>
                {hasVisibleTooltip && !hasCellTooltip ? (
                    <Tooltip description={nextActionText} target={sortControl} />
                ) : (
                    sortControl
                )}
                {filterControl}
            </div>
        </div>
    );

    return (
        <th
            scope="col"
            aria-sort={direction}
            aria-labelledby={titleId}
            className={classNames(className, styles.sortableHeader, {
                [styles.fullCellSortHeader]: isFullCellButton,
                [styles.fullCellSortHeaderBrand]: isFullCellButton && themeVariant === 'brand',
            })}
            style={{...style, minWidth: getControlsMinWidth(columnWidth, filterControl ? 2 : 1)}}
        >
            {hasCellTooltip ? (
                /**
                 * The wrapper lets the presses through to the ::after of the button, and the hover and
                 * focus events of the button still bubble up to it
                 */
                <Tooltip
                    description={nextActionText}
                    target={cellContent}
                    targetStyle={{pointerEvents: 'none'}}
                />
            ) : (
                cellContent
            )}
            {describedBy && (
                <span id={describedBy} hidden>
                    {nextActionText}
                </span>
            )}
        </th>
    );
};

type TableSortLiveRegionProps = {
    heading: ReadonlyArray<TableHeading>;
    sort: TableSort | null;
};

export const TableSortLiveRegion = ({heading, sort}: TableSortLiveRegionProps): JSX.Element => {
    const getAnnouncementText = useTableSortAnnouncementText();
    const sortedHeading = sort ? heading[sort.column] : undefined;
    const sortedColumnName = getHeadingColumnName(sortedHeading);

    // An element outside the Table can sort a column with a node title and no columnName: nothing is announced
    const text =
        sort && sortedColumnName === undefined
            ? undefined
            : getAnnouncementText(
                  sort,
                  sortedColumnName ?? '',
                  isSortableHeading(sortedHeading) ? sortedHeading.sortLabels : undefined
              );

    return <TableSortAnnouncement sort={sort} text={text} />;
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
