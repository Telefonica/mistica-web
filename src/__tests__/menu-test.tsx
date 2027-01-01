import * as React from 'react';
import userEvent from '@testing-library/user-event';
import {act, render, screen, waitFor} from '@testing-library/react';
import {
    ButtonPrimary,
    Menu,
    MenuItem,
    MenuSection,
    RadioButton,
    RadioGroup,
    Text3,
    ThemeContextProvider,
    Touchable,
} from '..';
import {makeTheme} from './test-utils';
import {redirect as redirectSpy} from '../utils/browser';
import {MemoryRouter, useLocation, Link as ReactRouterLink} from 'react-router-dom';

import type {ThemeConfig} from '../theme';

const Link: ThemeConfig['Link'] = ({innerRef, ...props}) => <ReactRouterLink {...props} ref={innerRef} />;

jest.mock('../utils/browser', () => ({
    ...jest.requireActual('../utils/browser'),
    redirect: jest.fn(),
}));

beforeEach(() => {
    (redirectSpy as any).mockReset();
});

const options = ['Option 1', 'Option 2', 'Option 3'];

test('Menu closes after pressing an option', async () => {
    const onPressSpy = jest.fn();
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Menu
                renderTarget={({ref, onPress, isMenuOpen}) => (
                    <Touchable ref={ref} onPress={onPress}>
                        <Text3 regular>{isMenuOpen ? 'menu is open' : 'menu is close'}</Text3>
                    </Touchable>
                )}
                renderMenu={({ref, className}) => (
                    <div ref={ref} className={className}>
                        <MenuSection>
                            {options.map((option) => (
                                <MenuItem key={option} label={option} onPress={onPressSpy} />
                            ))}
                        </MenuSection>
                    </div>
                )}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByText('menu is close')).toBeInTheDocument();

    await userEvent.click(screen.getByText('menu is close'));

    expect(screen.getByText('menu is open')).toBeInTheDocument();
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Option 1'));

    expect(onPressSpy).toHaveBeenCalledTimes(1);

    /** We have to wait until the CSS transition finishes when closing the menu */
    await waitFor(() => {
        expect(screen.getByText('menu is close')).toBeInTheDocument();
        expect(screen.queryByText('Option 1')).not.toBeInTheDocument();
        expect(screen.queryByText('Option 2')).not.toBeInTheDocument();
        expect(screen.queryByText('Option 3')).not.toBeInTheDocument();
    });
});

test('Menu closes after clicking an href option', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Menu
                renderTarget={({ref, onPress, isMenuOpen}) => (
                    <Touchable ref={ref} onPress={onPress}>
                        <Text3 regular>{isMenuOpen ? 'menu is open' : 'menu is close'}</Text3>
                    </Touchable>
                )}
                renderMenu={({ref, className}) => (
                    <div ref={ref} className={className}>
                        <MenuSection>
                            <MenuItem label="External link" href="https://example.com" />
                        </MenuSection>
                    </div>
                )}
            />
        </ThemeContextProvider>
    );

    await userEvent.click(screen.getByText('menu is close'));

    expect(screen.getByText('menu is open')).toBeInTheDocument();

    const menuItem = screen.getByRole('menuitem', {name: 'External link'});
    expect(menuItem.tagName).toBe('A');
    expect(menuItem).toHaveAttribute('href', 'https://example.com');

    await userEvent.click(menuItem);

    await waitFor(() => {
        expect(redirectSpy).toHaveBeenCalledWith('https://example.com', false, false);
    });

    /** We have to wait until the CSS transition finishes when closing the menu */
    await waitFor(() => {
        expect(screen.getByText('menu is close')).toBeInTheDocument();
    });
});

test('Menu closes after clicking a "to" option', async () => {
    const to = '/interna';

    const CurrentPath = () => <div>Current path: {useLocation().pathname}</div>;

    render(
        <ThemeContextProvider theme={makeTheme({Link})}>
            <MemoryRouter>
                <Menu
                    renderTarget={({ref, onPress, isMenuOpen}) => (
                        <Touchable ref={ref} onPress={onPress}>
                            <Text3 regular>{isMenuOpen ? 'menu is open' : 'menu is close'}</Text3>
                        </Touchable>
                    )}
                    renderMenu={({ref, className}) => (
                        <div ref={ref} className={className}>
                            <MenuSection>
                                <MenuItem label="Internal link" to={to} />
                            </MenuSection>
                        </div>
                    )}
                />
                <CurrentPath />
            </MemoryRouter>
        </ThemeContextProvider>
    );

    await userEvent.click(screen.getByText('menu is close'));

    expect(screen.getByText('menu is open')).toBeInTheDocument();

    const menuItem = screen.getByRole('menuitem', {name: 'Internal link'});
    expect(menuItem.tagName).toBe('A');
    expect(menuItem).toHaveAttribute('href', to);

    expect(screen.getByText('Current path: /')).toBeInTheDocument();

    await userEvent.click(menuItem);

    expect(screen.getByText(`Current path: ${to}`)).toBeInTheDocument();

    /** We have to wait until the CSS transition finishes when closing the menu */
    await waitFor(() => {
        expect(screen.getByText('menu is close')).toBeInTheDocument();
    });
});

const renderMenuWith = (content: React.ReactNode) =>
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Menu
                renderTarget={({ref, onPress}) => (
                    <Touchable ref={ref} onPress={onPress}>
                        Open
                    </Touchable>
                )}
                renderMenu={({ref, className}) => (
                    <div ref={ref} className={className}>
                        {content}
                    </div>
                )}
            />
            <button>Outside</button>
        </ThemeContextProvider>
    );

const customContent = (
    <>
        <RadioGroup name="order" aria-label="Order" defaultValue="newest">
            <RadioButton value="newest">Newest</RadioButton>
            <RadioButton value="oldest">Oldest</RadioButton>
        </RadioGroup>
        <ButtonPrimary onPress={() => {}}>Apply</ButtonPrimary>
    </>
);

const pressOnTarget = (key: string) => {
    screen.getByRole('button', {name: 'Open'}).focus();
    return userEvent.keyboard(key);
};

const openWith = {
    // Screen readers can click without any pointer or key event
    'screen reader': async () => act(() => screen.getByRole('button', {name: 'Open'}).click()),
    pointer: () => userEvent.click(screen.getByRole('button', {name: 'Open'})),
    Enter: () => pressOnTarget('{Enter}'),
    Space: () => pressOnTarget(' '),
    ArrowDown: () => pressOnTarget('{ArrowDown}'),
};

test.each(['screen reader', 'Enter', 'Space', 'ArrowDown'] as const)(
    'Menu opened with %s focuses the first enabled item and returns the focus when closed',
    async (action) => {
        renderMenuWith(
            <>
                <MenuItem label="Disabled" disabled onPress={() => {}} />
                <MenuItem label="First" onPress={() => {}} />
                <MenuItem label="Second" onPress={() => {}} />
            </>
        );

        await openWith[action]();
        await waitFor(() => expect(screen.getByRole('menuitem', {name: 'First'})).toHaveFocus());

        const second = screen.getByRole('menuitem', {name: 'Second'});
        await userEvent.keyboard('{ArrowDown}');
        expect(second).toHaveFocus();
        await userEvent.keyboard('{ArrowDown}');
        expect(second).not.toHaveFocus();
        await userEvent.keyboard('{ArrowUp}');
        expect(second).toHaveFocus();
        await userEvent.tab();
        expect(second).toHaveFocus();

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
        expect(screen.getByRole('button', {name: 'Open'})).toHaveFocus();
    }
);

test.each(['{Enter}', ' '])('Menu items are pressed once with the key "%s"', async (key) => {
    const onPress = jest.fn();
    const onCheck = jest.fn();
    const onNavigate = jest.fn();
    renderMenuWith(
        <>
            <MenuItem label="Check" controlType="checkbox" checked={false} onPress={onCheck} />
            <MenuItem label="Link" href="https://example.com" onNavigate={onNavigate} />
            <MenuItem label="Press" onPress={onPress} />
        </>
    );

    await openWith.Enter();
    await waitFor(() => expect(screen.getByRole('menuitemcheckbox', {name: 'Check'})).toHaveFocus());
    await userEvent.keyboard(key);
    expect(onCheck).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(key);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await openWith.Enter();
    await waitFor(() => expect(screen.getByRole('menuitemcheckbox', {name: 'Check'})).toHaveFocus());
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.keyboard(key);
    expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['{Enter}', ' '])('The key "%s" only presses the item that has the focus', async (key) => {
    const onPress = jest.fn();
    renderMenuWith(
        <>
            <MenuItem label="First" onPress={() => onPress('first')} />
            <MenuItem label="Disabled" disabled onPress={() => onPress('disabled')} />
            <MenuItem label="Third" onPress={() => onPress('third')} />
        </>
    );

    await openWith.pointer();
    const menu = screen.getByRole('menu');
    await waitFor(() => expect(menu).toHaveFocus());
    await userEvent.keyboard(key);

    const third = screen.getByRole('menuitem', {name: 'Third'});
    await userEvent.hover(third);
    expect(third).toHaveFocus();
    await userEvent.unhover(third);
    expect(menu).toHaveFocus();
    await userEvent.keyboard(key);

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', {name: 'First'})).toHaveFocus();
    await userEvent.hover(screen.getByText('Disabled'), {pointerEventsCheck: 0});
    expect(menu).toHaveFocus();
    await userEvent.keyboard(key);
    expect(onPress).not.toHaveBeenCalled();

    await userEvent.hover(third);
    await userEvent.keyboard(key);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith('third');
});

test('Moving the pointer over an item does not interrupt typing', async () => {
    const onPress = jest.fn();
    renderMenuWith(
        <>
            <input aria-label="Filter" />
            <MenuItem label="Item" onPress={onPress} />
        </>
    );

    await openWith.pointer();
    const filter = screen.getByRole('textbox', {name: 'Filter'});
    await userEvent.type(filter, 'a');
    await userEvent.hover(screen.getByRole('menuitem', {name: 'Item'}));
    await userEvent.keyboard(' b');

    expect(filter).toHaveValue('a b');
    expect(onPress).not.toHaveBeenCalled();
});

test('Menu with custom content keeps the keys of its controls and the focus inside', async () => {
    renderMenuWith(customContent);

    await openWith.pointer();
    await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
    await userEvent.tab();
    expect(screen.getByRole('radio', {name: 'Newest'})).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', {name: 'Oldest'})).toBeChecked();

    await userEvent.tab();
    expect(screen.getByRole('button', {name: 'Apply'})).toHaveFocus();
    await userEvent.tab({shift: true});
    expect(screen.getByRole('radio', {name: 'Oldest'})).toHaveFocus();

    screen.getByRole('button', {name: 'Outside'}).focus();
    await waitFor(() => expect(screen.getByRole('button', {name: 'Outside'})).not.toHaveFocus());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(screen.getByRole('button', {name: 'Open'})).toHaveFocus();
});

test('Menu with items and other controls can be used with the keyboard', async () => {
    const onPress = jest.fn();
    renderMenuWith(
        <>
            <MenuItem label="Item" onPress={onPress} />
            {customContent}
        </>
    );

    await openWith.Enter();
    await waitFor(() => expect(screen.getByRole('menuitem', {name: 'Item'})).toHaveFocus());

    await userEvent.tab();
    expect(screen.getByRole('radio', {name: 'Newest'})).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', {name: 'Oldest'})).toBeChecked();

    await userEvent.tab({shift: true});
    expect(screen.getByRole('menuitem', {name: 'Item'})).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenCalledTimes(1);
});

test('Menu is not inside a button', async () => {
    renderMenuWith(<MenuItem label="Item" onPress={() => {}} />);

    await openWith.pointer();

    const menu = screen.getByRole('menu');

    // VoiceOver on iOS reads everything inside a button as one element
    for (const button of screen.getAllByRole('button')) {
        expect(button).not.toContainElement(menu);
    }
});
