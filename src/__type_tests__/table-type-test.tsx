import * as React from 'react';
import {Table} from '../table';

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
    headerControlsDisabled
/>;

// @ts-expect-error a sortable column needs the sort and onSortChange props
<Table heading={[{title: 'Name', sortable: true}]} />;

// @ts-expect-error sort and onSortChange go together
<Table heading={['Name']} sort={null} />;

// @ts-expect-error sort and onSortChange go together
<Table heading={['Name']} onSortChange={onSortChange} />;

// @ts-expect-error headerControlsDisabled needs the sort and onSortChange props
<Table heading={['Name']} headerControlsDisabled />;

<Table heading={['Name']} content={[['Ana'], {cells: ['Luis']}]} />;
<Table heading={['Name']} content={[{id: 'ana', cells: ['Ana']}]} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error with sort, a row needs an id: the product reorders the rows
<Table heading={['Name']} content={[{cells: ['Ana']}]} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error with sort, a row cannot be a plain array, which has no id
<Table heading={['Name']} content={[['Ana']]} sort={null} onSortChange={onSortChange} />;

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

const headings: Array<TableHeading> = [{title: 'Name', sortable: true}];
<Table heading={headings} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error an array that can hold a sortable column needs the sort props
<Table heading={headings} />;

const nonSortableHeadings: Array<TableNonSortableHeading> = ['Name', {title: 'Calories'}];
<Table heading={nonSortableHeadings} />;
