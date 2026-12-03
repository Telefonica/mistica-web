import * as React from 'react';
import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ThemeContextProvider} from '..';
import {TableMobileFilter} from '../table-mobile-filter';
import {makeTheme} from './test-utils';

const renderMobileFilter = (columns: React.ComponentProps<typeof TableMobileFilter>['columns']) =>
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <TableMobileFilter columns={columns} />
        </ThemeContextProvider>
    );

const rarityColumn = {
    column: 2,
    title: 'Rarity',
    isActive: false,
    renderPanel: () => <p>Rarity panel</p>,
};

const nameColumn = {
    column: 0,
    title: 'Type of food',
    isActive: true,
    renderPanel: () => <p>Name panel</p>,
};

test('renders nothing without filterable columns', () => {
    renderMobileFilter([]);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('with a single filterable column, its panel is opened directly', async () => {
    renderMobileFilter([rarityColumn]);

    await userEvent.click(screen.getByRole('button', {name: 'Filtrar Rarity'}));

    const panel = await screen.findByRole('dialog', {name: 'Filtrar Rarity'});
    expect(within(panel).getByText('Rarity panel')).toBeInTheDocument();
});

test('with several filterable columns, the panel lists them and opens the selected one', async () => {
    renderMobileFilter([nameColumn, rarityColumn]);

    const trigger = screen.getByRole('button', {name: 'Filtrar'});
    // the trigger is active when any column filter is active
    expect(trigger).toHaveAccessibleDescription('Filtro activo');

    await userEvent.click(trigger);
    const panel = await screen.findByRole('dialog', {name: 'Filtrar'});

    await userEvent.click(within(panel).getByRole('button', {name: /Rarity/}));
    expect(within(panel).getByText('Rarity panel')).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole('button', {name: 'Atrás'}));
    expect(within(panel).queryByText('Rarity panel')).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', {name: /Type of food/})).toBeInTheDocument();
});

test('the selected column is reset when the panel is reopened', async () => {
    renderMobileFilter([nameColumn, rarityColumn]);

    const trigger = screen.getByRole('button', {name: 'Filtrar'});
    await userEvent.click(trigger);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', {name: /Rarity/}));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(trigger);
    const panel = await screen.findByRole('dialog');
    expect(within(panel).queryByText('Rarity panel')).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', {name: /Rarity/})).toBeInTheDocument();
});
