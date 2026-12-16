import * as React from 'react';
import {
    Tooltip,
    Placeholder,
    ResponsiveLayout,
    Touchable,
    ButtonPrimary,
    TextField,
    Stack,
    Checkbox,
    Switch,
    RadioButton,
    RadioGroup,
    Select,
} from '..';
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

type AccessibleTargetArgs = {
    targetType:
        | 'native button'
        | 'Mistica button'
        | 'TextField'
        | 'custom input'
        | 'Checkbox'
        | 'Switch'
        | 'RadioButton'
        | 'native Select'
        | 'custom Select';
    description: string;
    helperText: string;
    error: boolean;
    delay: boolean;
    fullWidth: boolean;
    disableAccessibleDescription: boolean;
};

export const AccessibleTargets: StoryComponent<AccessibleTargetArgs> = ({
    targetType,
    description,
    helperText,
    error,
    delay,
    fullWidth,
    disableAccessibleDescription,
}) => {
    const target = {
        'native button': <button aria-describedby="existing-description">Action</button>,
        'Mistica button': (
            <ButtonPrimary onPress={() => {}} aria-describedby="existing-description">
                Action
            </ButtonPrimary>
        ),
        TextField: (
            <TextField name="name" label="Name" helperText={helperText} error={error} fullWidth={fullWidth} />
        ),
        Checkbox: <Checkbox name="choice">Choice</Checkbox>,
        Switch: <Switch name="choice">Choice</Switch>,
        RadioButton: (
            <RadioGroup name="choice">
                <RadioButton value="choice">Choice</RadioButton>
            </RadioGroup>
        ),
        'native Select': (
            <Select
                name="choice"
                label="Choice"
                native
                fullWidth={fullWidth}
                options={[{value: 'one', text: 'One'}]}
            />
        ),
        'custom Select': (
            <Select
                name="choice"
                label="Choice"
                fullWidth={fullWidth}
                options={[{value: 'one', text: 'One'}]}
            />
        ),
        'custom input': (targetProps: Pick<React.AriaAttributes, 'aria-describedby'>) => (
            <div>
                <label htmlFor="custom-input">Custom input</label>
                <input
                    id="custom-input"
                    aria-describedby={`existing-description ${targetProps['aria-describedby']}`}
                />
            </div>
        ),
    }[targetType];

    return (
        <Stack space={16}>
            <p id="existing-description">Existing description</p>
            <Tooltip
                target={target}
                description={description}
                delay={delay}
                disableAccessibleDescription={disableAccessibleDescription}
            />
            <ButtonPrimary onPress={() => {}}>Next control</ButtonPrimary>
        </Stack>
    );
};

AccessibleTargets.args = {
    targetType: 'Mistica button',
    description: 'Tooltip description',
    helperText: 'Helper text',
    error: false,
    delay: true,
    fullWidth: false,
    disableAccessibleDescription: false,
};
AccessibleTargets.argTypes = {
    targetType: {
        options: [
            'native button',
            'Mistica button',
            'TextField',
            'custom input',
            'Checkbox',
            'Switch',
            'RadioButton',
            'native Select',
            'custom Select',
        ],
        control: {type: 'select'},
    },
    description: {control: {type: 'text'}},
    helperText: {control: {type: 'text'}},
    error: {control: {type: 'boolean'}},
    delay: {control: {type: 'boolean'}},
    fullWidth: {control: {type: 'boolean'}},
    disableAccessibleDescription: {control: {type: 'boolean'}},
};

export const RemovableTarget: StoryComponent<{open: boolean}> = ({open}) => {
    const [showTarget, setShowTarget] = React.useState(true);

    return (
        <Stack space={64}>
            <Tooltip
                open={open}
                target={showTarget && <button>Removable target</button>}
                description="Target description"
                delay={false}
            />
            <ButtonPrimary onPress={() => setShowTarget(!showTarget)}>Toggle target</ButtonPrimary>
        </Stack>
    );
};

RemovableTarget.args = {open: false};
RemovableTarget.argTypes = {open: {control: {type: 'boolean'}}};
