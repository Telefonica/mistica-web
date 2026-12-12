import * as React from 'react';

import type {TableSortLabels} from './table-sort';
import type {ExclusifyUnion} from './utils/utility-types';

/*
 * No "use client" directive on purpose: table.tsx is not a client module and calls these guards during render.
 * In a React Server Component, a call to a function from a client module throws.
 * The heading types live here too, so table-header-cell.tsx imports from this module and never the reverse
 */

type TableSortableHeadingSettings = {
    /**
     * Renders the sort control of this column. A press goes ascending, descending, unsorted.
     * Needs the `sort` and `onSortChange` props of the Table
     */
    sortable: true;
    /**
     * Desktop tooltip with the next action, on hover and on focus. Not shown by default. Screen readers hear the
     * next action as the description of the sort control in all cases
     */
    sortTooltip?: boolean;
    /**
     * Default: "Ordenar ascendente" in the tooltip, "Pulsa para ordenar ascendente" for screen readers, and
     * "Ordenado por {columnName}, en orden ascendente" in the announcement, translated into each language. A
     * custom pair goes into all the sentences
     */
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

export type TableHeadingFilter = {
    /** Accessible name of the filter trigger of this column, for example "Filter status" */
    'aria-label': string;
    /**
     * The column has a filter applied: the trigger shows the filled icon, and screen readers hear "Filter applied"
     * (the `tableFilterActive` text of the theme) as its description
     */
    active?: boolean;
};

export type TableHeadingCell = {
    /**
     * Custom content next to the title, in the header cell and next to the column label of every
     * collapse-rows card. Its accessibility belongs to the product. In collapse-rows mode every card
     * renders its own copy, so a test that looks for the slot must scope the query to a columnheader
     * or a row
     */
    slot?: React.ReactNode;
    /**
     * Renders the filter trigger of this column, after the sort control. Needs the `renderFilter` prop of
     * the Table, which decides what the trigger opens
     */
    filter?: TableHeadingFilter;
} & TableHeadingSorting;

export type TableHeading = React.ReactNode | TableHeadingCell;

/** The heading of a Table with no `sort` and `onSortChange` props, where no column can be sortable */
export type TableNonSortableHeading = React.ReactNode | Extract<TableHeadingCell, {sortable?: false}>;

/**
 * The heading of a Table with no `renderFilter` prop, where no column can have a filter trigger. For a Table
 * with neither the sort props nor `renderFilter`: `TableNonSortableHeading & TableNonFilterableHeading`
 */
export type TableNonFilterableHeading = React.ReactNode | (TableHeadingCell & {filter?: undefined});

export type SortableHeadingCell = Extract<TableHeadingCell, {sortable: true}>;

export const isTableHeadingCell = (heading: TableHeading): heading is TableHeadingCell =>
    typeof heading === 'object' && heading !== null && !React.isValidElement(heading) && 'title' in heading;

export const isSortableHeading = (heading: TableHeading): heading is SortableHeadingCell =>
    isTableHeadingCell(heading) && heading.sortable === true;

export const getHeadingFilter = (heading: TableHeading): TableHeadingFilter | undefined =>
    isTableHeadingCell(heading) ? heading.filter : undefined;

export const getHeadingTitle = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.title : heading;

/** The name of the column in words: `columnName`, else a text title. undefined for a node title */
export const getHeadingColumnName = (heading: TableHeading): string | undefined => {
    if (isSortableHeading(heading) && heading.columnName !== undefined) {
        return heading.columnName;
    }

    const title = getHeadingTitle(heading);
    return typeof title === 'string' ? title : undefined;
};
