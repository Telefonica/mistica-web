'use client';
import * as React from 'react';
import {BaseTooltip} from './tooltip';
import Inline from './inline';
import Stack from './stack';
import {Text2, Text3} from './text';
import * as styles from './popover.css';
import {vars as skinVars} from './skins/skin-contract.css';
import {iconContainerSize} from './icon-button.css';
import {useTheme} from './hooks';
import {isIos} from './utils/platform';

import type {TrackingEvent, DataAttributes} from './utils/types';

type Position = 'top' | 'bottom' | 'left' | 'right';

type Props = {
    description?: string;
    /** Use a single focusable control, such as a Mística button, Touchable or a native button. */
    target: React.ReactNode;
    targetStyle?: React.CSSProperties;
    title?: string;
    /** Accessible name of the dialog when it has no visible title. */
    'aria-label'?: string;
    asset?: React.ReactNode;
    /** Handle dismissal requests when controlling the open state. */
    onClose?: () => void;
    closeButtonLabel?: string;
    position?: Position;
    alignment?: 'start' | 'middle' | 'end';
    width?: number;
    trackingEvent?: TrackingEvent | ReadonlyArray<TrackingEvent>;
    trackEvent?: boolean;
    open?: boolean;
    children?: React.ReactNode;
    slot?: React.ReactNode;
    dataAttributes?: DataAttributes;
};

const FocusableTitle = ({children, ...props}: React.ComponentPropsWithoutRef<'h2'>) => (
    <h2 {...props} tabIndex={-1}>
        {children}
    </h2>
);

const Popover = ({
    open,
    slot,
    children,
    onClose,
    closeButtonLabel,
    dataAttributes,
    trackingEvent,
    trackEvent,
    title,
    description,
    asset,
    'aria-label': ariaLabel,
    ...props
}: Props): JSX.Element => {
    const {platformOverrides} = useTheme();
    const titleId = React.useId();
    const hasTitle = !!title?.trim();
    /*
     * The title names the dialog. VoiceOver on macOS reads the name of the dialog when the focus enters it and
     * then the focused content, so the dialog takes the focus and the title leaves the accessibility tree.
     * VoiceOver on iOS reads only the focused element, so there the title stays visible to it and takes the
     * focus.
     */
    const focusTitle = hasTitle && isIos(platformOverrides);

    return (
        <BaseTooltip
            content={
                <div className={styles.content}>
                    {(title || description || asset) && (
                        <div
                            style={{
                                paddingRight: `calc((${iconContainerSize.small} - 8px)`,
                            }}
                        >
                            <Inline space={16}>
                                {asset}
                                <Stack space={4}>
                                    {title && (
                                        <Text3
                                            id={titleId}
                                            regular
                                            as={focusTitle ? FocusableTitle : 'h2'}
                                            aria-hidden={focusTitle ? undefined : true}
                                        >
                                            {title}
                                        </Text3>
                                    )}
                                    {description && (
                                        <Text2 regular color={skinVars.colors.textSecondary}>
                                            {description}
                                        </Text2>
                                    )}
                                </Stack>
                            </Inline>
                        </div>
                    )}

                    {slot ?? children}
                </div>
            }
            centerContent={false}
            open={open}
            popover={{
                labelledBy: hasTitle ? titleId : undefined,
                label: hasTitle ? undefined : ariaLabel?.trim() || description?.trim(),
                initialFocusId: focusTitle ? titleId : undefined,
            }}
            delay={false}
            onClose={onClose}
            closeButtonLabel={closeButtonLabel}
            trackingEvent={trackingEvent}
            trackEvent={trackEvent}
            dataAttributes={{testid: 'Popover', ...dataAttributes}}
            {...props}
        />
    );
};

export default Popover;
