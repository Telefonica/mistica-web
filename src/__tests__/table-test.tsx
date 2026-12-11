import * as React from 'react';
import {render, screen, within} from '@testing-library/react';
import {ThemeContextProvider, Table, Tag} from '..';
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
    sortDisabled?: boolean;
    onSortChange?: (sort: TableSort | null) => void;
};

const SortableTable = ({
    initialSort = null,
    caloriesHeading = {title: 'Calories', sortable: true},
    sortDisabled,
    onSortChange,
}: SortableTableProps) => {
    const [sort, setSort] = React.useState<TableSort | null>(initialSort);

    return (
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', caloriesHeading, {title: 'Price', sortable: true}]}
                content={[['Slice of pizza', '450', '5,00€']]}
                sort={sort}
                sortDisabled={sortDisabled}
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

test('Sorting another column starts at ascending and removes the previous sort', async () => {
    render(<SortableTable initialSort={{column: 1, direction: 'descending'}} />);

    await userEvent.click(screen.getByRole('button', {name: 'Price'}));

    expect(screen.getByRole('columnheader', {name: 'Price'})).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('columnheader', {name: 'Calories'})).not.toHaveAttribute('aria-sort');
});

test('Sort tooltip describes the next action with the default or the custom words', async () => {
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
    expect(caloriesButton).toHaveAccessibleDescription('Ordenar de menor a mayor');
    expect(screen.getByRole('button', {name: 'Price'})).not.toHaveAccessibleDescription();

    await userEvent.click(caloriesButton);
    expect(caloriesButton).toHaveAccessibleDescription('Ordenar de mayor a menor');

    await userEvent.click(caloriesButton);
    expect(caloriesButton).toHaveAccessibleDescription('Quitar orden');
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

test('Disabled sort keeps the control focusable and ignores the keyboard', async () => {
    const onSortChangeSpy = jest.fn();
    render(
        <SortableTable
            initialSort={{column: 1, direction: 'ascending'}}
            sortDisabled
            onSortChange={onSortChangeSpy}
        />
    );

    const sortButton = screen.getByRole('button', {name: 'Calories'});
    expect(sortButton).toHaveAttribute('aria-disabled', 'true');

    sortButton.focus();
    await userEvent.keyboard('{Enter}');

    expect(sortButton).toHaveFocus();
    expect(onSortChangeSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('columnheader', {name: 'Calories'})).toHaveAttribute('aria-sort', 'ascending');
});

test('Default words: the action says "Ordenar ascendente" and the announcement "en orden ascendente"', async () => {
    render(<SortableTable caloriesHeading={{title: 'Calories', sortable: true, sortTooltip: true}} />);

    const caloriesButton = screen.getByRole('button', {name: 'Calories'});
    const liveRegion = screen.getByText((_, element) => element?.getAttribute('aria-live') === 'polite');
    expect(caloriesButton).toHaveAccessibleDescription('Ordenar ascendente');

    await userEvent.click(caloriesButton);

    expect(caloriesButton).toHaveAccessibleDescription('Ordenar descendente');
    expect(liveRegion).toHaveTextContent('Ordenado por Calories, en orden ascendente');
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
                content={[['Slice of pizza', '450']]}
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
                content={[['450', '5,00€']]}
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
                content={[['Slice of pizza', '450']]}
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

const getColumnTexts = (column: number) =>
    screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[column].textContent);

test('compareRows="cells" orders text with numeric order, numbers before text, and empty cells last', () => {
    const renderTable = (sort: TableSort | null) => (
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Name', {title: 'Value', sortable: true}]}
                content={[
                    ['a', '120'],
                    ['b', <Tag key="tag">Empty for the sort</Tag>],
                    ['c', 7],
                    ['d', '30'],
                    ['e', ''],
                    ['f', '30'],
                ]}
                sort={sort}
                onSortChange={() => {}}
                compareRows="cells"
            />
        </ThemeContextProvider>
    );

    const {rerender} = render(renderTable(null));
    expect(getColumnTexts(0)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);

    rerender(renderTable({column: 1, direction: 'ascending'}));
    // "d" and "f" are equal, so they keep the order of content
    expect(getColumnTexts(0)).toEqual(['c', 'd', 'f', 'a', 'b', 'e']);

    rerender(renderTable({column: 1, direction: 'descending'}));
    // The number 7 stays before the text cells, like the empty cells stay last
    expect(getColumnTexts(0)).toEqual(['c', 'a', 'd', 'f', 'b', 'e']);
});

test('A compareRows function reads rowData and the Table never reverses its result', () => {
    const rows = [
        {id: 'pizza', name: 'Pizza', priority: 2},
        {id: 'salad', name: 'Salad', priority: 1},
        {id: 'cake', name: 'Cake', priority: 3},
    ];
    const compareRowsSpy = jest.fn(
        (first: (typeof rows)[number], second: (typeof rows)[number]) => first.priority - second.priority
    );

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={[{title: 'Name', sortable: true}]}
                content={rows.map((row) => ({id: row.id, cells: [row.name], rowData: row}))}
                sort={{column: 0, direction: 'descending'}}
                onSortChange={() => {}}
                compareRows={compareRowsSpy}
            />
        </ThemeContextProvider>
    );

    expect(getColumnTexts(0)).toEqual(['Salad', 'Pizza', 'Cake']);
    expect(compareRowsSpy).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
        column: 0,
        direction: 'descending',
    });
});

test('A press on a sortable header reorders the rows with compareRows', async () => {
    const SortedTable = () => {
        const [sort, setSort] = React.useState<TableSort | null>(null);
        return (
            <ThemeContextProvider theme={makeTheme()}>
                <Table
                    heading={['Name', {title: 'Calories', sortable: true}]}
                    content={[
                        {id: 'pizza', cells: ['Pizza', 450]},
                        {id: 'salad', cells: ['Salad', 150]},
                        {id: 'cake', cells: ['Cake', 500]},
                    ]}
                    sort={sort}
                    onSortChange={setSort}
                    compareRows="cells"
                />
            </ThemeContextProvider>
        );
    };
    render(<SortedTable />);

    const sortButton = screen.getByRole('button', {name: 'Calories'});

    await userEvent.click(sortButton);
    expect(getColumnTexts(0)).toEqual(['Salad', 'Pizza', 'Cake']);

    await userEvent.click(sortButton);
    expect(getColumnTexts(0)).toEqual(['Cake', 'Pizza', 'Salad']);

    await userEvent.click(sortButton);
    expect(getColumnTexts(0)).toEqual(['Pizza', 'Salad', 'Cake']);
});

test('compareRows="cells" keeps the order of content when no cell of the sorted column is a text or a number', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Name', {title: 'Status', sortable: true}]}
                content={[
                    ['Salad', <Tag key="tag">Inactive</Tag>],
                    ['Pizza', <Tag key="tag">Active</Tag>],
                ]}
                sort={{column: 1, direction: 'ascending'}}
                onSortChange={() => {}}
                compareRows="cells"
            />
        </ThemeContextProvider>
    );

    // Every Tag is an empty cell for the default sort: a sort on the Tag texts would put Pizza first
    expect(getColumnTexts(0)).toEqual(['Salad', 'Pizza']);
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

test('compareRows="cells" treats whitespace, null, undefined and booleans as empty cells', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Name', {title: 'Value', sortable: true}]}
                content={[
                    ['spaces', '   '],
                    ['null', null],
                    ['undefined', undefined],
                    ['boolean', true],
                    ['two', ' 2 '],
                    ['one', 1],
                ]}
                sort={{column: 1, direction: 'descending'}}
                onSortChange={() => {}}
                compareRows="cells"
            />
        </ThemeContextProvider>
    );

    // The number 1 goes before the text " 2 " also when descending
    expect(getColumnTexts(0)).toEqual(['one', 'two', 'spaces', 'null', 'undefined', 'boolean']);
});

test('compareRows="cells" compares text with the locale of the theme', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={[{title: 'Name', sortable: true}]}
                content={[['Zeta'], ['Ábaco'], ['Bote']]}
                sort={{column: 0, direction: 'ascending'}}
                onSortChange={() => {}}
                compareRows="cells"
            />
        </ThemeContextProvider>
    );

    // A comparison of code points would put "Ábaco" after "Zeta"
    expect(getColumnTexts(0)).toEqual(['Ábaco', 'Bote', 'Zeta']);
});

test('Rows keep the order of content while unsorted, or when the Table has no compareRows', () => {
    const compareRowsSpy = jest.fn(() => 1);
    const content = [
        {id: 'b', cells: ['B'], rowData: 'B'},
        {id: 'a', cells: ['A'], rowData: 'A'},
    ];

    const {unmount} = render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Name']}
                content={content}
                sort={null}
                onSortChange={() => {}}
                compareRows={compareRowsSpy}
            />
        </ThemeContextProvider>
    );
    expect(getColumnTexts(0)).toEqual(['B', 'A']);
    expect(compareRowsSpy).not.toHaveBeenCalled();
    unmount();

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Name']}
                content={content}
                sort={{column: 0, direction: 'ascending'}}
                onSortChange={() => {}}
            />
        </ThemeContextProvider>
    );
    expect(getColumnTexts(0)).toEqual(['B', 'A']);
});
