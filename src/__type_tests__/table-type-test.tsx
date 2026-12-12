import * as React from 'react';
import {Table} from '../table';
import {Menu} from '../menu';

import type {TableHeading, TableNonFilterableHeading, TableNonSortableHeading} from '../table-heading';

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

// @ts-expect-error headerControlsDisabled needs the sort props or renderFilter: without them there is no control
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

const sortableHeadings: Array<TableNonFilterableHeading> = [{title: 'Name', sortable: true}];
<Table heading={sortableHeadings} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error an array that can hold a sortable column needs the sort props
<Table heading={sortableHeadings} />;

const filterableHeadings: Array<TableNonSortableHeading> = ['Name', {title: 'Calories'}];
<Table heading={filterableHeadings} renderFilter={() => null} />;
<Table heading={filterableHeadings} renderFilter={() => null} headerControlsDisabled />;
<Table heading={['Name']} content={[{id: 'ana', cells: ['Ana']}]} renderFilter={() => null} />;
// @ts-expect-error with renderFilter, a row needs an id: a filter removes rows and the others move
<Table heading={['Name']} content={[{cells: ['Ana']}]} renderFilter={() => null} />;
// @ts-expect-error an array that can hold a column with filter needs renderFilter
<Table heading={filterableHeadings} />;

const allHeadings: Array<TableHeading> = [{title: 'Name', sortable: true}];
<Table heading={allHeadings} sort={null} onSortChange={onSortChange} renderFilter={() => null} />;
// @ts-expect-error an array that can hold a column with filter needs renderFilter
<Table heading={allHeadings} sort={null} onSortChange={onSortChange} />;

const plainHeadings: Array<TableNonSortableHeading & TableNonFilterableHeading> = [
    'Name',
    {title: 'Calories'},
];
<Table heading={plainHeadings} />;

const filter = {'aria-label': 'Filter calories', active: true};

<Table
    heading={['Name', {title: 'Calories', filter}]}
    renderFilter={({column, renderTrigger}) => (column === 1 ? renderTrigger({onPress: () => {}}) : null)}
/>;
<Table
    heading={[{title: 'Name', sortable: true, filter}]}
    sort={null}
    onSortChange={onSortChange}
    renderFilter={({renderTrigger}) => (
        <Menu
            renderTarget={renderTrigger}
            renderMenu={({ref, className}) => <div ref={ref} className={className} />}
        />
    )}
/>;
<Table
    heading={[{title: 'Calories', filter}]}
    renderFilter={({renderTrigger}) =>
        renderTrigger({onPress: (trigger: HTMLElement) => trigger.focus(), 'aria-haspopup': 'dialog'})
    }
/>;
<Table
    heading={[{title: 'Calories', filter}]}
    renderFilter={({renderTrigger}) =>
        renderTrigger({onPress: () => {}, 'aria-haspopup': 'listbox', 'aria-expanded': false})
    }
/>;

// @ts-expect-error a column with filter needs renderFilter
<Table heading={[{title: 'Calories', filter}]} />;

// @ts-expect-error a column with filter needs renderFilter, also in a sortable Table
<Table heading={[{title: 'Calories', sortable: true, filter}]} sort={null} onSortChange={onSortChange} />;

// @ts-expect-error a filter needs an aria-label for its trigger
<Table heading={[{title: 'Calories', filter: {active: true}}]} />;

<Table
    heading={[{title: 'Calories', filter}]}
    // @ts-expect-error a popup that is not a Mística Menu must give aria-expanded
    renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}, 'aria-haspopup': 'listbox'})}
/>;

<Table
    heading={[{title: 'Calories', filter}]}
    // @ts-expect-error aria-expanded needs aria-haspopup
    renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}, 'aria-expanded': true})}
/>;

// The excess property check must work in every combination of the sort and filter props
// @ts-expect-error a misspelled key in a heading item, no sort props and no renderFilter
<Table heading={[{title: 'Calories', fliter: filter}]} />;
// @ts-expect-error a misspelled key in a heading item, with the sort props
<Table heading={[{title: 'Calories', sortabel: true}]} sort={null} onSortChange={onSortChange} />;
// @ts-expect-error a misspelled key in a heading item, with renderFilter
<Table heading={[{title: 'Calories', fliter: filter}]} renderFilter={() => null} />;
<Table
    // @ts-expect-error a misspelled key in a heading item, with the sort props and renderFilter
    heading={[{title: 'Calories', sortabel: true}]}
    sort={null}
    onSortChange={onSortChange}
    renderFilter={() => null}
/>;

<Table heading={[{title: 'Calories', filter}]} renderFilter={() => null} filterLabel="Filters, 1 applied" />;
// @ts-expect-error filterLabel needs renderFilter
<Table heading={['Name']} filterLabel="Filters" />;
