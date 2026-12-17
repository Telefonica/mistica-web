import * as React from 'react';
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {ThemeContextProvider, Menu, MenuItem, Table} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';

import type {TableEmptyCaseType, TableFilterRenderProps, TableHeadingCell, TableSort} from '..';

test('Row actions in collapsed-rows mode are accessible', async () => {
    const firstActionClickSpy = jest.fn();
    const secondActionClickSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                responsive="collapse-rows"
                content={[
                    {
                        cells: ['Slice of pizza'],
                        actions: [
                            {Icon: IconLightningRegular, onPress: firstActionClickSpy, label: 'action 1'},
                            {Icon: IconLightningRegular, onPress: secondActionClickSpy, label: 'action 2'},
                        ],
                    },
                ]}
            />
        </ThemeContextProvider>
    );

    await userEvent.click(await screen.findByRole('button', {name: 'action 1'}));
    await userEvent.click(await screen.findByRole('button', {name: 'action 2'}));

    expect(firstActionClickSpy).toHaveBeenCalledTimes(1);
    expect(secondActionClickSpy).toHaveBeenCalledTimes(1);
});

test('Heading slot is rendered next to the title and is not part of the column name', async () => {
    const slotClickSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={[
                    'Type of food',
                    {
                        title: 'Calories',
                        slot: (
                            <button type="button" onClick={slotClickSpy}>
                                Calories info
                            </button>
                        ),
                    },
                ]}
                content={[['Slice of pizza', '450']]}
            />
        </ThemeContextProvider>
    );

    const caloriesHeader = screen.getByRole('columnheader', {name: 'Calories'});
    expect(screen.getByRole('columnheader', {name: 'Type of food'})).toBeInTheDocument();

    await userEvent.click(within(caloriesHeader).getByRole('button', {name: 'Calories info'}));

    expect(slotClickSpy).toHaveBeenCalledTimes(1);
});

test('Heading item without slot keeps the markup of a plain heading', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Type of food', {title: 'Calories'}]} content={[['Slice of pizza', '450']]} />
        </ThemeContextProvider>
    );

    const plainHeader = screen.getByRole('columnheader', {name: 'Type of food'});
    const objectHeader = screen.getByRole('columnheader', {name: 'Calories'});

    expect(objectHeader).not.toHaveAttribute('aria-labelledby');
    expect(objectHeader.innerHTML).toBe('Calories');
    expect(plainHeader.innerHTML).toBe('Type of food');
});

test('Heading slot is copied next to the column label of every collapse-rows card', async () => {
    const slotClickSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                responsive="collapse-rows"
                heading={[
                    'Type of food',
                    {
                        title: 'Calories',
                        slot: (
                            <button type="button" onClick={slotClickSpy}>
                                Calories info
                            </button>
                        ),
                    },
                ]}
                content={[
                    ['Slice of pizza', '450'],
                    ['Hamburger', '350'],
                ]}
            />
        </ThemeContextProvider>
    );

    const caloriesHeader = screen.getByRole('columnheader', {name: 'Calories'});
    const hamburgerRow = screen.getByRole('row', {name: /Hamburger/});
    // The name of the cell leaves out the aria-hidden column label, but keeps the slot
    const hamburgerCaloriesCell = within(hamburgerRow).getByRole('cell', {name: 'Calories info 350'});

    expect(screen.getAllByRole('button', {name: 'Calories info'})).toHaveLength(3);
    expect(within(caloriesHeader).getByRole('button', {name: 'Calories info'})).toBeInTheDocument();
    expect(within(hamburgerCaloriesCell).getByText('Calories')).toBeInTheDocument();

    await userEvent.click(within(hamburgerCaloriesCell).getByRole('button', {name: 'Calories info'}));

    expect(slotClickSpy).toHaveBeenCalledTimes(1);
});

test('Rows with id keep the state of their cells when the order changes', async () => {
    const renderTable = (names: Array<string>) => (
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Note']}
                content={names.map((name) => ({
                    id: name,
                    cells: [name, <input key={name} aria-label={`${name} note`} />],
                }))}
            />
        </ThemeContextProvider>
    );

    const {rerender} = render(renderTable(['Pizza', 'Salad']));

    await userEvent.type(screen.getByRole('textbox', {name: 'Pizza note'}), 'tasty');
    rerender(renderTable(['Salad', 'Pizza']));

    expect(screen.getByRole('textbox', {name: 'Pizza note'})).toHaveValue('tasty');
    expect(screen.getByRole('textbox', {name: 'Salad note'})).toHaveValue('');
});

test('Duplicated row ids log an error', () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                content={[
                    {id: 'pizza', cells: ['Pizza']},
                    {id: 'pizza', cells: ['Another pizza']},
                ]}
            />
        </ThemeContextProvider>
    );

    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Duplicated ids: pizza'));

    consoleErrorSpy.mockRestore();
});

const EmptyAfterFilterTable = ({emptyCaseType}: {emptyCaseType?: TableEmptyCaseType}) => {
    const [isFiltered, setIsFiltered] = React.useState(false);

    return (
        <ThemeContextProvider theme={makeTheme()}>
            <button onClick={() => setIsFiltered(!isFiltered)}>Toggle filter</button>
            <Table
                heading={['Food']}
                content={isFiltered ? [] : [{cells: ['Pizza']}]}
                emptyCase={{
                    noData: 'No food',
                    noResults: <b>No food matches the filters</b>,
                    error: 'We could not load the food',
                }}
                emptyCaseType={isFiltered ? emptyCaseType ?? 'noResults' : 'noData'}
            />
        </ThemeContextProvider>
    );
};

test('A noResults empty state is announced politely, also when emptyCase is a node', async () => {
    render(<EmptyAfterFilterTable />);

    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', {name: 'Toggle filter'}));
    expect(statusRegion).toHaveTextContent('No food matches the filters');
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', {name: 'Toggle filter'}));
    expect(statusRegion).toBeEmptyDOMElement();
});

test('An error empty state is announced at once', async () => {
    render(<EmptyAfterFilterTable emptyCaseType="error" />);

    await userEvent.click(screen.getByRole('button', {name: 'Toggle filter'}));

    expect(screen.getByRole('alert')).toHaveTextContent('We could not load the food');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

test('emptyCase shows the text of the active cause, noData by default, or one text for every cause', () => {
    const emptyCases = {noData: 'No food', noResults: 'No food matches the filters'};
    const {rerender} = render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Food']} content={[]} emptyCase={emptyCases} />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('cell')).toHaveTextContent('No food');

    rerender(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Food']} content={[]} emptyCase={emptyCases} emptyCaseType="noResults" />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('cell')).toHaveTextContent('No food matches the filters');

    rerender(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Food']}
                content={[]}
                emptyCase={<b>Nothing here</b>}
                emptyCaseType="noResults"
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('cell')).toHaveTextContent('Nothing here');
    expect(screen.getByRole('status')).toHaveTextContent('Nothing here');
});

test('A noData empty state, or no emptyCaseType, is not announced', () => {
    const {rerender} = render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Food']} content={[]} emptyCase="No food" emptyCaseType="noData" />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();

    rerender(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Food']} content={[]} emptyCase="No food" />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
});

const FoodFilterTable = () => {
    const [maxCalories, setMaxCalories] = React.useState<number | null>(null);
    const foods: Array<[string, number]> = [
        ['Pizza', 450],
        ['Sushi', 200],
        ['Salad', 150],
    ];
    const filteredFoods = foods.filter(([, calories]) => maxCalories === null || calories <= maxCalories);

    return (
        <ThemeContextProvider theme={makeTheme()}>
            <button onClick={() => setMaxCalories(300)}>Up to 300 kcal</button>
            <button onClick={() => setMaxCalories(100)}>Up to 100 kcal</button>
            <button onClick={() => setMaxCalories(null)}>All</button>
            <Table
                heading={['Food', 'Calories']}
                content={filteredFoods.map((food) => ({id: food[0], cells: food}))}
                emptyCase={{noData: 'No food', noResults: 'No food matches the filters'}}
                emptyCaseType={maxCalories === null ? 'noData' : 'noResults'}
                rowsAnnouncement={
                    maxCalories === null ? undefined : `${filteredFoods.length} foods match the filters`
                }
            />
        </ThemeContextProvider>
    );
};

test('rowsAnnouncement is announced politely when it changes, and the empty case replaces it without rows', async () => {
    render(<FoodFilterTable />);

    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', {name: 'Up to 300 kcal'}));
    expect(statusRegion).toHaveTextContent('2 foods match the filters');

    await userEvent.click(screen.getByRole('button', {name: 'Up to 100 kcal'}));
    expect(statusRegion).toHaveTextContent('No food matches the filters');
    expect(statusRegion).not.toHaveTextContent('0 foods');

    await userEvent.click(screen.getByRole('button', {name: 'All'}));
    expect(statusRegion).toBeEmptyDOMElement();
});

test('Rows without actions do not render the actions column', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table heading={['Type of food', 'Calories']} content={[{cells: ['Slice of pizza', '450']}]} />
        </ThemeContextProvider>
    );

    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
});

type SortableTableProps = {
    initialSort?: TableSort | null;
    caloriesHeading?: TableHeadingCell & {filter?: undefined};
    headerControlsDisabled?: boolean;
    onSortChange?: (sort: TableSort | null) => void;
    'aria-describedby'?: string;
};

const SortableTable = ({
    initialSort = null,
    caloriesHeading = {title: 'Calories', sortable: true},
    headerControlsDisabled,
    onSortChange,
    'aria-describedby': ariaDescribedBy,
}: SortableTableProps) => {
    const [sort, setSort] = React.useState<TableSort | null>(initialSort);

    return (
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', caloriesHeading, {title: 'Price', sortable: true}]}
                content={[{id: 'row', cells: ['Slice of pizza', '450', '5,00€']}]}
                aria-describedby={ariaDescribedBy}
                sort={sort}
                headerControlsDisabled={headerControlsDisabled}
                onSortChange={(nextSort) => {
                    setSort(nextSort);
                    onSortChange?.(nextSort);
                }}
            />
        </ThemeContextProvider>
    );
};

test('Sortable header goes ascending, descending and unsorted', async () => {
    const onSortChangeSpy = jest.fn();
    render(<SortableTable onSortChange={onSortChangeSpy} />);

    const caloriesHeader = screen.getByRole('columnheader', {name: 'Calories'});
    const sortButton = within(caloriesHeader).getByRole('button', {name: 'Calories'});
    expect(caloriesHeader).not.toHaveAttribute('aria-sort');

    await userEvent.click(sortButton);
    expect(onSortChangeSpy).toHaveBeenLastCalledWith({column: 1, direction: 'ascending'});
    expect(caloriesHeader).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(sortButton);
    expect(onSortChangeSpy).toHaveBeenLastCalledWith({column: 1, direction: 'descending'});
    expect(caloriesHeader).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(sortButton);
    expect(onSortChangeSpy).toHaveBeenLastCalledWith(null);
    expect(caloriesHeader).not.toHaveAttribute('aria-sort');
});

test('The table describes its current sort, for a user who comes back to it', async () => {
    render(<SortableTable />);

    const table = screen.getByRole('table');
    const caloriesButton = screen.getByRole('button', {name: 'Calories'});
    expect(table).not.toHaveAttribute('aria-describedby');

    await userEvent.click(caloriesButton);
    await userEvent.click(document.body);
    expect(table).toHaveAccessibleDescription('Ordenado por Calories, en orden ascendente');

    await userEvent.click(caloriesButton);
    await userEvent.click(caloriesButton);
    await userEvent.click(document.body);
    expect(table).not.toHaveAttribute('aria-describedby');
});

test('While the focus is inside the table, its description does not repeat the announcement', async () => {
    render(<SortableTable initialSort={{column: 1, direction: 'ascending'}} />);

    const table = screen.getByRole('table');
    const caloriesButton = screen.getByRole('button', {name: 'Calories'});

    await userEvent.click(caloriesButton);
    expect(table).toHaveAccessibleDescription('Ordenado por Calories, en orden ascendente');

    // A move to another control of the same table keeps the description of the moment the focus entered
    await userEvent.tab();
    expect(table).toHaveAccessibleDescription('Ordenado por Calories, en orden ascendente');

    await userEvent.click(document.body);
    expect(table).toHaveAccessibleDescription('Ordenado por Calories, en orden descendente');
});

test('The sort description of the table keeps the description of the product', () => {
    render(
        <>
            <p id="product-description">Prices with taxes</p>
            <SortableTable
                aria-describedby="product-description"
                initialSort={{column: 2, direction: 'descending'}}
            />
        </>
    );

    expect(screen.getByRole('table')).toHaveAccessibleDescription(
        'Prices with taxes Ordenado por Price, en orden descendente'
    );
});

test('Sorting another column starts at ascending and removes the previous sort', async () => {
    render(<SortableTable initialSort={{column: 1, direction: 'descending'}} />);

    await userEvent.click(screen.getByRole('button', {name: 'Price'}));

    expect(screen.getByRole('columnheader', {name: 'Price'})).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('columnheader', {name: 'Calories'})).not.toHaveAttribute('aria-sort');
});

test('The sort control describes the next action with the default or the custom words, also without tooltip', async () => {
    render(
        <SortableTable
            caloriesHeading={{
                title: 'Calories',
                sortable: true,
                sortTooltip: true,
                sortLabels: {ascending: 'de menor a mayor', descending: 'de mayor a menor'},
            }}
        />
    );

    const caloriesButton = screen.getByRole('button', {name: 'Calories'});
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar de menor a mayor');
    expect(screen.getByRole('button', {name: 'Price'})).toHaveAccessibleDescription(
        'Pulsa para ordenar ascendente'
    );

    await userEvent.click(caloriesButton);
    await userEvent.click(document.body);
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar de mayor a menor');

    await userEvent.click(caloriesButton);
    await userEvent.click(document.body);
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para quitar el orden');
});

test('Default words: the action says "Pulsa para ordenar ascendente" and the announcement "en orden ascendente"', async () => {
    render(<SortableTable caloriesHeading={{title: 'Calories', sortable: true, sortTooltip: true}} />);

    const caloriesButton = screen.getByRole('button', {name: 'Calories'});
    const liveRegion = screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite');
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar ascendente');

    await userEvent.click(caloriesButton);
    await userEvent.click(document.body);

    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar descendente');
    expect(liveRegion).toHaveTextContent('Ordenado por Calories, en orden ascendente');
});

test('After a press, the announcement says the new state first and then the next action', async () => {
    render(<SortableTable />);

    const caloriesButton = screen.getByRole('button', {name: 'Calories'});
    const liveRegion = screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite');

    await userEvent.click(caloriesButton);

    // The description keeps its text while the control has the focus, so VoiceOver does not read it first
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar ascendente');
    expect(liveRegion).toHaveTextContent(
        'Ordenado por Calories, en orden ascendente. Pulsa para ordenar descendente'
    );

    await userEvent.click(caloriesButton);
    await userEvent.click(caloriesButton);
    expect(liveRegion).toHaveTextContent('Tabla sin ordenar. Pulsa para ordenar ascendente');

    await userEvent.click(document.body);
    expect(caloriesButton).toHaveAccessibleDescription('Pulsa para ordenar ascendente');
});

test('Sort control with a slot is an icon button named by the column title', async () => {
    const onSortChangeSpy = jest.fn();
    render(
        <SortableTable
            onSortChange={onSortChangeSpy}
            caloriesHeading={{
                title: 'Calories',
                sortable: true,
                slot: <button type="button">Calories info</button>,
            }}
        />
    );

    const caloriesHeader = screen.getByRole('columnheader', {name: 'Calories'});
    await userEvent.click(within(caloriesHeader).getByRole('button', {name: 'Calories'}));

    expect(onSortChangeSpy).toHaveBeenCalledWith({column: 1, direction: 'ascending'});
    expect(within(caloriesHeader).getByRole('button', {name: 'Calories info'})).toBeInTheDocument();
});

test('Sort control with a node title is an icon button, and a press on the title does not sort', async () => {
    const onSortChangeSpy = jest.fn();
    render(
        <SortableTable
            onSortChange={onSortChangeSpy}
            caloriesHeading={{title: <b>kcal</b>, columnName: 'Calories', sortable: true}}
        />
    );

    await userEvent.click(screen.getByText('kcal'));
    expect(onSortChangeSpy).not.toHaveBeenCalled();

    const caloriesHeader = screen.getByRole('columnheader', {name: 'kcal'});
    await userEvent.click(within(caloriesHeader).getByRole('button', {name: 'kcal'}));
    expect(onSortChangeSpy).toHaveBeenCalledWith({column: 1, direction: 'ascending'});
});

test('headerControlsDisabled keeps the sort control focusable and ignores the keyboard', async () => {
    const onSortChangeSpy = jest.fn();
    render(
        <SortableTable
            initialSort={{column: 1, direction: 'ascending'}}
            headerControlsDisabled
            onSortChange={onSortChangeSpy}
        />
    );

    const sortButton = screen.getByRole('button', {name: 'Calories'});
    expect(sortButton).toHaveAttribute('aria-disabled', 'true');

    act(() => sortButton.focus());
    await userEvent.keyboard('{Enter}');

    expect(sortButton).toHaveFocus();
    expect(onSortChangeSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'ascending');
});

test('Sort changes are announced, but the initial sort is not', async () => {
    render(<SortableTable initialSort={{column: 2, direction: 'ascending'}} />);

    const liveRegion = screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite');
    expect(liveRegion).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole('button', {name: 'Calories'}));
    expect(liveRegion).toHaveTextContent('Ordenado por Calories, en orden ascendente');

    await userEvent.click(screen.getByRole('button', {name: 'Calories'}));
    await userEvent.click(screen.getByRole('button', {name: 'Calories'}));
    expect(liveRegion).toHaveTextContent('Tabla sin ordenar');
});

test('A sortable column with a node title is announced with its columnName', async () => {
    render(
        <SortableTable
            caloriesHeading={{
                title: <b>kcal</b>,
                columnName: 'Calories',
                sortable: true,
            }}
        />
    );

    await userEvent.click(screen.getByRole('button', {name: 'kcal'}));

    expect(
        screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite')
    ).toHaveTextContent('Ordenado por Calories, en orden ascendente');
});

test('A column sorted from outside gets aria-sort even without a sort control', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Calories']}
                content={[{id: 'row', cells: ['Slice of pizza', '450']}]}
                sort={{column: 1, direction: 'descending'}}
                onSortChange={() => {}}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'descending');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('A sortable column is at least 56px wide, also with a keyword column width', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={[
                    {title: 'Calories', sortable: true},
                    {title: 'Price', sortable: true},
                ]}
                columnWidth={['auto']}
                content={[{id: 'row', cells: ['450', '5,00€']}]}
                sort={null}
                onSortChange={() => {}}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveStyle({minWidth: '56px'});
    expect(screen.getByRole('columnheader', {name: 'Price'})).toHaveStyle({minWidth: '56px'});
});

test('A sort change on a column without a text title is not announced', () => {
    const renderTable = (sort: TableSort | null) => (
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', <span key="calories">Calories</span>]}
                content={[{id: 'row', cells: ['Slice of pizza', '450']}]}
                sort={sort}
                onSortChange={() => {}}
            />
        </ThemeContextProvider>
    );

    const {rerender} = render(renderTable(null));
    rerender(renderTable({column: 1, direction: 'ascending'}));

    expect(
        screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite')
    ).toBeEmptyDOMElement();
});

type FilterableTableProps = {
    renderFilter: (props: TableFilterRenderProps) => React.ReactNode;
    caloriesHeading?: TableHeadingCell;
    onSortChange?: (sort: TableSort | null) => void;
    headerControlsDisabled?: boolean;
};

const FilterableTable = ({
    renderFilter,
    caloriesHeading = {title: 'Calories', sortable: true, filter: {'aria-label': 'Filter calories'}},
    onSortChange = () => {},
    headerControlsDisabled,
}: FilterableTableProps) => (
    <ThemeContextProvider theme={makeTheme()}>
        <Table
            heading={[
                'Type of food',
                caloriesHeading,
                {title: 'Rarity', filter: {'aria-label': 'Filter rarity', active: true}},
                'Price',
            ]}
            content={[{id: 'pizza', cells: ['Slice of pizza', '450', 'Common', '5,00€']}]}
            sort={null}
            onSortChange={onSortChange}
            renderFilter={renderFilter}
            headerControlsDisabled={headerControlsDisabled}
        />
    </ThemeContextProvider>
);

test('renderFilter is called for every column with filter, and a null result renders no trigger', () => {
    const renderedColumns: Array<number | undefined> = [];
    render(
        <FilterableTable
            renderFilter={({column, renderTrigger}) => {
                renderedColumns.push(column);
                return column === 1 ? renderTrigger({onPress: () => {}}) : null;
            }}
        />
    );

    expect(new Set(renderedColumns)).toEqual(new Set([1, 2]));
    expect(screen.getByRole('button', {name: 'Filter calories'})).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: 'Filter rarity'})).not.toBeInTheDocument();
});

test('Without renderFilter, a column with filter renders no trigger', () => {
    // @ts-expect-error a filter needs renderFilter, but a JavaScript consumer can still send one
    const table = <Table heading={[{title: 'Calories', filter: {'aria-label': 'Filter calories'}}]} />;
    render(<ThemeContextProvider theme={makeTheme()}>{table}</ThemeContextProvider>);

    expect(screen.queryByRole('button', {name: 'Filter calories'})).not.toBeInTheDocument();
});

test('The filter trigger is not part of the column name', () => {
    render(<FilterableTable renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}})} />);

    const caloriesHeader = screen.getByRole('columnheader', {name: 'Calories'});
    const rarityHeader = screen.getByRole('columnheader', {name: 'Rarity'});

    expect(within(caloriesHeader).getByRole('button', {name: 'Filter calories'})).toBeInTheDocument();
    expect(within(rarityHeader).getByRole('button', {name: 'Filter rarity'})).toBeInTheDocument();
});

test('An active filter trigger is described as applied, an inactive one has no description', () => {
    render(<FilterableTable renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}})} />);

    expect(screen.getByRole('button', {name: 'Filter rarity'})).toHaveAccessibleDescription(
        'Filtro aplicado'
    );
    // A display rule of the trigger container must not show the hidden description
    expect(getComputedStyle(screen.getByText('Filtro aplicado')).display).toBe('none');
    expect(screen.getByRole('button', {name: 'Filter calories'})).not.toHaveAttribute('aria-describedby');
});

test('A press on the filter trigger focuses it, gives it to onPress, and does not sort', () => {
    const onSortChangeSpy = jest.fn();
    const focusedElements: Array<Element | null> = [];
    const onPressSpy = jest.fn((trigger: HTMLElement) => {
        focusedElements.push(trigger.matches(':focus') ? trigger : null);
    });

    render(
        <FilterableTable
            onSortChange={onSortChangeSpy}
            renderFilter={({column, renderTrigger}) =>
                column === 1 ? renderTrigger({onPress: onPressSpy}) : null
            }
        />
    );

    const trigger = screen.getByRole('button', {name: 'Filter calories'});
    // fireEvent and not userEvent: userEvent focuses the button itself, like Chrome, but Safari does not
    fireEvent.click(trigger);

    expect(onPressSpy).toHaveBeenCalledWith(trigger);
    expect(focusedElements).toEqual([trigger]);
    expect(onSortChangeSpy).not.toHaveBeenCalled();
});

test('A dialog trigger gets aria-haspopup and aria-expanded', () => {
    const renderTable = (isExpanded: boolean) => (
        <FilterableTable
            renderFilter={({column, renderTrigger}) =>
                column === 1
                    ? renderTrigger({
                          onPress: () => {},
                          'aria-haspopup': 'dialog',
                          'aria-expanded': isExpanded,
                      })
                    : null
            }
        />
    );

    const {rerender} = render(renderTable(false));
    const trigger = screen.getByRole('button', {name: 'Filter calories'});
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    rerender(renderTable(true));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
});

test('A trigger with no popup gets no aria-haspopup and no aria-expanded', () => {
    render(<FilterableTable renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}})} />);

    const trigger = screen.getByRole('button', {name: 'Filter calories'});
    expect(trigger).not.toHaveAttribute('aria-haspopup');
    expect(trigger).not.toHaveAttribute('aria-expanded');
});

test('headerControlsDisabled keeps the filter trigger focusable, and a press or a key opens nothing', async () => {
    const onPressSpy = jest.fn();
    render(
        <FilterableTable
            headerControlsDisabled
            renderFilter={({column, renderTrigger}) =>
                column === 1 ? (
                    <Menu
                        renderTarget={renderTrigger}
                        renderMenu={({ref, className}) => (
                            <div ref={ref} className={className}>
                                <MenuItem label="Up to 300 kcal" onPress={() => {}} />
                            </div>
                        )}
                    />
                ) : (
                    renderTrigger({onPress: onPressSpy})
                )
            }
        />
    );

    const menuTrigger = screen.getByRole('button', {name: 'Filter calories'});
    const rarityTrigger = screen.getByRole('button', {name: 'Filter rarity'});
    expect(menuTrigger).toHaveAttribute('aria-disabled', 'true');
    expect(rarityTrigger).toHaveAttribute('aria-disabled', 'true');

    act(() => rarityTrigger.focus());
    expect(rarityTrigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    fireEvent.click(rarityTrigger);
    expect(onPressSpy).not.toHaveBeenCalled();

    act(() => menuTrigger.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('A Menu takes renderTrigger as its target: it opens, closes with Escape and returns the focus', async () => {
    render(
        <FilterableTable
            renderFilter={({column, renderTrigger}) =>
                column === 1 ? (
                    <Menu
                        renderTarget={renderTrigger}
                        renderMenu={({ref, className}) => (
                            <div ref={ref} className={className}>
                                <MenuItem label="Up to 300 kcal" onPress={() => {}} />
                            </div>
                        )}
                    />
                ) : null
            }
        />
    );

    const trigger = screen.getByRole('button', {name: 'Filter calories'});
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', {name: 'Up to 300 kcal'})).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    // byText, not byRole: a byRole query on this DOM takes about 160 ms locally, and waitFor ran out of time in CI
    await waitFor(() => {
        expect(screen.queryByText('Up to 300 kcal')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
});

test('A column with the sort and the filter controls is at least 104px wide, with only a filter 56px', () => {
    render(<FilterableTable renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}})} />);

    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveStyle({minWidth: '104px'});
    expect(screen.getByRole('columnheader', {name: 'Rarity'})).toHaveStyle({minWidth: '56px'});
});

type CollapsedTableProps = {
    initialSort?: TableSort | null;
    headerControlsDisabled?: boolean;
    withSort?: boolean;
    renderFilter?: (props: TableFilterRenderProps) => React.ReactNode;
    filterLabel?: string;
};

const CollapsedTable = ({
    initialSort = null,
    headerControlsDisabled,
    withSort = true,
    renderFilter = () => null,
    filterLabel,
}: CollapsedTableProps) => {
    const [sort, setSort] = React.useState<TableSort | null>(initialSort);
    const heading = [
        'Type of food',
        {
            title: 'Calories',
            sortable: true as const,
            sortLabels: {ascending: 'de menor a mayor', descending: 'de mayor a menor'},
            filter: {'aria-label': 'Filter calories'},
        },
        {title: 'Price', sortable: true as const, filter: {'aria-label': 'Filter price', active: true}},
    ];

    return (
        <ThemeContextProvider theme={makeTheme()}>
            {withSort ? (
                <Table
                    responsive="collapse-rows"
                    heading={heading}
                    content={[{id: 'pizza', cells: ['Slice of pizza', '450', '5,00€']}]}
                    sort={sort}
                    headerControlsDisabled={headerControlsDisabled}
                    onSortChange={setSort}
                    renderFilter={renderFilter}
                    filterLabel={filterLabel}
                />
            ) : (
                <Table
                    responsive="collapse-rows"
                    heading={['Type of food', {title: 'Calories', filter: {'aria-label': 'Filter calories'}}]}
                    content={[{id: 'pizza', cells: ['Slice of pizza', '450']}]}
                    renderFilter={renderFilter}
                    filterLabel={filterLabel}
                />
            )}
        </ThemeContextProvider>
    );
};

// jsdom applies no media query, so the Controls area keeps its desktop style (display: none): hidden: true
const getControls = () => within(screen.getByTestId('TableCollapsedRowsControls'));

test('The Controls Select sorts: a column gives ascending, "Sin ordenar" removes the sort', async () => {
    render(<CollapsedTable />);

    const select = getControls().getByRole('combobox', {name: 'Ordenar por', hidden: true});
    const columnHeader = screen.getByRole('columnheader', {name: 'Calories'});
    expect(select).toHaveValue('');

    await userEvent.selectOptions(select, 'Calories');
    expect(select).toHaveValue('1');
    expect(columnHeader).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.selectOptions(select, 'Sin ordenar');
    expect(select).toHaveValue('');
    expect(columnHeader).not.toHaveAttribute('aria-sort');
});

test('The Controls Select lists "Sin ordenar" and the sortable columns', () => {
    render(<CollapsedTable />);

    const options = getControls().getAllByRole('option', {hidden: true});
    expect(options.map((option) => option.textContent)).toEqual(['Sin ordenar', 'Calories', 'Price']);
});

test('The Controls direction button toggles the direction, never removes the sort, and uses the sortLabels', async () => {
    render(<CollapsedTable />);

    // Unsorted: no column, so the button uses the default words
    const directionButton = getControls().getByRole('button', {name: 'Ordenar ascendente', hidden: true});
    expect(directionButton).toHaveAttribute('aria-disabled', 'true');

    await userEvent.selectOptions(getControls().getByRole('combobox', {hidden: true}), 'Calories');
    expect(directionButton).not.toHaveAttribute('aria-disabled');
    expect(directionButton).toHaveAccessibleName('Ordenar de mayor a menor');

    fireEvent.click(directionButton);
    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'descending');
    expect(directionButton).toHaveAccessibleName('Ordenar de menor a mayor');

    fireEvent.click(directionButton);
    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'ascending');
});

test('While headerControlsDisabled, the Controls Select keeps the current sort and the direction button does nothing', async () => {
    render(<CollapsedTable initialSort={{column: 1, direction: 'ascending'}} headerControlsDisabled />);

    const select = getControls().getByRole('combobox', {hidden: true});
    await userEvent.selectOptions(select, 'Price');
    expect(select).toHaveValue('1');

    const directionButton = getControls().getByRole('button', {
        name: 'Ordenar de mayor a menor',
        hidden: true,
    });
    expect(directionButton).toHaveAttribute('aria-disabled', 'true');
    // The focus leaves the Select, which updates its state
    act(() => directionButton.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'ascending');
});

test('While headerControlsDisabled, the Controls filter trigger stays focusable and a key opens nothing', async () => {
    const onPressSpy = jest.fn();
    render(
        <CollapsedTable
            headerControlsDisabled
            renderFilter={({column, renderTrigger}) =>
                column === undefined ? renderTrigger({onPress: onPressSpy}) : null
            }
        />
    );

    const trigger = getControls().getByRole('button', {name: 'Filtrar', hidden: true});
    expect(trigger).toHaveAttribute('aria-disabled', 'true');

    act(() => trigger.focus());
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onPressSpy).not.toHaveBeenCalled();
});

test('The Controls filter trigger: renderFilter with column undefined, named by filterLabel, filled when any filter is active', () => {
    const renderedColumns: Array<number | undefined> = [];
    render(
        <CollapsedTable
            filterLabel="Filters, 1 applied"
            renderFilter={({column, renderTrigger}) => {
                renderedColumns.push(column);
                return renderTrigger({onPress: () => {}});
            }}
        />
    );

    expect(renderedColumns).toContain(undefined);

    const trigger = getControls().getByRole('button', {name: 'Filters, 1 applied', hidden: true});
    expect(trigger).toHaveAccessibleDescription('Filtro aplicado');
    // A display rule of the Controls area must not show the hidden description
    expect(getComputedStyle(getControls().getByText('Filtro aplicado')).display).toBe('none');
});

test('The Controls filter trigger is named "Filtrar" by default', () => {
    render(
        <CollapsedTable
            withSort={false}
            renderFilter={({renderTrigger}) => renderTrigger({onPress: () => {}})}
        />
    );

    expect(getControls().getByRole('button', {name: 'Filtrar', hidden: true})).toBeInTheDocument();
    expect(getControls().queryByRole('combobox', {hidden: true})).not.toBeInTheDocument();
});

test('Without sortable columns and without a filter trigger, there is no Controls area', () => {
    render(<CollapsedTable withSort={false} />);

    expect(screen.queryByTestId('TableCollapsedRowsControls')).not.toBeInTheDocument();
});

test('renderFilter is not called with column undefined outside collapse-rows', () => {
    const renderedColumns: Array<number | undefined> = [];
    render(
        <FilterableTable
            renderFilter={({column, renderTrigger}) => {
                renderedColumns.push(column);
                return renderTrigger({onPress: () => {}});
            }}
        />
    );

    expect(renderedColumns).not.toContain(undefined);
    expect(screen.queryByTestId('TableCollapsedRowsControls')).not.toBeInTheDocument();
});
