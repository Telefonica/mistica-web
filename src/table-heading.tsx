import * as React from 'react';

import type {SortableHeadingCell, TableHeading, TableHeadingCell} from './table-header-cell';

/*
 * No "use client" directive on purpose: table.tsx is not a client module and calls these guards during render.
 * In a React Server Component, a call to a function from a client module throws
 */

export const isTableHeadingCell = (heading: TableHeading): heading is TableHeadingCell =>
    typeof heading === 'object' && heading !== null && !React.isValidElement(heading) && 'title' in heading;

export const isSortableHeading = (heading: TableHeading): heading is SortableHeadingCell =>
    isTableHeadingCell(heading) && heading.sortable === true;
