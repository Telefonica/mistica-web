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

import type {TableSort, TableSortLabels} from './table-sort';
import type {ExclusifyUnion} from './utils/utility-types';

type TableSortableHeadingSettings = {
    /**
     * Renders the sort control of this column. A press goes ascending, descending, unsorted.
     * Needs the `sort` and `onSortChange` props of the Table
     */
    sortable: true;
    /** Desktop tooltip with the next action, on hover and on focus. Not shown by default */
    sortTooltip?: boolean;
    /** Default: "en orden ascendente" and "en orden descendente", translated into each language */
    sortLabels?: TableSortLabels;
};

type TableHeadingSorting = ExclusifyUnion<
    | {
          title: React.ReactNode;
          /** Columns are not sortable by default */
          sortable?: false;
      }
    | ({
          title: string;
          /** Name of the column in the sort announcement. Default: the title */
          columnName?: string;
      } & TableSortableHeadingSettings)
    | ({
          /**
           * With a node title, only the sort icon button sorts, not the whole cell. The title is also the name
           * of the sort button, so interactive content goes in the slot
           */
          title: Exclude<React.ReactNode, string>;
          /** Name of the column in the sort announcement, because a node title has no text to read */
          columnName: string;
      } & TableSortableHeadingSettings)
>;

export type TableHeadingCell = {
    /**
     * Custom content next to the title, in the header cell and next to the column label of every
     * collapse-rows card. Its accessibility belongs to the product. In collapse-rows mode every card
     * renders its own copy, so a test that looks for the slot must scope the query to a columnheader
     * or a row
     */
    slot?: React.ReactNode;
} & TableHeadingSorting;

export type TableHeading = React.ReactNode | TableHeadingCell;

/** The heading of a Table with no `sort` and `onSortChange` props, where no column can be sortable */
export type TableNonSortableHeading = React.ReactNode | Extract<TableHeadingCell, {sortable?: false}>;

export type SortableHeadingCell = Extract<TableHeadingCell, {sortable: true}>;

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
    const {getNextActionText} = useTableSortTexts();

    const title = getHeadingTitle(heading);
    const slot = getHeadingSlot(heading);

    // aria-sort also goes on a column with no sort control, when an element outside the Table sorts it
    const direction = sort?.column === column ? sort.direction : undefined;
    const style = {minWidth: columnWidth, width: columnWidth};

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
            scope="col"
            aria-sort={direction}
            aria-labelledby={titleId}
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
