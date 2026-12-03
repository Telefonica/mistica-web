import * as React from 'react';
import {render, screen, waitFor, within} from '@testing-library/react';
import {ThemeContextProvider, Table} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';

import type {TableFilterValues} from '..';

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

test('Heading items accept a title with a slot', async () => {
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

    const caloriesHeader = screen.getByRole('columnheader', {name: /Calories/});
    expect(within(caloriesHeader).getByText('Calories')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', {name: 'Type of food'})).toBeInTheDocument();

    await userEvent.click(within(caloriesHeader).getByRole('button', {name: 'Calories info'}));

    expect(slotClickSpy).toHaveBeenCalledTimes(1);
});

test('Heading slot is rendered next to the column title in collapsed-rows mode', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                responsive="collapse-rows"
                heading={['Type of food', {title: 'Calories', slot: <span>kcal</span>}]}
                content={[['Slice of pizza', '450']]}
            />
        </ThemeContextProvider>
    );

    const cell = screen.getByRole('cell', {name: /450/});
    expect(within(cell).getByText('Calories')).toBeInTheDocument();
    expect(within(cell).getByText('kcal')).toBeInTheDocument();
});

const foodRows = [
    ['Slice of pizza', 'Common'],
    ['Sushi', 'Rare'],
    ['Steak', 'Rare'],
];

const getRowNames = () =>
    screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent);

type SearchPanelProps = {
    value: string;
    onChange: (value: string) => void;
    close: () => void;
};

const SearchPanel = ({value, onChange, close}: SearchPanelProps) => (
    <div>
        <input aria-label="Search rarity" value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={close}>
            Apply
        </button>
    </div>
);

test('Internal filtering: filters the rows with the column match function', async () => {
    const onChangeSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Rarity']}
                content={foodRows}
                filtering={{
                    mode: 'internal',
                    onChange: onChangeSpy,
                    columns: {
                        1: {
                            renderPanel: ({value = '', onChange, close}) => (
                                <SearchPanel value={value} onChange={onChange} close={close} />
                            ),
                            match: ({value, cell}) => String(cell).includes(value),
                        },
                    },
                }}
            />
        </ThemeContextProvider>
    );

    expect(getRowNames()).toEqual(['Slice of pizza', 'Sushi', 'Steak']);

    const trigger = screen.getByRole('button', {name: 'Filtrar Rarity'});
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);

    const panel = await screen.findByRole('dialog', {name: 'Filtrar Rarity'});
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await userEvent.type(within(panel).getByRole('textbox', {name: 'Search rarity'}), 'Rare');

    expect(onChangeSpy).toHaveBeenLastCalledWith({1: 'Rare'});
    expect(getRowNames()).toEqual(['Sushi', 'Steak']);
    expect(trigger).toHaveAccessibleDescription('Filtro activo');
});

test('Internal filtering: shows the empty case when no row matches', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Rarity']}
                content={foodRows}
                emptyCase="No food items found"
                filtering={{
                    mode: 'internal',
                    defaultValue: {1: 'Legendary'},
                    columns: {
                        1: {
                            renderPanel: ({value = '', onChange, close}) => (
                                <SearchPanel value={value} onChange={onChange} close={close} />
                            ),
                            match: ({value, cell}) => cell === value,
                        },
                    },
                }}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByText('No food items found')).toBeInTheDocument();
});

const ExternallyFilteredTable = ({
    onChange,
    withPanel = true,
}: {
    onChange?: (value: TableFilterValues) => void;
    withPanel?: boolean;
}) => {
    const [filters, setFilters] = React.useState<TableFilterValues>({});
    return (
        <>
            <label>
                Rarity search outside the table
                <input
                    value={(filters[1] as string | undefined) ?? ''}
                    onChange={(e) => setFilters({...filters, 1: e.target.value})}
                />
            </label>
            <Table
                heading={['Type of food', 'Rarity']}
                content={foodRows}
                filtering={{
                    mode: 'external',
                    value: filters,
                    onChange: (value) => {
                        setFilters(value);
                        onChange?.(value);
                    },
                    columns: {
                        1: {
                            'aria-label': 'Filter by rarity',
                            match: ({value, cell}) => String(cell).includes(value),
                            renderPanel: withPanel
                                ? ({value = '', onChange, close}) => (
                                      <SearchPanel value={value} onChange={onChange} close={close} />
                                  )
                                : undefined,
                        },
                    },
                }}
            />
        </>
    );
};

test('External filtering: the value can be changed from a component outside the table', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <ExternallyFilteredTable withPanel={false} />
        </ThemeContextProvider>
    );

    expect(screen.queryByRole('button', {name: 'Filter by rarity'})).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole('textbox', {name: 'Rarity search outside the table'}), 'Rare');

    expect(getRowNames()).toEqual(['Sushi', 'Steak']);
});

test('External filtering: the header panel and the outside component share the same value', async () => {
    const onChangeSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <ExternallyFilteredTable onChange={onChangeSpy} />
        </ThemeContextProvider>
    );

    const outsideInput = screen.getByRole('textbox', {name: 'Rarity search outside the table'});
    await userEvent.type(outsideInput, 'Com');

    const trigger = screen.getByRole('button', {name: 'Filter by rarity'});
    expect(trigger).toHaveAccessibleDescription('Filtro activo');
    expect(getRowNames()).toEqual(['Slice of pizza']);

    await userEvent.click(trigger);
    const panelInput = await screen.findByRole('textbox', {name: 'Search rarity'});
    expect(panelInput).toHaveValue('Com');

    await userEvent.clear(panelInput);
    await userEvent.type(panelInput, 'Ra');

    expect(onChangeSpy).toHaveBeenLastCalledWith({1: 'Ra'});
    expect(outsideInput).toHaveValue('Ra');
    expect(getRowNames()).toEqual(['Sushi', 'Steak']);
});

test('External filtering: columns without match do not filter the rows', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Rarity']}
                content={foodRows}
                filtering={{
                    mode: 'external',
                    value: {1: 'Rare'},
                    columns: {
                        1: {
                            renderPanel: ({value = '', onChange, close}) => (
                                <SearchPanel value={value} onChange={onChange} close={close} />
                            ),
                        },
                    },
                }}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('button', {name: 'Filtrar Rarity'})).toHaveAccessibleDescription('Filtro activo');
    expect(getRowNames()).toEqual(['Slice of pizza', 'Sushi', 'Steak']);
});

test('Filter panel keeps keyboard input for its content and closes with Escape or close()', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Table
                heading={['Type of food', 'Rarity']}
                content={foodRows}
                filtering={{
                    mode: 'internal',
                    columns: {
                        1: {
                            renderPanel: ({value = '', onChange, close}) => (
                                <SearchPanel value={value} onChange={onChange} close={close} />
                            ),
                            match: ({value, cell}) => String(cell).includes(value),
                        },
                    },
                }}
            />
        </ThemeContextProvider>
    );

    const trigger = screen.getByRole('button', {name: 'Filtrar Rarity'});

    await userEvent.click(trigger);
    const input = await screen.findByRole('textbox', {name: 'Search rarity'});
    await userEvent.type(input, 'Ra re');
    expect(input).toHaveValue('Ra re');

    await userEvent.tab();
    expect(screen.getByRole('button', {name: 'Apply'})).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('button', {name: 'Apply'}));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
