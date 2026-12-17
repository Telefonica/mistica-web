import * as React from 'react';
import {act, render, screen, within} from '@testing-library/react';
import {ThemeContextProvider, Table} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';

import type {TableHeadingCell, TableSort} from '..';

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
    caloriesHeading?: TableHeadingCell;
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
