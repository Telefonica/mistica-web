import * as React from 'react';
import {render, screen, within} from '@testing-library/react';
import {ThemeContextProvider, Table} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';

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
