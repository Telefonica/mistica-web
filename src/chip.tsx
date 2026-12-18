'use client';
import * as React from 'react';
import classnames from 'classnames';
import {useTheme} from './hooks';
import Badge from './badge';
import Box from './box';
import Text, {getTextSizesWithWeight} from './text';
import IconCloseRegular from '@telefonica/mistica-icons/icon-close-regular';
import {pxToRem} from './utils/css';
import * as styles from './chip.css';
import {vars} from './skins/skin-contract.css';
import {useThemeVariant} from './theme-variant-context';
import Touchable, {BaseTouchable} from './touchable';
import * as tokens from './text-tokens';
import {getPrefixedDataAttributes} from './utils/dom';
import {useDefaultTracking} from './utils/analytics';

import type {TouchableComponentProps} from './touchable';
import type {ExclusifyUnion} from './utils/utility-types';
import type {DataAttributes, IconProps, TrackingEvent} from './utils/types';

interface SimpleChipProps {
    children: string;
    Icon?: (props: IconProps) => JSX.Element;
    id?: string;
    dataAttributes?: DataAttributes;
    badge?: boolean | number;
    small?: boolean;
    trackEvent?: boolean;
}

interface ClosableChipProps extends SimpleChipProps {
    onClose: () => void;
    closeButtonLabel?: string;
    trackingEvent?: TrackingEvent | ReadonlyArray<TrackingEvent>;
}

interface ToggleChipProps extends SimpleChipProps {
    active: boolean;
}

interface ToggleChipProps extends SimpleChipProps {
    active: boolean;
}

type ClickableChipProps = TouchableComponentProps<SimpleChipProps & {active?: boolean}>;

type ChipProps = ExclusifyUnion<ClosableChipProps | ToggleChipProps | ClickableChipProps>;

const Chip = (props: ChipProps): JSX.Element => {
    const {Icon, children, id, dataAttributes, badge, active, onClose, closeButtonLabel} = props;
    const {texts, textPresets, t} = useTheme();
    const getDefaultTrackingEvent = useDefaultTracking();
    const themeVariant = useThemeVariant();
    const isOverAlternative = themeVariant === 'alternative';
    const isOverBrand = themeVariant === 'brand' || themeVariant === 'media' || themeVariant === 'negative';

    const isTouchable = props.href || props.onPress || props.to;
    const isInteractive = active !== undefined || isTouchable;

    const body = (
        <>
            {Icon && (
                <div
                    className={
                        active
                            ? isTouchable
                                ? isOverBrand
                                    ? styles.iconNavigationOverBrand
                                    : styles.iconNavigation
                                : styles.iconActive
                            : styles.icon
                    }
                >
                    <Icon color="currentColor" size={pxToRem(20)} />
                </div>
            )}
            <Box className={styles.label} paddingRight={badge ? 8 : 0 || onClose ? 4 : 0}>
                <Text
                    as="div"
                    id={id}
                    {...getTextSizesWithWeight({
                        textPreset: props.small ? textPresets.chipLabelSmall : textPresets.chipLabel,
                    })}
                    color="currentColor"
                >
                    {children}
                </Text>
            </Box>
        </>
    );

    const chipDataAttributes = {testid: 'Chip', ...dataAttributes};

    if (onClose) {
        return (
            <div
                className={classnames(
                    isOverAlternative ? styles.chipVariants.overAlternative : styles.chipVariants.default,
                    styles.chipWrapper,
                    Icon
                        ? props.small
                            ? styles.leftPadding.withIconSmall
                            : styles.leftPadding.withIcon
                        : props.small
                          ? styles.leftPadding.small
                          : styles.leftPadding.default,
                    props.small ? styles.rightPadding.withIconSmall : styles.rightPadding.withIcon,
                    {[styles.containerSmall]: props.small}
                )}
                {...getPrefixedDataAttributes(chipDataAttributes)}
            >
                {body}
                <Touchable
                    trackingEvent={
                        props.trackingEvent ??
                        getDefaultTrackingEvent({
                            componentType: 'icon',
                            componentCopy:
                                closeButtonLabel || texts.closeButtonLabel || t(tokens.closeButtonLabel),
                            trackEvent: props.trackEvent,
                        }) ??
                        []
                    }
                    style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        flexShrink: 0,
                        width: pxToRem(24),
                        height: pxToRem(24),
                    }}
                    aria-label={closeButtonLabel || texts.closeButtonLabel || t(tokens.closeButtonLabel)}
                    onPress={() => onClose()}
                >
                    <IconCloseRegular size={pxToRem(16)} color={vars.colors.neutralMedium} />
                </Touchable>
            </div>
        );
    }

    const renderBadge = () => {
        if (!badge) {
            return null;
        }
        return badge === true ? <Badge /> : <Badge value={badge} />;
    };

    const renderContent = (dataAttributes?: DataAttributes) => (
        <div
            className={classnames(
                isTouchable ? styles.minimumInteractiveArea : undefined,
                styles.chipVariants[
                    active
                        ? isTouchable
                            ? isOverBrand
                                ? 'navigationActiveOverBrand'
                                : 'navigationActive'
                            : 'active'
                        : isOverAlternative
                          ? 'overAlternative'
                          : 'default'
                ],

                isTouchable ? styles.wrappedContent : styles.chipWrapper,
                {
                    [styles.interactive]: isInteractive,
                    [styles.containerSmall]: props.small,
                },
                Icon
                    ? props.small
                        ? styles.leftPadding.withIconSmall
                        : styles.leftPadding.withIcon
                    : props.small
                      ? styles.leftPadding.small
                      : styles.leftPadding.default,
                badge
                    ? props.small
                        ? styles.rightPadding.withIconSmall
                        : styles.rightPadding.withIcon
                    : props.small
                      ? styles.rightPadding.small
                      : styles.rightPadding.default
            )}
            {...getPrefixedDataAttributes(dataAttributes)}
        >
            {isInteractive && <div className={styles.interactiveChipOverlay} />}
            {body}
            {renderBadge()}
        </div>
    );

    if (isTouchable) {
        return (
            <BaseTouchable
                {...props}
                trackingEvent={
                    props.trackingEvent ??
                    getDefaultTrackingEvent({
                        componentType: 'chip',
                        componentCopy: children,
                        trackEvent: props.trackEvent,
                    })
                }
                className={classnames(styles.chipWrapper, styles.button)}
                dataAttributes={chipDataAttributes}
            >
                {renderContent()}
            </BaseTouchable>
        );
    }

    return renderContent(chipDataAttributes);
};

export default Chip;
