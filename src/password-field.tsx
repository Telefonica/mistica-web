'use client';
import * as React from 'react';
import {useFieldProps} from './form-context';
import {FieldEndIcon, TextFieldBaseAutosuggest} from './text-field-base';
import ScreenReaderOnly from './screen-reader-only';
import {useTheme} from './hooks';
import IconEyeOffRegular from '@telefonica/mistica-icons/icon-eye-off-regular';
import IconEyeRegular from '@telefonica/mistica-icons/icon-eye-regular';
import * as tokens from './text-tokens';

import type {CommonFormFieldProps} from './text-field-base';

export interface PasswordFieldProps extends CommonFormFieldProps {
    onChangeValue?: (value: string, rawValue: string) => void;
}

const PasswordAdornment = ({
    isVisible,
    onVisibilityChange,
    onMouseDown,
}: {
    isVisible: boolean;
    onVisibilityChange: (visible: boolean) => void;
    onMouseDown: React.MouseEventHandler;
}) => {
    const {texts, t} = useTheme();
    const [hasToggled, setHasToggled] = React.useState(false);

    const visibilityMessage = isVisible
        ? texts.passwordVisible || t(tokens.passwordVisible)
        : texts.passwordHidden || t(tokens.passwordHidden);

    return (
        // Prevent FieldContainer from focusing the input when the button is activated.
        <div role="presentation" onMouseDown={onMouseDown} onClick={(event) => event.preventDefault()}>
            <FieldEndIcon
                checkedProps={{
                    Icon: IconEyeOffRegular,
                    'aria-label': texts.disablePasswordVisibility || t(tokens.disablePasswordVisibility),
                }}
                uncheckedProps={{
                    Icon: IconEyeRegular,
                    'aria-label': texts.enablePasswordVisibility || t(tokens.enablePasswordVisibility),
                }}
                checked={isVisible}
                onChange={(visible) => {
                    setHasToggled(true);
                    onVisibilityChange(visible);
                }}
            />
            <ScreenReaderOnly>
                <span role="status">{hasToggled && visibilityMessage}</span>
            </ScreenReaderOnly>
        </div>
    );
};

const PasswordField = ({
    disabled,
    error,
    helperText,
    name,
    label,
    optional,
    validate,
    validateOnBlurInsideForm,
    onChange,
    onChangeValue,
    onBlur,
    value,
    autoComplete = 'current-password',
    defaultValue,
    dataAttributes,
    ...rest
}: PasswordFieldProps): JSX.Element => {
    const [isVisible, setIsVisible] = React.useState(false);
    const caretPositionRef = React.useRef<number | null>(null);
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    const processValue = (value: string) => value;

    const handleVisibilityMouseDown = (event: React.MouseEvent) => {
        // Keep typing uninterrupted when clicking the eye while editing the password.
        if (document.activeElement === inputRef.current) {
            event.preventDefault();
        }
    };

    const handleVisibilityChange = (visible: boolean) => {
        const input = inputRef.current;
        caretPositionRef.current = input && document.activeElement === input ? input.selectionStart : null;

        setIsVisible(visible);
    };

    React.useEffect(() => {
        const input = inputRef.current;
        const caretPosition = caretPositionRef.current;

        if (input && caretPosition !== null) {
            const rafId = requestAnimationFrame(() => {
                if (document.activeElement === input) {
                    input.setSelectionRange(caretPosition, caretPosition);
                }
            });

            return () => {
                cancelAnimationFrame(rafId);
            };
        }
    }, [isVisible]);

    const fieldProps = useFieldProps({
        name,
        label,
        value,
        defaultValue,
        processValue,
        helperText,
        optional,
        error,
        disabled,
        onBlur,
        validate,
        validateOnBlurInsideForm,
        onChange,
        onChangeValue,
    });

    return (
        <TextFieldBaseAutosuggest
            {...rest}
            {...fieldProps}
            type={isVisible ? 'text' : 'password'}
            inputRef={(field: HTMLInputElement | null) => {
                fieldProps.inputRef(field);
                inputRef.current = field;
            }}
            autoComplete={autoComplete}
            endIcon={
                <PasswordAdornment
                    isVisible={isVisible}
                    onMouseDown={handleVisibilityMouseDown}
                    onVisibilityChange={handleVisibilityChange}
                />
            }
            dataAttributes={{testid: 'PasswordField', ...dataAttributes}}
        />
    );
};

export default PasswordField;
