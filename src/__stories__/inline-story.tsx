import {capitalize} from 'lodash';
import * as React from 'react';
import {Inline, Text2, skinVars, Tag, Avatar} from '..';
import {Placeholder} from '../placeholder';
import avatarImg from './images/avatar.jpg';

export default {
    title: 'Layout/Inline',
};

const Row = ({
    children,
    padding = 0,
    align,
    fullWidth,
}: {
    children?: React.ReactNode;
    padding?: number;
    align?: string;
    fullWidth?: boolean;
}) => {
    return children ? (
        <div
            style={{
                boxSizing: 'border-box',
                border: `1px solid ${skinVars.colors.error}`,
                padding,
                height: align === 'stretch' ? '100%' : 'auto',
                display: 'flex',
                alignItems: 'center',
                width: fullWidth ? '100%' : undefined,
            }}
        >
            <Text2 regular>{children}</Text2>
        </div>
    ) : null;
};

const Null = () => null;
const ComponentThatReturnsNullComponent = () => <Null />;

const spaceOptions = [
    'between',
    'around',
    'evenly',
    '0px',
    '2px',
    '4px',
    '8px',
    '12px',
    '16px',
    '24px',
    '32px',
    '40px',
    '48px',
    '56px',
    '64px',
];

const justifyContentOptions = [
    'start',
    'end',
    'center',
    'space-between',
    'space-around',
    'space-evenly',
] as const;

const alignOptions = ['flex-start', 'flex-end', 'center', 'baseline', 'stretch'] as const;

type DefaultArgs = Pick<React.ComponentProps<typeof Inline>, 'justifyContent' | 'fullWidth' | 'wrap'> & {
    space: (typeof spaceOptions)[number];
    align: (typeof alignOptions)[number];
};

export const Default: StoryComponent<DefaultArgs> = ({space, align, justifyContent, fullWidth, wrap}) => {
    return (
        <div data-testid="story">
            <Placeholder />
            <Inline
                space={(space.endsWith('px') ? parseInt(space) : space) as never}
                alignItems={align}
                justifyContent={justifyContent}
                fullWidth={fullWidth}
                wrap={wrap}
            >
                <ComponentThatReturnsNullComponent />
                <Row padding={6} align={align}>
                    One
                </Row>
                {null}
                {false}
                <Row padding={16} align={align}>
                    Two
                </Row>
                <Row />
                <Row />
                <Row padding={32} align={align}>
                    Three
                </Row>
                <ComponentThatReturnsNullComponent />
            </Inline>
            <Placeholder />
        </div>
    );
};

Default.argTypes = {
    justifyContent: {
        options: [undefined, ...justifyContentOptions],
        control: {type: 'select'},
    },
    fullWidth: {
        control: {type: 'boolean'},
    },
    wrap: {
        control: {type: 'boolean'},
    },
    space: {
        options: spaceOptions,
        description: 'String values are deprecated. Use numeric space with justifyContent instead.',
        control: {
            type: 'select',
            labels: {
                between: 'between (deprecated)',
                around: 'around (deprecated)',
                evenly: 'evenly (deprecated)',
            },
        },
    },
    align: {
        options: alignOptions,
        control: {type: 'select'},
    },
};

Default.args = {
    justifyContent: undefined,
    fullWidth: false,
    wrap: false,
    space: '16px',
    align: 'center',
};

Default.storyName = 'Inline';

type Args = {
    justifyContent: React.ComponentProps<typeof Inline>['justifyContent'];
    space: React.ComponentProps<typeof Inline>['space'];
    verticalSpace: React.ComponentProps<typeof Inline>['verticalSpace'];
    numItems: number;
};

export const Wrap: StoryComponent<Args> = ({space, verticalSpace, numItems, justifyContent}) => {
    const tagTypes = ['active', 'inactive', 'success', 'warning', 'error', 'promo', 'info'] as const;
    return (
        <Inline space={space} verticalSpace={verticalSpace} justifyContent={justifyContent} wrap>
            {Array.from({length: numItems}, (_, i) => {
                const type = tagTypes[i % tagTypes.length];
                return (
                    <Tag type={type} key={i}>
                        {capitalize(type)}
                    </Tag>
                );
            })}
        </Inline>
    );
};

Wrap.args = {
    justifyContent: undefined,
    space: 8,
    verticalSpace: 8,
    numItems: 50,
};

Wrap.argTypes = {
    justifyContent: {
        options: [undefined, ...justifyContentOptions],
        control: {type: 'select'},
    },
    space: {
        options: [0, 2, 4, 8, 12, 16, 24, 32, 40, 48, 56, 64],
        control: {type: 'select'},
    },
    verticalSpace: {
        options: [0, 2, 4, 8, 12, 16, 24, 32, 40, 48, 56, 64],
        control: {type: 'select'},
    },
};

Wrap.storyName = 'Inline wrap';

export const NegativeSpace: StoryComponent = () => {
    return (
        <Inline space={-16}>
            {Array.from({length: 8}, (_, i) => (
                <Avatar key={i} size={64} src={avatarImg} aria-label={`Avatar ${i + 1}`} />
            ))}
        </Inline>
    );
};

NegativeSpace.storyName = 'Inline with negative space';

export const Expand: StoryComponent = () => {
    return (
        <div data-testid="story" style={{width: 600}}>
            <Inline fullWidth space={16} alignItems="center" expand={0}>
                <Row padding={16} fullWidth>
                    Grow item
                </Row>
                <Row padding={16}>Fixed item</Row>
                <Row padding={16}>Fixed item</Row>
            </Inline>
        </div>
    );
};

Expand.storyName = 'Inline with expand';
