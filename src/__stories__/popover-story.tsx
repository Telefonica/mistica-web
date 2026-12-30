import * as React from 'react';
import {Popover, skinVars, Circle, Placeholder, ResponsiveLayout, Touchable} from '..';
import IconMobileDeviceRegular from '@telefonica/mistica-icons/icon-mobile-device-regular';
import IconShopRegular from '@telefonica/mistica-icons/icon-shop-regular';
import avatarImg from './images/avatar.jpg';

import type {Variant} from '../theme-variant-context';

export default {
    title: 'Components/Popover',
    parameters: {fullScreen: true},
};

type PopoverArgs = {
    trackEvent?: boolean;
    asset: 'icon' | 'image' | 'none';
    position: 'default' | 'top' | 'bottom' | 'left' | 'right';
    alignment: 'default' | 'start' | 'middle' | 'end';
    title: string;
    description: string;
    'aria-label': string;
    slot: boolean;
    targetHorizontalPosition: 'left' | 'center' | 'right';
    targetVerticalPosition: 'top' | 'center' | 'bottom';
    variantOutside: Variant;
};

export const Default: StoryComponent<PopoverArgs> = ({
    trackEvent,
    asset,
    position,
    alignment,
    title,
    description,
    'aria-label': ariaLabel,
    slot,
    targetHorizontalPosition,
    targetVerticalPosition,
    variantOutside,
}) => {
    let icon;
    if (asset === 'icon') {
        icon = (
            <Circle size={40} backgroundColor={skinVars.colors.brandLow}>
                <IconMobileDeviceRegular color={skinVars.colors.brand} />
            </Circle>
        );
    } else if (asset === 'image') {
        icon = <Circle size={40} backgroundImage={avatarImg} />;
    }

    let left,
        right,
        top,
        bottom,
        translateX = '0',
        translateY = '0';

    switch (targetHorizontalPosition) {
        case 'left':
            left = '0';
            break;
        case 'right':
            right = '0';
            break;
        case 'center':
            left = '50%';
            translateX = '-50%';
            break;
        default:
    }

    switch (targetVerticalPosition) {
        case 'top':
            top = '0';
            break;
        case 'bottom':
            bottom = '0';
            break;
        case 'center':
            top = '50%';
            translateY = '-50%';
            break;
        default:
    }

    return (
        <ResponsiveLayout fullWidth variant={variantOutside}>
            <div style={{width: '100vw', height: '100vh'}}>
                <Popover
                    trackEvent={trackEvent}
                    asset={icon}
                    position={position === 'default' ? undefined : position}
                    alignment={alignment === 'default' ? undefined : alignment}
                    target={
                        <div
                            style={{
                                position: 'absolute',
                                left,
                                right,
                                top,
                                bottom,
                                transform: `translate(${translateX}, ${translateY})`,
                            }}
                        >
                            <Touchable
                                onPress={() => {}}
                                dataAttributes={{testid: 'target'}}
                                aria-label="Popover target"
                            >
                                <IconShopRegular style={{display: 'block'}} />
                            </Touchable>
                        </div>
                    }
                    title={title}
                    aria-label={ariaLabel || undefined}
                    description={description}
                    slot={slot ? <Placeholder /> : undefined}
                />
            </div>
        </ResponsiveLayout>
    );
};

Default.args = {
    trackEvent: undefined,
    targetHorizontalPosition: 'center',
    targetVerticalPosition: 'center',
    position: 'default',
    alignment: 'default',
    title: 'Title',
    description: 'A description',
    'aria-label': '',
    slot: false,
    variantOutside: 'default',
    asset: 'icon',
} as const;

Default.argTypes = {
    'aria-label': {control: 'text', description: 'Accessible name when the popover has no title.'},
    trackEvent: {options: [undefined, true, false], control: {type: 'select'}},
    targetHorizontalPosition: {
        options: ['left', 'center', 'right'],
        control: {type: 'select'},
    },
    targetVerticalPosition: {
        options: ['top', 'center', 'bottom'],
        control: {type: 'select'},
    },
    alignment: {
        options: ['default', 'start', 'middle', 'end'],
        control: {type: 'select'},
    },
    position: {
        options: ['default', 'top', 'bottom', 'left', 'right'],
        control: {type: 'select'},
    },
    asset: {
        options: ['icon', 'image', 'none'],
        control: {type: 'select'},
    },
    variantOutside: {
        options: ['default', 'brand', 'negative', 'alternative'],
        control: {type: 'select'},
    },
};

Default.storyName = 'Popover';
