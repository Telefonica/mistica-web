import * as React from 'react';
import {Table} from '../table';
import Tag from '../tag';

import type {TableHeading, TableNonSortableHeading} from '../table-heading';

const onSortChange = () => {};

<Table heading={['Name', 'Calories']} content={[['Apple', '52']]} />;
<Table heading={[{title: 'Name'}, {title: <b>Calories</b>, sortable: false}]} />;
<Table heading={[{title: 'Name', sortable: true}]} sort={null} onSortChange={onSortChange} />;
<Table
    heading={[
        {title: 'Name', sortable: true, sortTooltip: true, sortLabels: {ascending: 'A-Z', descending: 'Z-A'}},
    ]}
    sort={{column: 0, direction: 'ascending'}}
    onSortChange={onSortChange}
    sortDisabled
/>;

// @ts-expect-error a sortable column needs the sort and onSortChange props
<Table heading={[{title: 'Name', sortable: true}]} />;

// @ts-expect-error sort and onSortChange go together
<Table heading={['Name']} sort={null} />;

// @ts-expect-error sort and onSortChange go together
<Table heading={['Name']} onSortChange={onSortChange} />;

// @ts-expect-error sortDisabled needs the sort and onSortChange props
<Table heading={['Name']} sortDisabled />;

<Table
    heading={[
        {title: 'kcal', columnName: 'Calories', sortable: true},
        {title: <b>Name</b>, columnName: 'Name', sortable: true},
    ]}
    sort={null}
    onSortChange={onSortChange}
/>;

// @ts-expect-error a sortable column with a node title needs a columnName
<Table heading={[{title: <b>Name</b>, sortable: true}]} sort={null} onSortChange={onSortChange} />;

// @ts-expect-error columnName needs a sortable column
<Table heading={[{title: <b>Name</b>, columnName: 'Name'}]} />;

// @ts-expect-error sortLabels needs a sortable column
<Table heading={[{title: 'Name', sortLabels: {ascending: 'A-Z', descending: 'Z-A'}}]} />;

// @ts-expect-error sortTooltip needs a sortable column
<Table heading={[{title: 'Name', sortTooltip: true}]} />;

const headings: Array<TableHeading> = [{title: 'Name', sortable: true}];
<Table heading={headings} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error an array that can hold a sortable column needs the sort props
<Table heading={headings} />;

const nonSortableHeadings: Array<TableNonSortableHeading> = ['Name', {title: 'Calories'}];
<Table heading={nonSortableHeadings} />;

// Row order: compareRows and rowData

type Row = {id: string; name: string; calories: number};
declare const ROWS: ReadonlyArray<Row>;

// The usage before sorting still compiles
<Table heading={['A']} content={[{cells: ['a1'], actions: []}]} emptyCase="Empty" />;
<Table heading={[{title: 'A', slot: <Tag>New</Tag>}]} content={[{id: '1', cells: ['a1']}]} />;

// Sort state without compareRows: the rows come already sorted, for example from the server
<Table
    heading={[{title: 'Name', sortable: true}]}
    content={[['a1']]}
    sort={null}
    onSortChange={onSortChange}
/>;

// The default sort on the cells needs no rowData
<Table
    heading={['Name', {title: 'Calories', sortable: true}]}
    content={[['Banana', 89], {id: 'apple', cells: ['Apple', 52]}]}
    sort={{column: 1, direction: 'ascending'}}
    onSortChange={onSortChange}
    compareRows="cells"
/>;

// rowData gets the product type by inference: `first.calories` is a number
<Table
    heading={['Name', {title: 'Calories', sortable: true}]}
    content={ROWS.map((row) => ({id: row.id, cells: [row.name, String(row.calories)], rowData: row}))}
    sort={{column: 1, direction: 'descending'}}
    onSortChange={onSortChange}
    compareRows={(first, second, {direction}) =>
        (direction === 'ascending' ? 1 : -1) * (first.calories - second.calories)
    }
/>;

// Rows with rowData and no compareRows function: allowed, for example when the server sorts
<Table content={ROWS.map((row) => ({cells: [row.name], rowData: row}))} />;

// @ts-expect-error compareRows needs sort and onSortChange
<Table content={[['a1']]} compareRows="cells" />;

// @ts-expect-error compareRows accepts only "cells" or a function
<Table content={[['a1']]} sort={null} onSortChange={onSortChange} compareRows="text" />;

// @ts-expect-error a compareRows function needs rowData on every row
<Table content={[{id: '1', cells: ['a1']}]} sort={null} onSortChange={onSortChange} compareRows={() => 0} />;

// @ts-expect-error a compareRows function needs an id on every row
<Table
    content={ROWS.map((row) => ({cells: [row.name], rowData: row}))}
    sort={null}
    onSortChange={onSortChange}
    compareRows={() => 0}
/>;

<Table
    content={ROWS.map((row) => ({id: row.id, cells: [row.name], rowData: row}))}
    sort={null}
    onSortChange={onSortChange}
    // @ts-expect-error rowData is a Row, so `first.missing` does not exist
    compareRows={(first, second) => first.missing - second.missing}
/>;
