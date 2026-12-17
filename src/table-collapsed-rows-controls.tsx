'use client';
import * as React from 'react';
import classNames from 'classnames';
import Select from './select';
import {InternalIconButton} from './icon-button';
import {useTheme} from './hooks';
import * as tokens from './text-tokens';
import * as styles from './table.css';
import {getSortIcon} from './table-header-cell';
import {useTableSortTexts} from './table-sort';
import {getHeadingColumnName, isSortableHeading} from './table-heading';

import type {TableHeading} from './table-heading';
import type {TableSort, TableSortDirection} from './table-sort';

const UNSORTED_OPTION_VALUE = '';

type TableSortControlsProps = {
    heading: ReadonlyArray<TableHeading>;
    sort: TableSort | null;
    onSortChange: (sort: TableSort | null) => void;
    sortDisabled?: boolean;
    options: ReadonlyArray<{value: string; text: string}>;
};

const TableSortControls = ({heading, sort, onSortChange, sortDisabled, options}: TableSortControlsProps) => {
    const {texts, t} = useTheme();
    const {getNextActionText} = useTableSortTexts();
    const selectName = React.useId();

    const sortedHeading = sort ? heading[sort.column] : undefined;
    const nextDirection: TableSortDirection = sort?.direction === 'ascending' ? 'descending' : 'ascending';
    const isDirectionDisabled = !sort || sortDisabled;

    // The direction button never removes the sort: only the "Sin ordenar" option of the Select does
    const directionLabel = getNextActionText(
        {column: sort?.column ?? 0, direction: nextDirection},
        isSortableHeading(sortedHeading) ? sortedHeading.sortLabels : undefined
    );

    const handleColumnChange = (value: string) => {
        // The Select is controlled, so it shows the current sort again
        if (sortDisabled) {
            return;
        }

        onSortChange(
            value === UNSORTED_OPTION_VALUE ? null : {column: Number(value), direction: 'ascending'}
        );
    };

    const handleDirectionPress = () => {
        // aria-disabled keeps the button focusable, so a keyboard press still arrives here
        if (!sort || sortDisabled) {
            return;
        }

        onSortChange({column: sort.column, direction: nextDirection});
    };

    return (
        <>
            <div className={styles.controlsSelect}>
                <Select
                    small
                    optional
                    showOptionalLabel={false}
                    name={selectName}
                    label={texts.tableSortByLabel || t(tokens.tableSortByLabel)}
                    value={sort ? String(sort.column) : UNSORTED_OPTION_VALUE}
                    onChangeValue={handleColumnChange}
                    options={[
                        {
                            value: UNSORTED_OPTION_VALUE,
                            text: texts.tableUnsortedOption || t(tokens.tableUnsortedOption),
                        },
                        ...options,
                    ]}
                />
            </div>
            <InternalIconButton
                Icon={getSortIcon(sort?.direction)}
                small
                type="neutral"
                backgroundType="transparent"
                aria-label={directionLabel}
                aria-disabled={isDirectionDisabled}
                onPress={handleDirectionPress}
            />
        </>
    );
};

type TableCollapsedRowsControlsProps = {
    heading: ReadonlyArray<TableHeading>;
    /** What the renderFilter prop of the Table returned for the single trigger, or null */
    filterTrigger: React.ReactNode;
    /** undefined when the Table has no sort props */
    sort?: TableSort | null;
    onSortChange?: (sort: TableSort | null) => void;
    sortDisabled?: boolean;
};

/**
 * The area above the cards of a collapse-rows table on mobile, where the header is
 * hidden. A Select and a direction button sort, a single trigger filters
 */
export const TableCollapsedRowsControls = ({
    heading,
    sort,
    onSortChange,
    sortDisabled,
    filterTrigger,
}: TableCollapsedRowsControlsProps): JSX.Element | null => {
    // A column sorted from outside is listed too, so the Select can show it
    const sortOptions = heading.flatMap((header, column) => {
        const columnName = getHeadingColumnName(header);
        const isListed = isSortableHeading(header) || sort?.column === column;

        return isListed && columnName !== undefined ? [{value: String(column), text: columnName}] : [];
    });

    const hasSortZone = heading.some(isSortableHeading);
    const hasFilterTrigger = filterTrigger !== null && filterTrigger !== undefined;

    // onSortChange first: after `sort !== undefined` TypeScript considers it always defined
    const sortControls =
        hasSortZone && onSortChange && sort !== undefined ? (
            <TableSortControls
                heading={heading}
                sort={sort}
                onSortChange={onSortChange}
                sortDisabled={sortDisabled}
                options={sortOptions}
            />
        ) : null;

    if (!sortControls && !hasFilterTrigger) {
        return null;
    }

    return (
        <div
            className={classNames(styles.controls, {[styles.controlsFilterOnly]: !sortControls})}
            data-testid="TableCollapsedRowsControls"
        >
            {sortControls}
            {hasFilterTrigger && <div className={styles.controlsFilterTrigger}>{filterTrigger}</div>}
        </div>
    );
};
