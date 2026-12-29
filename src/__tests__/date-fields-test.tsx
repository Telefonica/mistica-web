import * as React from 'react';
import {act, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DateField from '../date-field';
import DateTimeField from '../date-time-field';
import MonthField from '../month-field';
import ThemeContextProvider from '../theme-context-provider';
import {makeTheme} from './test-utils';

test.each([
    {componentName: 'DateField', Component: DateField, inputType: 'date'},
    {componentName: 'DateTimeField', Component: DateTimeField, inputType: 'datetime-local'},
    {componentName: 'MonthField', Component: MonthField, inputType: 'month'},
])('$componentName native picker follows theme changes', ({Component, inputType}) => {
    const theme = makeTheme();
    const {rerender} = render(
        <ThemeContextProvider theme={{...theme, colorScheme: 'light'}}>
            <Component name="date" label="Date" />
        </ThemeContextProvider>
    );

    const field = screen.getByLabelText('Date');
    expect(field).toHaveAttribute('type', inputType);
    expect(field).toHaveStyle({colorScheme: 'light'});

    rerender(
        <ThemeContextProvider theme={{...theme, colorScheme: 'dark'}}>
            <Component name="date" label="Date" />
        </ThemeContextProvider>
    );

    expect(field).toHaveStyle({colorScheme: 'dark'});
});

describe('fallback calendar Escape dismissal', () => {
    let userAgentSpy: jest.SpyInstance;

    beforeEach(() => {
        userAgentSpy = jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Firefox/140.0');
    });

    afterEach(() => {
        userAgentSpy.mockRestore();
    });

    test.each([
        {componentName: 'DateField', Component: DateField, initialValue: '2026-12-10'},
        {componentName: 'DateTimeField', Component: DateTimeField, initialValue: '2026-12-10 09:30'},
    ])(
        '$componentName closes fallback calendar on Escape, restores focus, and keeps value unchanged',
        async ({Component, initialValue}) => {
            const onChangeValue = jest.fn();

            render(
                <ThemeContextProvider theme={makeTheme()}>
                    <Component
                        name="date"
                        label="Date"
                        defaultValue={initialValue}
                        onChangeValue={onChangeValue}
                    />
                </ThemeContextProvider>
            );

            await waitFor(() => expect(screen.getByLabelText('Date')).toHaveAttribute('readonly'));
            const field = screen.getByLabelText('Date');

            await userEvent.click(field);
            const overlay = await screen.findByTestId('Overlay');
            expect(overlay).toBeInTheDocument();

            // Move focus away from the input to the overlay before pressing Escape
            act(() => {
                overlay.focus();
            });
            expect(overlay).toHaveFocus();

            await userEvent.keyboard('{Escape}');

            expect(screen.queryByTestId('Overlay')).not.toBeInTheDocument();
            expect(field).toHaveFocus();
            expect(field).toHaveValue(initialValue);
            expect(onChangeValue).not.toHaveBeenCalled();

            // Pressing Escape again while focused on the closed field keeps the calendar closed
            await userEvent.keyboard('{Escape}');
            expect(screen.queryByTestId('Overlay')).not.toBeInTheDocument();
            expect(field).toHaveFocus();
        }
    );

    test.each([
        {componentName: 'DateField', Component: DateField},
        {componentName: 'DateTimeField', Component: DateTimeField},
    ])(
        '$componentName closes fallback calendar when pressing Escape while input is focused',
        async ({Component}) => {
            render(
                <ThemeContextProvider theme={makeTheme()}>
                    <Component name="date" label="Date" />
                </ThemeContextProvider>
            );

            await waitFor(() => expect(screen.getByLabelText('Date')).toHaveAttribute('readonly'));
            const field = screen.getByLabelText('Date');

            await userEvent.click(field);
            expect(await screen.findByTestId('Overlay')).toBeInTheDocument();
            expect(field).toHaveFocus();

            await userEvent.keyboard('{Escape}');

            expect(screen.queryByTestId('Overlay')).not.toBeInTheDocument();
            expect(field).toHaveFocus();
        }
    );
});
