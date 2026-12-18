'use client';
import * as React from 'react';
import {flushSync} from 'react-dom';
import {useIsomorphicLayoutEffect, useTheme} from './hooks';
import {TooltipTargetContext, mergeDescriptionIds} from './tooltip-target-context';
import {isTouchableDevice} from './utils/environment';
import {getAriaLabelledByText} from './utils/dom';
import {ENTER, ESC, SPACE} from './utils/keys';
import * as fieldStyles from './text-field-components.css';

type NativeControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

type Props = {
    children: React.ReactNode;
    controlRef: React.RefObject<NativeControl | null>;
    label: string;
    enabled?: boolean;
    fullWidth?: boolean;
};

type ControlDescription = {
    name: string;
    value: string;
    describedBy?: string;
    invalid?: boolean;
};

const getControlDescription = (
    control: NativeControl | null,
    label: string,
    tooltipId?: string
): ControlDescription => {
    const labelledByText = control ? getAriaLabelledByText(control) : '';
    const nativeLabel = Array.from(control?.labels ?? [])
        .map((element) => element.textContent)
        .join(' ')
        .trim();
    const name = control?.getAttribute('aria-label') || labelledByText || nativeLabel || label;
    const value =
        control instanceof HTMLSelectElement && control.value
            ? control.selectedOptions[0]?.textContent || ''
            : control?.value || '';

    return {
        name,
        value: control instanceof HTMLInputElement && control.type === 'password' ? '' : value,
        describedBy: mergeDescriptionIds(control?.getAttribute('aria-describedby') || undefined, tooltipId),
        invalid: control?.getAttribute('aria-invalid') === 'true',
    };
};

/** Keeps a single navigation stop while iOS VoiceOver browses a native field with a tooltip. */
const TooltipNativeControl = ({
    children,
    controlRef,
    label,
    enabled = true,
    fullWidth,
}: Props): React.ReactNode => {
    const tooltipId = React.useContext(TooltipTargetContext);
    const {isIos} = useTheme();
    const [active, setActive] = React.useState(false);
    const [editing, setEditing] = React.useState(false);
    const [description, setDescription] = React.useState<ControlDescription>({name: label, value: ''});
    const rootRef = React.useRef<HTMLDivElement>(null);
    const nativeHostRef = React.useRef<HTMLDivElement>(null);
    const canUseContainer = enabled && isIos && !!tooltipId;

    React.useEffect(() => {
        setActive(canUseContainer && isTouchableDevice());
    }, [canUseContainer]);

    const useContainer = active && canUseContainer;

    useIsomorphicLayoutEffect(() => {
        if (!useContainer) {
            return;
        }

        const controls = Array.from(
            nativeHostRef.current?.querySelectorAll<HTMLElement>(
                'input, select, textarea, button, [tabindex]'
            ) ?? []
        );
        const tabIndices = controls.map((control) => control.getAttribute('tabindex'));
        if (!editing) {
            controls.forEach((control) => {
                control.tabIndex = -1;
            });
        }

        const nextDescription = getControlDescription(controlRef.current, label, tooltipId);
        setDescription((current) =>
            current.name === nextDescription.name &&
            current.value === nextDescription.value &&
            current.describedBy === nextDescription.describedBy &&
            current.invalid === nextDescription.invalid
                ? current
                : nextDescription
        );

        return () => {
            controls.forEach((control, index) => {
                const tabIndex = tabIndices[index];
                if (tabIndex === null) {
                    control.removeAttribute('tabindex');
                } else {
                    control.setAttribute('tabindex', tabIndex);
                }
            });
        };
    }, [children, controlRef, editing, label, tooltipId, useContainer]);

    React.useEffect(() => {
        if (!useContainer) {
            return;
        }

        const leaveEditing = (event: FocusEvent) => {
            if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
                setEditing(false);
            }
        };
        document.addEventListener('focusin', leaveEditing, true);
        return () => document.removeEventListener('focusin', leaveEditing, true);
    }, [useContainer]);

    const startEditing = () => {
        flushSync(() => setEditing(true));
    };

    const activateContainer = () => {
        startEditing();
        const control = controlRef.current;
        control?.focus();
        if (control instanceof HTMLSelectElement) {
            if (typeof control.showPicker === 'function' && navigator.userActivation?.isActive) {
                control.showPicker();
            } else {
                control.click();
            }
        }
    };

    if (!useContainer) {
        return children;
    }

    const accessibleName = description.value ? `${description.name}: ${description.value}` : description.name;

    return (
        <div
            ref={rootRef}
            role={editing ? undefined : 'group'}
            tabIndex={editing ? undefined : 0}
            aria-label={editing ? undefined : accessibleName}
            aria-describedby={editing ? undefined : description.describedBy}
            aria-invalid={!editing && description.invalid ? true : undefined}
            className={fullWidth ? fieldStyles.fullWidth : fieldStyles.normalWidth}
            onPointerDownCapture={(event) => {
                if (!editing && nativeHostRef.current?.contains(event.target as Node)) {
                    startEditing();
                }
            }}
            onFocusCapture={(event) => {
                if (!editing && nativeHostRef.current?.contains(event.target as Node)) {
                    setEditing(true);
                }
            }}
            onClick={
                editing
                    ? undefined
                    : (event) => {
                          if (nativeHostRef.current?.contains(event.target as Node)) {
                              startEditing();
                              controlRef.current?.focus();
                          } else {
                              activateContainer();
                          }
                      }
            }
            onKeyDown={(event) => {
                if (!editing && (event.key === ENTER || event.key === SPACE)) {
                    event.preventDefault();
                    activateContainer();
                } else if (editing && event.key === ESC) {
                    event.preventDefault();
                    flushSync(() => setEditing(false));
                    rootRef.current?.focus();
                }
            }}
        >
            <div ref={nativeHostRef} aria-hidden={editing ? undefined : true}>
                {children}
            </div>
        </div>
    );
};

export default TooltipNativeControl;
