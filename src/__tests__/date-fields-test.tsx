import * as React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DateTimePicker from '../date-time-picker';
import DateField from '../date-field';
import DateTimeField from '../date-time-field';
import MonthField from '../month-field';
import ThemeContextProvider from '../theme-context-provider';
import {makeTheme} from './test-utils';

describe('DateTimePicker fallback', () => {
    const calendarBounds = {
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 328,
        bottom: 300,
        width: 328,
        height: 300,
        toJSON: () => ({}),
    };

    beforeEach(() => {
        jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(calendarBounds);
        jest.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test.each([
        {
            position: 'away from the edges',
            viewportWidth: 1024,
            fieldLeft: 100,
            expectedLeft: 100,
            expectedWidth: 328,
        },
        {
            position: 'near the right edge',
            viewportWidth: 1024,
            fieldLeft: 824,
            expectedLeft: 696,
            expectedWidth: 328,
        },
        {
            position: 'near the right edge with a classic scrollbar',
            viewportWidth: 1009,
            fieldLeft: 809,
            expectedLeft: 681,
            expectedWidth: 328,
        },
        {
            position: 'past the left edge',
            viewportWidth: 1024,
            fieldLeft: -20,
            expectedLeft: 0,
            expectedWidth: 328,
        },
        {
            position: 'in a narrow viewport',
            viewportWidth: 280,
            fieldLeft: 80,
            expectedLeft: 0,
            expectedWidth: 280,
        },
        {
            position: 'in a viewport narrower than the calendar minimum width',
            viewportWidth: 200,
            fieldLeft: 80,
            expectedLeft: 0,
            expectedWidth: 200,
        },
    ])(
        'calendar stays visible $position',
        async ({viewportWidth, fieldLeft, expectedLeft, expectedWidth}) => {
            jest.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(viewportWidth);
            const {container} = render(
                <ThemeContextProvider theme={makeTheme()}>
                    <DateTimePicker name="date" label="Date" inputRef={() => {}} />
                </ThemeContextProvider>
            );

            const field = screen.getByLabelText('Date');
            Object.defineProperty(field, 'getBoundingClientRect', {
                value: () => ({
                    ...calendarBounds,
                    x: fieldLeft,
                    width: 200,
                    height: 56,
                    right: fieldLeft + 200,
                    left: fieldLeft,
                    top: 0,
                    bottom: 56,
                }),
            });

            await userEvent.click(field);

            // eslint-disable-next-line testing-library/no-node-access -- Positioning is applied to the third-party calendar's wrapper.
            const calendar = container.querySelector('.rdt')?.parentElement?.parentElement;
            expect(calendar).toHaveStyle({
                left: `${expectedLeft}px`,
                width: `${expectedWidth}px`,
                overflowX: 'auto',
            });
        }
    );

    test.each([
        {
            position: 'below when it fits',
            viewportHeight: 800,
            fieldTop: 100,
            calendarHeight: 300,
            expectedTop: 156,
        },
        {
            position: 'above near the bottom edge',
            viewportHeight: 800,
            fieldTop: 700,
            calendarHeight: 300,
            expectedTop: 400,
        },
        {
            position: 'inside the viewport when neither side fits',
            viewportHeight: 400,
            fieldTop: 150,
            calendarHeight: 300,
            expectedTop: 0,
        },
        {
            position: 'scrollable when taller than the viewport',
            viewportHeight: 200,
            fieldTop: 100,
            calendarHeight: 300,
            expectedTop: 0,
        },
        {
            position: 'below with the actual shorter calendar height',
            viewportHeight: 400,
            fieldTop: 100,
            calendarHeight: 180,
            expectedTop: 156,
        },
    ])('calendar opens $position', async ({viewportHeight, fieldTop, calendarHeight, expectedTop}) => {
        jest.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1024);
        jest.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(viewportHeight);
        jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
            ...calendarBounds,
            height: calendarHeight,
            bottom: calendarHeight,
        });
        const {container} = render(
            <ThemeContextProvider theme={makeTheme()}>
                <DateTimePicker name="date" label="Date" inputRef={() => {}} />
            </ThemeContextProvider>
        );

        const field = screen.getByLabelText('Date');
        Object.defineProperty(field, 'getBoundingClientRect', {
            value: () => ({
                ...calendarBounds,
                top: fieldTop,
                bottom: fieldTop + 56,
                height: 56,
            }),
        });

        await userEvent.click(field);

        // eslint-disable-next-line testing-library/no-node-access -- Positioning is applied to the third-party calendar's wrapper.
        const calendar = container.querySelector('.rdt')?.parentElement?.parentElement;
        expect(calendar).toHaveStyle({
            top: `${expectedTop}px`,
            maxHeight: `${viewportHeight}px`,
            overflowY: 'auto',
            visibility: 'visible',
        });
    });

    test('calendar repositions when the viewport shrinks while open', async () => {
        const viewportWidthSpy = jest
            .spyOn(document.documentElement, 'clientWidth', 'get')
            .mockReturnValue(1024);
        const viewportHeightSpy = jest
            .spyOn(document.documentElement, 'clientHeight', 'get')
            .mockReturnValue(800);
        const {container} = render(
            <ThemeContextProvider theme={makeTheme()}>
                <DateTimePicker name="date" label="Date" inputRef={() => {}} />
            </ThemeContextProvider>
        );

        const field = screen.getByLabelText('Date');
        Object.defineProperty(field, 'getBoundingClientRect', {
            value: () => ({...calendarBounds, left: 700, top: 100, bottom: 156, height: 56}),
        });

        await userEvent.click(field);

        // eslint-disable-next-line testing-library/no-node-access -- Positioning is applied to the third-party calendar's wrapper.
        const calendar = container.querySelector('.rdt')?.parentElement?.parentElement;
        expect(calendar).toHaveStyle({left: '696px', top: '156px', maxHeight: '800px'});

        viewportWidthSpy.mockReturnValue(280);
        viewportHeightSpy.mockReturnValue(180);
        fireEvent(window, new Event('resize'));

        expect(calendar).toHaveStyle({
            left: '0px',
            top: '0px',
            width: '280px',
            maxHeight: '180px',
            overflowY: 'auto',
        });
    });
});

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
