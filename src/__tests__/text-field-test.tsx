import * as React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TextField from '../text-field';
import ThemeContextProvider from '../theme-context-provider';
import {makeTheme} from './test-utils';
import {ButtonPrimary} from '../button';
import Form from '../form';
import {TextFieldBase} from '../text-field-base';

test('TextField uncontrolled', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <TextField label="Username" name="username" />
        </ThemeContextProvider>
    );

    const field = screen.getByLabelText('Username');
    await userEvent.type(field, 'pepito');

    expect(field).toHaveValue('pepito');
});

test('TextField controlled', async () => {
    const Component = () => {
        const [value, setValue] = React.useState('');

        return <TextField label="Username" name="username" value={value} onChangeValue={setValue} />;
    };

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Component />
        </ThemeContextProvider>
    );

    const field = screen.getByLabelText('Username');
    await userEvent.type(field, 'pepito');

    expect(field).toHaveValue('pepito');
});

test('TextField optional - accessible name includes optional suffix as a single label', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <TextField label="Email" name="email" optional />
        </ThemeContextProvider>
    );

    const field = screen.getByRole('textbox', {name: 'Email (opcional)'});
    expect(field).toBeInTheDocument();
});

test('TextField maxLength', async () => {
    const onsubmitSpy = jest.fn();
    const Component = () => {
        const [value, setValue] = React.useState('');

        const setLongString = () => {
            setValue('1234567890');
        };

        return (
            <Form onSubmit={onsubmitSpy}>
                <TextField
                    label="Sort string"
                    name="sortstr"
                    value={value}
                    onChangeValue={setValue}
                    maxLength={5}
                />
                <ButtonPrimary onPress={setLongString}>Write long string</ButtonPrimary>
                <ButtonPrimary submit>Submit</ButtonPrimary>
            </Form>
        );
    };

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Component />
        </ThemeContextProvider>
    );

    const field = screen.getByLabelText('Sort string');
    const button = screen.getByRole('button', {name: 'Write long string'});

    await userEvent.click(button);

    expect(field).toHaveValue('12345');

    const submitButton = screen.getByRole('button', {name: 'Submit'});
    await userEvent.click(submitButton);

    expect(onsubmitSpy).toHaveBeenCalledWith({sortstr: '12345'}, {sortstr: '12345'});
});

test.each([
    {helperText: undefined, expectedDescription: 'External description'},
    {helperText: 'Helper text', expectedDescription: 'External description Helper text'},
])(
    'preserves the input description without a tooltip and helperText=$helperText',
    ({helperText, expectedDescription}) => {
        render(
            <ThemeContextProvider theme={makeTheme()}>
                <p id="external-description">External description</p>
                <TextFieldBase
                    required
                    label="Name"
                    helperText={helperText}
                    inputProps={{'aria-describedby': 'external-description'}}
                />
            </ThemeContextProvider>
        );

        expect(screen.getByRole('textbox', {name: 'Name'})).toHaveAccessibleDescription(expectedDescription);
    }
);

test('TextFieldBase focuses the input when a custom end icon prevents the default click action', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <TextFieldBase
                label="Username"
                endIcon={
                    <button type="button" onClick={(event) => event.preventDefault()}>
                        Help
                    </button>
                }
            />
        </ThemeContextProvider>
    );

    await userEvent.click(screen.getByRole('button', {name: 'Help'}));

    expect(screen.getByRole('textbox')).toHaveFocus();
});
