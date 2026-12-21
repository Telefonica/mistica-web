import * as React from 'react';
import {Tooltip, Placeholder, ResponsiveLayout, Touchable} from '..';
import IconShopRegular from '@telefonica/mistica-icons/icon-shop-regular';

import type {Variant} from '../theme-variant-context';

export default {
    title: 'Components/Tooltip',
    argTypes: {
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
        variantOutside: {
            options: ['default', 'brand', 'negative', 'alternative'],
            control: {type: 'select'},
        },
    },
    parameters: {fullScreen: true},
};

type Args = {
    targetHorizontalPosition: 'left' | 'center' | 'right';
    targetVerticalPosition: 'top' | 'center' | 'bottom';
    position: 'default' | 'top' | 'bottom' | 'left' | 'right';
    alignment: 'default' | 'start' | 'middle' | 'end';
    title: string;
    description: string;
    slot: boolean;
    delay: boolean;
    variantOutside: Variant;
};

export const Default: StoryComponent<Args> = ({
    targetHorizontalPosition,
    targetVerticalPosition,
    position,
    alignment,
    title,
    description,
    slot,
    delay,
    variantOutside,
}) => {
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
                <Tooltip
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
                                aria-label="Tooltip target"
                            >
                                <IconShopRegular style={{display: 'block'}} />
                            </Touchable>
                        </div>
                    }
                    title={title}
                    delay={delay}
                    description={description}
                    slot={slot ? <Placeholder /> : undefined}
                />
            </div>
        </ResponsiveLayout>
    );
};

Default.storyName = 'Tooltip';

Default.args = {
    targetHorizontalPosition: 'center',
    targetVerticalPosition: 'center',
    position: 'default',
    alignment: 'default',
    title: 'Title',
    description: 'A description',
    slot: false,
    delay: false,
    variantOutside: 'default',
};

export const MultipleTargets: StoryComponent = () => (
    <ResponsiveLayout>
        <div style={{display: 'flex', gap: 200, padding: 100}}>
            <Tooltip
                target={<button>Target A</button>}
                description="Description A"
                position="bottom"
                delay={false}
            />
            <Tooltip
                target={<button>Target B</button>}
                description="Description B"
                position="bottom"
                delay={false}
            />
            <Tooltip
                target={<input aria-label="Text target" />}
                description="Text description"
                position="bottom"
                delay={false}
            />
        </div>
    </ResponsiveLayout>
);

MultipleTargets.storyName = 'Tooltip with multiple targets';
