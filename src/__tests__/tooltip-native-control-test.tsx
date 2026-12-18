import * as React from 'react';
import {act, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ButtonPrimary, Form, Select, TextField, ThemeContextProvider, Tooltip} from '..';
import {makeTheme} from './test-utils';

const iosTheme = makeTheme({platformOverrides: {platform: 'ios'}});
const options = [
    {value: 'one', text: 'One'},
    {value: 'two', text: 'Two'},
];

test('iOS TextField has one browsing stop and preserves helper text, editing and value', async () => {
    const user = userEvent.setup();
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip
                description="Tooltip description"
                target={<TextField name="name" label="Name" helperText="Helper text" />}
            />
            <ButtonPrimary onPress={() => {}}>Next control</ButtonPrimary>
        </ThemeContextProvider>
    );
    const container = screen.getByRole('group', {name: 'Name'});

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(container).toHaveAccessibleDescription('Helper text Tooltip description');

    await user.tab();
    expect(container).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', {name: 'Next control'})).toHaveFocus();

    await user.click(container);
    const input = screen.getByRole('textbox', {name: 'Name'});
    expect(input).toHaveFocus();
    expect(screen.queryByRole('group', {name: 'Name'})).not.toBeInTheDocument();
    expect(input).toHaveAccessibleDescription('Helper text Tooltip description');

    await user.type(input, 'Ana');
    await user.tab();

    expect(screen.getByRole('button', {name: 'Next control'})).toHaveFocus();
    expect(screen.getByRole('group', {name: 'Name: Ana'})).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

test('iOS Select has one browsing stop and exposes its native control only when activated', async () => {
    const user = userEvent.setup();
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip
                description="Tooltip description"
                target={<Select native name="choice" label="Choice" options={options} />}
            />
            <ButtonPrimary onPress={() => {}}>Next control</ButtonPrimary>
        </ThemeContextProvider>
    );
    const container = screen.getByRole('group', {name: 'Choice'});
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(container).toHaveAccessibleDescription('Tooltip description');

    await user.tab();
    expect(container).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', {name: 'Next control'})).toHaveFocus();

    await user.click(container);
    const select = screen.getByRole('combobox', {name: 'Choice'});
    expect(select).toHaveFocus();
    expect(select).toHaveAccessibleDescription('Tooltip description');
    expect(screen.queryByRole('group', {name: 'Choice'})).not.toBeInTheDocument();

    await user.selectOptions(select, 'two');
    await user.tab();

    expect(screen.getByRole('group', {name: 'Choice: Two'})).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});

test('Escape returns the native field to its single browsing stop', async () => {
    const user = userEvent.setup();
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip description="Tooltip description" target={<TextField name="name" label="Name" />} />
        </ThemeContextProvider>
    );
    await user.click(screen.getByRole('group', {name: 'Name'}));
    await user.type(screen.getByRole('textbox', {name: 'Name'}), 'Ana');
    await user.keyboard('{Escape}');

    expect(screen.getByRole('group', {name: 'Name: Ana'})).toHaveFocus();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

test('a forwarded input ref exposes the native field when focused programmatically', async () => {
    const ref = React.createRef<HTMLInputElement>();
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip
                description="Tooltip description"
                target={<TextField ref={ref} name="name" label="Name" />}
            />
        </ThemeContextProvider>
    );

    await act(async () => ref.current?.focus());

    expect(screen.getByRole('textbox', {name: 'Name'})).toHaveFocus();
    expect(screen.queryByRole('group', {name: 'Name'})).not.toBeInTheDocument();
});

test('form validation can focus the native field and announce its error', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Form onSubmit={onSubmit}>
                <Tooltip description="Tooltip description" target={<TextField name="name" label="Name" />} />
                <ButtonPrimary submit>Submit</ButtonPrimary>
            </Form>
        </ThemeContextProvider>
    );

    await user.click(screen.getByRole('button', {name: 'Submit'}));

    await waitFor(() => expect(screen.getByRole('textbox', {name: 'Name'})).toHaveFocus());
    expect(screen.getByRole('textbox', {name: 'Name'})).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
});

test('iOS fields outside a Tooltip retain their native navigation', () => {
    render(
        <ThemeContextProvider theme={iosTheme}>
            <TextField name="name" label="Name" />
            <Select name="choice" label="Choice" options={options} />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('textbox', {name: 'Name'})).toBeInTheDocument();
    expect(screen.getByRole('combobox', {name: 'Choice'})).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
});

test('desktop fields with a Tooltip retain their native navigation', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip description="Name description" target={<TextField name="name" label="Name" />} />
            <Tooltip
                description="Choice description"
                target={<Select name="choice" label="Choice" options={options} />}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('textbox', {name: 'Name'})).toBeInTheDocument();
    expect(screen.getByRole('combobox', {name: 'Choice'})).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
});

test.each([
    {scenario: 'disabled', props: {disabled: true}},
    {scenario: 'read-only', props: {readOnly: true}},
    {scenario: 'autofocused', props: {autoFocus: true}},
])('an iOS $scenario field retains its native control', ({props}) => {
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip
                description="Tooltip description"
                target={<TextField name="name" label="Name" {...props} />}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('textbox', {name: 'Name'})).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
});

test('an iOS password input never includes its value in the browsing name', async () => {
    const user = userEvent.setup();
    const nativeInputProps = {inputProps: {type: 'password'}};
    render(
        <ThemeContextProvider theme={iosTheme}>
            <Tooltip
                description="Password requirements"
                target={
                    <TextField
                        {...nativeInputProps}
                        name="password"
                        label="Password"
                        defaultValue="initial-secret"
                    />
                }
            />
            <ButtonPrimary onPress={() => {}}>Next control</ButtonPrimary>
        </ThemeContextProvider>
    );
    const container = screen.getByRole('group', {name: 'Password', exact: true});
    expect(container).toHaveAccessibleDescription('Password requirements');

    await user.click(container);
    const input = screen.getByLabelText('Password', {exact: true});
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveAccessibleDescription('Password requirements');
    await user.clear(input);
    await user.type(input, 'changed-secret');
    await user.tab();

    expect(screen.getByRole('button', {name: 'Next control'})).toHaveFocus();
    expect(screen.getByRole('group', {name: 'Password', exact: true})).toHaveAccessibleDescription(
        'Password requirements'
    );
});
