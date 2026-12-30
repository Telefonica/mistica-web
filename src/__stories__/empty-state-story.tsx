import * as React from 'react';
import {EmptyState, ButtonPrimary, skinVars, ButtonLink, Image, ResponsiveLayout} from '..';
import IconBoxLight from '@telefonica/mistica-icons/icon-box-light';
import avatars4Img from './images/avatars4.png';
import emptyStateImg from './images/empty-state.png';

import type {Variant} from '../theme-variant-context';

export default {
    title: 'Patterns/Empty states/EmptyState',
    parameters: {
        fullScreen: true,
    },
    argTypes: {
        actions: {
            options: ['button and link', 'button', 'link', 'none'],
            control: {type: 'select'},
        },
        variantOutside: {
            options: ['default', 'brand', 'negative', 'alternative'],
            control: {type: 'select'},
        },
    },
    args: {
        actions: 'button and link',
        variantOutside: 'default',
    },
};

type Args = {
    actions: 'button and link' | 'button' | 'link' | 'none';
    variantOutside: Variant;
};

export const WithImage: StoryComponent<Args> = ({actions, variantOutside}) => (
    <ResponsiveLayout fullWidth variant={variantOutside}>
        <div data-testid="empty-state-with-image">
            <EmptyState
                largeImageUrl={emptyStateImg}
                title="Your cart is empty"
                description="Check our marketplaces and find something for you. Check our marketplaces and find something"
                button={
                    actions.includes('button') ? (
                        <ButtonPrimary onPress={() => {}}>Explore marketplace</ButtonPrimary>
                    ) : undefined
                }
                buttonLink={
                    actions.includes('link') ? (
                        <ButtonLink onPress={() => {}}>More info</ButtonLink>
                    ) : undefined
                }
            />
        </div>
    </ResponsiveLayout>
);
WithImage.storyName = 'With image';
WithImage.args = {actions: 'button and link', variantOutside: 'default'};

type WithIconArgs = Args & {asset: string};

export const WithIcon: StoryComponent<WithIconArgs> = ({actions, asset, variantOutside}) => {
    let assetProps;
    if (asset === 'Icon') {
        assetProps = {
            asset: <IconBoxLight size="100%" color={skinVars.colors.brand} />,
        };
    } else if (asset === 'Image') {
        assetProps = {
            asset: <Image src={avatars4Img} />,
        };
    } else {
        assetProps = {
            asset: <img src={avatars4Img} width="100%" />,
        };
    }

    return (
        <ResponsiveLayout fullWidth variant={variantOutside}>
            <div data-testid="empty-state-with-icon">
                <EmptyState
                    {...assetProps}
                    title="Your cart is empty"
                    description="Check our marketplaces and find something for you. Check our marketplaces and find something"
                    button={
                        actions.includes('button') ? (
                            <ButtonPrimary onPress={() => {}}>Explore marketplace</ButtonPrimary>
                        ) : undefined
                    }
                    buttonLink={
                        actions.includes('link') ? (
                            <ButtonLink onPress={() => {}}>More info</ButtonLink>
                        ) : undefined
                    }
                />
            </div>
        </ResponsiveLayout>
    );
};
WithIcon.storyName = 'With icon';
WithIcon.argTypes = {
    asset: {
        options: ['Icon', 'Image', 'img'],
        control: {type: 'select'},
    },
};
WithIcon.args = {
    asset: 'Icon',
    actions: 'button and link',
    variantOutside: 'default',
};

export const WithSmallImage: StoryComponent<Args> = ({actions, variantOutside}) => (
    <ResponsiveLayout fullWidth variant={variantOutside}>
        <div data-testid="empty-state-with-small-image">
            <EmptyState
                imageUrl={avatars4Img}
                title="Your cart is empty"
                description="Check our marketplaces and find something for you. Check our marketplaces and find something"
                button={
                    actions.includes('button') ? (
                        <ButtonPrimary onPress={() => {}}>Explore marketplace</ButtonPrimary>
                    ) : undefined
                }
                buttonLink={
                    actions.includes('link') ? (
                        <ButtonLink onPress={() => {}}>More info</ButtonLink>
                    ) : undefined
                }
            />
        </div>
    </ResponsiveLayout>
);
WithSmallImage.storyName = 'With small image';
