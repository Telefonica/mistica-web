import * as React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Select from '../select';
import ThemeContextProvider from '../theme-context-provider';
import {makeTheme} from './test-utils';

test('select happy case', async () => {
    const onChangeSpy = jest.fn();

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Select
                label="selectLabel"
                name="selectName"
                options={[
                    {value: 'value1', text: 'text1'},
                    {value: 'value2', text: 'text2'},
                    {value: 'value3', text: 'text3'},
                ]}
                onChangeValue={onChangeSpy}
            />
        </ThemeContextProvider>
    );

    await userEvent.selectOptions(screen.getByLabelText('selectLabel'), 'value2');

    expect((screen.getByRole('option', {name: 'text1'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text2'}) as HTMLOptionElement).selected).toBe(true);
    expect((screen.getByRole('option', {name: 'text3'}) as HTMLOptionElement).selected).toBe(false);

    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith('value2');
});

test('select with controlled value', async () => {
    const SelectWrapper = () => {
        const [value, setValue] = React.useState<string>('value2');

        return (
            <Select
                label="selectLabel"
                name="selectName"
                options={[
                    {value: 'value1', text: 'text1'},
                    {value: 'value2', text: 'text2'},
                    {value: 'value3', text: 'text3'},
                ]}
                value={value}
                onChangeValue={setValue}
            />
        );
    };

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <SelectWrapper />
        </ThemeContextProvider>
    );

    expect((screen.getByRole('option', {name: 'text1'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text2'}) as HTMLOptionElement).selected).toBe(true);
    expect((screen.getByRole('option', {name: 'text3'}) as HTMLOptionElement).selected).toBe(false);

    await userEvent.selectOptions(screen.getByLabelText('selectLabel'), 'value3');

    expect((screen.getByRole('option', {name: 'text1'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text2'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text3'}) as HTMLOptionElement).selected).toBe(true);
});

test('select with default value', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Select
                label="selectLabel"
                name="selectName"
                options={[
                    {value: 'value1', text: 'text1'},
                    {value: 'value2', text: 'text2'},
                    {value: 'value3', text: 'text3'},
                ]}
                defaultValue="value2"
            />
        </ThemeContextProvider>
    );

    expect((screen.getByRole('option', {name: 'text1'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text2'}) as HTMLOptionElement).selected).toBe(true);
    expect((screen.getByRole('option', {name: 'text3'}) as HTMLOptionElement).selected).toBe(false);

    await userEvent.selectOptions(screen.getByLabelText('selectLabel'), 'value3');

    expect((screen.getByRole('option', {name: 'text1'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text2'}) as HTMLOptionElement).selected).toBe(false);
    expect((screen.getByRole('option', {name: 'text3'}) as HTMLOptionElement).selected).toBe(true);
});

test('ignores selection when an open desktop select becomes disabled', async () => {
    // The unit test environment otherwise uses the native select.
    const previous = process.env.SSR_TEST;
    process.env.SSR_TEST = 'true';
    try {
        const onChangeValue = jest.fn();
        const props = {
            label: 'Fruit',
            name: 'fruit',
            options: [
                {value: 'apple', text: 'Apple'},
                {value: 'orange', text: 'Orange'},
            ],
            defaultValue: 'apple',
            onChangeValue,
        };
        const theme = makeTheme();
        const {rerender} = render(
            <ThemeContextProvider theme={theme}>
                <Select {...props} />
            </ThemeContextProvider>
        );

        await userEvent.click(screen.getByRole('button'));
        rerender(
            <ThemeContextProvider theme={theme}>
                <Select {...props} disabled />
            </ThemeContextProvider>
        );
        expect(screen.getByLabelText('Fruit')).toBeDisabled();
        expect(screen.queryByRole('option', {name: 'Orange'})).not.toBeInTheDocument();

        expect(onChangeValue).not.toHaveBeenCalled();
        expect(screen.getByRole('button')).toHaveTextContent('Apple');
        rerender(
            <ThemeContextProvider theme={theme}>
                <Select {...props} />
            </ThemeContextProvider>
        );
        expect(screen.queryByRole('option', {name: 'Orange'})).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('button'));
        await userEvent.click(screen.getByRole('option', {name: 'Orange'}));
        expect(onChangeValue).toHaveBeenCalledWith('orange');
    } finally {
        if (previous === undefined) {
            delete process.env.SSR_TEST;
        } else {
            process.env.SSR_TEST = previous;
        }
    }
});

test('a desktop select hides the optional suffix with showOptionalLabel={false}', async () => {
    // The unit test environment otherwise uses the native select, which already hides it
    const previous = process.env.SSR_TEST;
    process.env.SSR_TEST = 'true';
    try {
        const renderSelect = (showOptionalLabel?: boolean) => (
            <ThemeContextProvider theme={makeTheme()}>
                <Select
                    label="Fruit"
                    name="fruit"
                    optional
                    showOptionalLabel={showOptionalLabel}
                    options={[{value: 'apple', text: 'Apple'}]}
                />
            </ThemeContextProvider>
        );

        const {rerender} = render(renderSelect(false));
        // the desktop select replaces the native one after the first render
        await screen.findByRole('button');
        expect(screen.queryByText(/opcional/)).not.toBeInTheDocument();

        rerender(renderSelect());
        expect(screen.getByText(/opcional/)).toBeInTheDocument();
    } finally {
        if (previous === undefined) {
            delete process.env.SSR_TEST;
        } else {
            process.env.SSR_TEST = previous;
        }
    }
});
