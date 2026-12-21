// https://www.figma.com/design/NfM16IJ4ffPVEdiFbtU0Lu/%F0%9F%94%B8-Drawer-Specs?node-id=10-5397&t=58YG59t526tkk7dP-1
'use client';
import * as React from 'react';
import Stack from './stack';
import {getTextSizesWithWeight, Text3, Text4, Text} from './text';
import {vars} from './skins/skin-contract.css';
import {IconButton} from './icon-button';
import IconCloseRegular from '@telefonica/mistica-icons/icon-close-regular';
import * as styles from './drawer.css';
import classnames from 'classnames';
import {Portal} from './portal';
import {useIsInViewport, useScreenSize, useTheme} from './hooks';
import FocusTrap from './focus-trap';
import {useSetModalStateEffect} from './modal-context-provider';
import ButtonLayout from './button-layout';
import {ButtonLink, ButtonPrimary, ButtonSecondary} from './button';
import Divider from './divider';
import {getPrefixedDataAttributes} from './utils/dom';
import * as tokens from './text-tokens';
import Form from './form';

import type {FormProps} from './form';
import type {DataAttributes, HeadingType, TrackingEvent} from './utils/types';

type DrawerFormProps = Omit<FormProps, 'children'>;

/**
 * Renders divider or a div with transparent border to avoid the small but noticeable layout shift on scroll
 */
const MaybeDivider = ({show}: {show: boolean}) =>
    show ? <Divider /> : <div style={{borderBottom: '1px solid transparent'}} />;

type DrawerLayoutProps = {
    width?: number;
    children: React.ReactNode;
    onClose: () => void;
    onDismiss?: () => void;
    form?: DrawerFormProps;
};

type DrawerPropsRef = {
    close: () => Promise<void>;
    dismiss: () => Promise<void>;
};

const DrawerLayout = React.forwardRef<DrawerPropsRef, DrawerLayoutProps>(
    ({width, children, onClose, onDismiss, form}, ref) => {
        useSetModalStateEffect();
        const {isMobile} = useScreenSize();
        const [isOpen, setIsOpen] = React.useState(false);
        const widthStyle = isMobile ? 'auto' : width;

        const open = React.useCallback((node: HTMLDivElement) => {
            if (node) {
                // small delay to allow the Portal to be mounted
                setTimeout(() => {
                    setIsOpen(true);
                }, 50);
            }
        }, []);

        const close = React.useCallback(() => {
            setIsOpen(false);
            return new Promise((resolve) => {
                setTimeout(resolve, styles.ANIMATION_DURATION_MS);
            }).then(onClose);
        }, [onClose]);

        const dismiss = React.useCallback(() => {
            return close().then(() => onDismiss?.());
        }, [onDismiss, close]);

        React.useImperativeHandle(ref, () => ({close, dismiss}));

        React.useEffect(() => {
            const handleKeyDown = (event: KeyboardEvent) => {
                if (event.key === 'Escape') {
                    dismiss();
                }
            };
            document.addEventListener('keydown', handleKeyDown);
            return () => {
                document.removeEventListener('keydown', handleKeyDown);
            };
        }, [dismiss]);

        const content = (
            <div
                data-testid="drawerLayout"
                ref={open}
                style={{width: widthStyle}}
                className={classnames(styles.container, isOpen ? styles.open : styles.closed)}
            >
                {children}
            </div>
        );

        return (
            <Portal>
                <FocusTrap>
                    {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
                    <div
                        data-testid="drawerOverlay"
                        onClick={onDismiss ? dismiss : undefined}
                        className={classnames(
                            styles.overlay,
                            isOpen ? styles.overlayOpen : styles.overlayClosed
                        )}
                    />
                    {form ? (
                        <Form
                            {...form}
                            onSubmit={async (...args) => Promise.resolve(form.onSubmit(...args)).then(close)}
                        >
                            {content}
                        </Form>
                    ) : (
                        content
                    )}
                </FocusTrap>
            </Portal>
        );
    }
);

type ButtonProps = {
    text: string;
    trackingEvent?: TrackingEvent | ReadonlyArray<TrackingEvent>;
    trackEvent?: boolean;
    onPress?: () => unknown;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-description'?: string;
    'aria-describedby'?: string;
    'aria-current'?: React.AriaAttributes['aria-current'];
};

type DrawerProps = {
    title?: string;
    subtitle?: string;
    description?: string;
    titleAs?: HeadingType;
    dismissLabel?: string;
    /**
     * this handler is mandatory. You should unmount the Drawer component on close.
     */
    onClose: () => void;
    /**
     * set this handler to enable dismiss:
     * - touching "X"
     * - touching overlay
     * - pressing ESC
     */
    onDismiss?: () => void;
    children?: React.ReactNode;
    /**
     * width is ignored in mobile viewport
     */
    width?: number;
    /** if form is set, button onPress is ignored. Use form.onSubmit */
    button?: ButtonProps;
    secondaryButton?: ButtonProps;
    buttonLink?: ButtonProps;
    dataAttributes?: DataAttributes;
    form?: DrawerFormProps | undefined;
};

const Drawer = ({
    title,
    subtitle,
    description,
    titleAs = 'h2',
    dismissLabel,
    width,
    onClose,
    onDismiss,
    children,
    button,
    secondaryButton,
    buttonLink,
    dataAttributes,
    form,
}: DrawerProps): JSX.Element => {
    const layoutRef = React.useRef<DrawerPropsRef>(null);
    const hasActions = !!(button || secondaryButton || buttonLink);
    const [scrollableParentElement, setScrollableParentElement] = React.useState<HTMLElement | null>(null);
    const topScrollSignalRef = React.useRef<HTMLDivElement>(null);
    const bottomScrollSignalRef = React.useRef<HTMLDivElement>(null);
    const {t, texts, textPresets} = useTheme();

    const handleButtonPress = (pressHandlerFromProps?: () => unknown) => {
        layoutRef.current?.close().then(() => pressHandlerFromProps?.());
    };

    const showTitleDivider = !useIsInViewport(topScrollSignalRef, true, {
        root: scrollableParentElement,
    });

    const showButtonsDivider = !useIsInViewport(bottomScrollSignalRef, true, {
        rootMargin: '1px', // bottomScrollSignal div has 0px height so we need a 1px margin to trigger the intersection observer
        root: scrollableParentElement,
    });

    return (
        <DrawerLayout width={width} ref={layoutRef} onClose={onClose} onDismiss={onDismiss} form={form}>
            {/* todo https://github.com/Telefonica/mistica-web/issues/1886 name the dialog with the title */}
            <section
                role="dialog"
                aria-modal="true"
                className={styles.drawer}
                ref={setScrollableParentElement}
                {...getPrefixedDataAttributes({testid: 'Drawer', ...dataAttributes})}
            >
                {onDismiss && (
                    <div className={styles.closeButtonContainer}>
                        <IconButton
                            dataAttributes={{testid: 'dismissButton'}}
                            onPress={() => layoutRef.current?.dismiss()}
                            Icon={IconCloseRegular}
                            aria-label={dismissLabel || texts.modalClose || t(tokens.modalClose)}
                            type="neutral"
                            backgroundType="transparent"
                        />
                    </div>
                )}
                {title && (
                    <div className={classnames(styles.titleContainer, styles.horizontalPadding)}>
                        <Text
                            {...getTextSizesWithWeight({textPreset: textPresets.drawerTitle})}
                            as={titleAs}
                            dataAttributes={{testid: 'title'}}
                        >
                            {title}
                        </Text>
                    </div>
                )}
                <MaybeDivider show={showTitleDivider} />
                <div className={styles.scrollableSection}>
                    <div ref={topScrollSignalRef} />
                    <div className={styles.horizontalPadding}>
                        <Stack space={16}>
                            {subtitle && (
                                <Text4 regular dataAttributes={{testid: 'subtitle'}}>
                                    {subtitle}
                                </Text4>
                            )}
                            {description && (
                                <Text3
                                    regular
                                    color={vars.colors.textSecondary}
                                    dataAttributes={{testid: 'description'}}
                                >
                                    {description}
                                </Text3>
                            )}
                            {children}
                        </Stack>
                    </div>
                    {!hasActions && <div className={styles.bottomPadding} />}
                    <div ref={bottomScrollSignalRef} />
                </div>
                <MaybeDivider show={hasActions && showButtonsDivider} />
                {hasActions && (
                    <div className={styles.buttonsLayoutContainer}>
                        <ButtonLayout
                            primaryButton={
                                button &&
                                (form ? (
                                    <ButtonPrimary
                                        submit
                                        trackEvent={button.trackEvent}
                                        trackingEvent={button.trackingEvent}
                                        disabled={button.disabled}
                                    >
                                        {button.text}
                                    </ButtonPrimary>
                                ) : (
                                    <ButtonPrimary
                                        trackEvent={button.trackEvent}
                                        trackingEvent={button.trackingEvent}
                                        onPress={() => handleButtonPress(button.onPress)}
                                        disabled={button.disabled}
                                    >
                                        {button.text}
                                    </ButtonPrimary>
                                ))
                            }
                            secondaryButton={
                                secondaryButton && (
                                    <ButtonSecondary
                                        trackEvent={secondaryButton.trackEvent}
                                        trackingEvent={secondaryButton.trackingEvent}
                                        onPress={() => handleButtonPress(secondaryButton.onPress)}
                                        disabled={secondaryButton.disabled}
                                    >
                                        {secondaryButton.text}
                                    </ButtonSecondary>
                                )
                            }
                            link={
                                buttonLink && (
                                    <ButtonLink
                                        trackEvent={buttonLink.trackEvent}
                                        trackingEvent={buttonLink.trackingEvent}
                                        onPress={() => handleButtonPress(buttonLink.onPress)}
                                        bleedY
                                        disabled={buttonLink.disabled}
                                    >
                                        {buttonLink.text}
                                    </ButtonLink>
                                )
                            }
                        />
                    </div>
                )}
            </section>
        </DrawerLayout>
    );
};

export default Drawer;
