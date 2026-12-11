'use client';
import * as React from 'react';
import {useTheme} from './hooks';

import type {TableSort} from './table-sort';

/**
 * The default sort, turned on with `compareRows="cells"`. It reads the cells of the sorted column:
 * - a string compares with the locale of the theme, with numeric order for digits ("30" before "120");
 * - a number compares by value, and comes before a string in the same column, in both directions;
 * - any other cell (JSX such as a Tag, null, undefined, a boolean, '') is empty: it goes last in both
 *   directions;
 * - equal cells keep the order of `content`.
 * Formatted values written as text ("1.234,56 €", "10/12/2026") need a `compareRows` function
 */
export type TableCompareCells = 'cells';

export type TableCompareRowsFunction<Data> = (first: Data, second: Data, sort: TableSort) => number;

export type TableSortableRow = {
    element: React.ReactElement;
    /** The cell of the sorted column, read by `compareRows="cells"` */
    sortedCell: React.ReactNode;
    rowData: unknown;
};

type SortValue = string | number;

const getSortValue = (cell: React.ReactNode): SortValue | undefined => {
    if (typeof cell === 'number') {
        return Number.isNaN(cell) ? undefined : cell;
    }

    // Without the trim, the default collation would put " Zebra" before "Apple"
    if (typeof cell === 'string' && cell.trim() !== '') {
        return cell.trim();
    }

    return undefined;
};

const compareSameTypeValues = (first: SortValue, second: SortValue, collator: Intl.Collator) =>
    typeof first === 'number' && typeof second === 'number'
        ? first - second
        : collator.compare(String(first), String(second));

const compareCells = (
    first: React.ReactNode,
    second: React.ReactNode,
    sort: TableSort,
    collator: Intl.Collator
): number => {
    const firstValue = getSortValue(first);
    const secondValue = getSortValue(second);

    // Empty cells go last and numbers go before text in both directions, so the direction applies after
    if (firstValue === undefined || secondValue === undefined) {
        return Number(firstValue === undefined) - Number(secondValue === undefined);
    }

    if (typeof firstValue !== typeof secondValue) {
        return typeof firstValue === 'number' ? -1 : 1;
    }

    const result = compareSameTypeValues(firstValue, secondValue, collator);
    return sort.direction === 'ascending' ? result : -result;
};

type TableSortedRowsProps = {
    rows: ReadonlyArray<TableSortableRow>;
    sort: TableSort | null;
    compareRows: TableCompareCells | TableCompareRowsFunction<unknown>;
};

/**
 * Orders the rows while `sort` is not null. It lives in a client component because the default sort
 * reads the locale of the theme: the Table itself does not need the "use client" directive
 */
export const TableSortedRows = ({rows, sort, compareRows}: TableSortedRowsProps): JSX.Element => {
    const {i18n} = useTheme();
    const collator = React.useMemo(() => new Intl.Collator(i18n.locale, {numeric: true}), [i18n.locale]);

    if (!sort) {
        return <>{rows.map((row) => row.element)}</>;
    }

    // Array.prototype.sort is stable, so equal rows keep the order of `content`
    const sortedRows = [...rows].sort((first, second) =>
        compareRows === 'cells'
            ? compareCells(first.sortedCell, second.sortedCell, sort, collator)
            : compareRows(first.rowData, second.rowData, sort)
    );

    return <>{sortedRows.map((row) => row.element)}</>;
};
