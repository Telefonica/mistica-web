import * as React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PasswordField from '../password-field';
import ThemeContextProvider from '../theme-context-provider';
import {makeTheme} from './test-utils';

test.each([
    {
        description: 'default translations',
        texts: {},
        expectedVisible: 'Contraseña visible',
        expectedHidden: 'Contraseña oculta',
    },
    {
        description: 'custom theme texts',
        texts: {passwordVisible: 'Visible', passwordHidden: 'Oculta'},
        expectedVisible: 'Visible',
        expectedHidden: 'Oculta',
    },
])(
    'announces password visibility changes using $description',
    async ({texts, expectedVisible, expectedHidden}) => {
        render(
            <ThemeContextProvider theme={makeTheme({texts})}>
                <PasswordField name="password" label="Contraseña" />
            </ThemeContextProvider>
        );

        const status = screen.getByRole('status');
        expect(status).toBeEmptyDOMElement();

        await userEvent.click(screen.getByRole('button', {name: 'Mostrar contraseña'}));
        expect(status).toHaveTextContent(expectedVisible);
        expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'text');

        await userEvent.click(screen.getByRole('button', {name: 'Ocultar contraseña'}));
        expect(status).toHaveTextContent(expectedHidden);
        expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password');
    }
);

test('allows visibility button clicks to bubble to the document', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <PasswordField name="password" label="Contraseña" />
        </ThemeContextProvider>
    );

    const onDocumentClick = jest.fn();
    document.addEventListener('click', onDocumentClick);

    try {
        await userEvent.click(screen.getByRole('button', {name: 'Mostrar contraseña'}));
        expect(onDocumentClick).toHaveBeenCalledTimes(1);
    } finally {
        document.removeEventListener('click', onDocumentClick);
    }
});

test('keeps focus on the visibility button when toggling with the keyboard', async () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <PasswordField name="password" label="Contraseña" />
        </ThemeContextProvider>
    );

    const input = screen.getByLabelText('Contraseña');
    await userEvent.click(input);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('button', {name: 'Ocultar contraseña'})).toHaveFocus();
    expect(input).not.toHaveFocus();

    await userEvent.keyboard(' ');
    expect(screen.getByRole('button', {name: 'Mostrar contraseña'})).toHaveFocus();
});
