/**
 * Do not use this component!
 * Use DateField or FormDateTimeField
 *
 * This component is a fallback for browsers that don't support datetime-local or date inputs
 */

'use client';
import * as React from 'react';
import {FieldEndIcon, TextFieldBaseAutosuggest} from './text-field-base';
import IconCalendarRegular from '@telefonica/mistica-icons/icon-calendar-regular';
import Datetime from 'react-datetime';
import Overlay from './overlay';
import {DEFAULT_WIDTH} from './text-field-components.css';
import {cancelEvent, createChangeEvent, listenResize} from './utils/dom';
import {ESC} from './utils/keys';
import {isServerSide} from './utils/environment';
import {useIsomorphicLayoutEffect, useTheme} from './hooks';
import IconCloseRegular from '@telefonica/mistica-icons/icon-close-regular';
import * as styles from './date-time-picker.css';
import {vars} from './skins/skin-contract.css';
import 'moment/locale/es';
import 'moment/locale/de';
import 'moment/locale/pt-br';
import 'moment/locale/en-gb';
import * as tokens from './text-tokens';

import type {CommonFormFieldProps} from './text-field-base';
import type Moment from 'moment';
import type {Locale} from './utils/locale';

export interface DateTimePickerProps extends CommonFormFieldProps {
    inputRef: (field: HTMLInputElement | null) => void;
    isValidDate?: (currentDate: Moment.Moment, selectedDate: Moment.Moment) => boolean;
    withTime?: boolean;
    mode?: 'year-month';
}

const langToLocale: Record<string, string> = {
    es: 'es', // spanish
    ca: 'es', // catalan
    eu: 'es', // euskera
    gl: 'es', // gallego
    de: 'de', // german
    pt: 'pt-br', // portuguese
    en: 'en-gb', // english
};

const getLocaleForMoment = (locale: Locale) => {
    const lang = locale.toLocaleLowerCase().split('-')[0];
    return langToLocale[lang] || 'en-gb';
};

const DateTimePicker = ({
    withTime,
    mode,
    isValidDate,
    optional,
    ...rest
}: DateTimePickerProps): JSX.Element => {
    const [showPicker, realSetShowPicker] = React.useState(false);
    const {
        texts,
        i18n: {locale},
        t,
    } = useTheme();
    const fieldRef = React.useRef<HTMLInputElement | null>(null);
    const [pickerContent, setPickerContent] = React.useState<HTMLDivElement | null>(null);
    const [pickerDimensions, setPickerDimensions] = React.useState(() => ({
        height: 0,
        viewportWidth: isServerSide() ? 0 : document.documentElement.clientWidth,
        viewportHeight: isServerSide() ? 0 : document.documentElement.clientHeight,
    }));

    useIsomorphicLayoutEffect(() => {
        if (!pickerContent) {
            return;
        }

        const updateDimensions = () => {
            setPickerDimensions({
                height: pickerContent.getBoundingClientRect().height,
                viewportWidth: document.documentElement.clientWidth,
                viewportHeight: document.documentElement.clientHeight,
            });
        };

        updateDimensions();
        const stopListening = listenResize(pickerContent, updateDimensions);
        window.addEventListener('resize', updateDimensions);

        return () => {
            stopListening();
            window.removeEventListener('resize', updateDimensions);
        };
    }, [pickerContent]);

    const setShowPicker = (show: boolean) => {
        if (!rest.disabled) {
            realSetShowPicker(show);
        }
    };

    React.useEffect(() => {
        if (!showPicker) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === ESC) {
                cancelEvent(event);
                realSetShowPicker(false);
                fieldRef.current?.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown, true);

        return () => {
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [showPicker]);

    const getPickerContainerStyles = (): React.CSSProperties => {
        const {top = 0, bottom = 0, left = 0} = fieldRef.current?.getBoundingClientRect() || {};
        const {height: pickerHeight, viewportWidth, viewportHeight} = pickerDimensions;
        const openToBottom = bottom + pickerHeight <= viewportHeight;
        const preferredTop = openToBottom ? bottom : top - pickerHeight;
        const pickerTop = Math.max(0, Math.min(preferredTop, viewportHeight - pickerHeight));
        const pickerWidth = Math.min(DEFAULT_WIDTH, viewportWidth);
        const pickerLeft = Math.max(0, Math.min(left, viewportWidth - pickerWidth));

        return {
            width: pickerWidth,
            top: pickerTop,
            left: pickerLeft,
            position: 'absolute',
            borderRadius: vars.borderRadii.input,
            maxHeight: viewportHeight,
            overflowX: 'auto',
            overflowY: 'auto',
            visibility: pickerHeight > 0 ? 'visible' : 'hidden',
            boxShadow:
                '0px 5px 5px -3px rgba(0,0,0,0.2), 0px 8px 10px 1px rgba(0,0,0,0.14), 0px 3px 14px 2px rgba(0,0,0,0.12)',
        };
    };

    const getValue = (): Date | undefined => {
        const value = fieldRef.current?.value;
        return value ? new Date(value) : undefined;
    };

    const formatMoment = (moment: Moment.Moment): string => {
        if (withTime) {
            return moment.format('yyyy-MM-DD HH:mm');
        }
        if (mode === 'year-month') {
            return moment.format('yyyy-MM');
        }
        return moment.format('yyyy-MM-DD');
    };

    const setValue = (moment: string | Moment.Moment) => {
        const value = typeof moment === 'string' ? moment : formatMoment(moment);
        if (fieldRef.current) {
            fieldRef.current.focus();
            rest.onChange?.(createChangeEvent(fieldRef.current, value));
        }
    };

    const renderEndIcon = () => {
        if (getValue() && optional) {
            return (
                <FieldEndIcon
                    Icon={IconCloseRegular}
                    aria-label={texts.clearButton || t(tokens.clearButton)}
                    hasBackgroundColor={false}
                    onPress={() => setValue('')}
                />
            );
        }
        return (
            <FieldEndIcon
                Icon={IconCalendarRegular}
                aria-label=""
                disabled={rest.disabled}
                hasBackgroundColor={false}
                onPress={() => setShowPicker(!showPicker)}
            />
        );
    };

    return (
        <>
            <TextFieldBaseAutosuggest
                {...rest}
                style={{cursor: 'pointer'}}
                required={!optional}
                type="text"
                autoComplete="off"
                shrinkLabel={!!getValue()}
                endIcon={renderEndIcon()}
                inputRef={(e: HTMLInputElement) => {
                    rest?.inputRef?.(e);
                    fieldRef.current = e;
                }}
                readOnly
                onKeyDown={(e) => {
                    if (e.key === ESC) {
                        return;
                    }
                    setShowPicker(true);
                }}
                onClick={() => {
                    setShowPicker(true);
                }}
            />
            {showPicker && (
                <Overlay
                    onPress={(e) => {
                        cancelEvent(e);
                        setShowPicker(false);
                    }}
                    disableScroll
                    style={{zIndex: 999}}
                >
                    <div style={getPickerContainerStyles()} className={styles.reactDatePicker}>
                        <div ref={setPickerContent}>
                            <Datetime
                                initialViewMode={mode === 'year-month' ? 'months' : undefined}
                                dateFormat={mode === 'year-month' ? 'YYYY-MM' : undefined}
                                timeFormat={withTime ? 'HH:mm' : false}
                                initialValue={getValue()}
                                locale={getLocaleForMoment(locale)}
                                input={false}
                                onChange={setValue}
                                isValidDate={isValidDate}
                            />
                        </div>
                    </div>
                </Overlay>
            )}
        </>
    );
};

export default DateTimePicker;
