import * as React from 'react';
import {Callout, ButtonPrimary, ButtonLink, ResponsiveLayout, Box, ButtonSecondary} from '..';
import IconBoxLight from '@telefonica/mistica-icons/icon-box-light';

import type {Variant} from '../theme-variant-context';

export default {
    title: 'Components/Callout',
    argTypes: {
        actions: {
            options: ['none', 'button', 'link', 'button and secondary', 'button and link'],
            control: {type: 'select'},
        },
        variantOutside: {
            options: ['default', 'brand', 'negative', 'alternative'],
            control: {type: 'select'},
        },
        variant: {
            options: ['default', 'brand'],
            control: {type: 'select'},
        },
    },
    parameters: {fullScreen: true},
};

type Args = {
    title: string;
    description: string;
    small: boolean;
    actions: string;
    asset: boolean;
    closable: boolean;
    variantOutside: Variant;
    variant: 'default' | 'brand';
    ariaLabel: string;
    closeButtonLabel: string;
};

export const Default: StoryComponent<Args> = ({
    title,
    description,
    small,
    asset,
    actions,
    closable,
    variantOutside,
    variant,
    ariaLabel,
    closeButtonLabel,
}) => {
    const button = actions.includes('button') ? (
        <ButtonPrimary small onPress={() => {}}>
            Action
        </ButtonPrimary>
    ) : undefined;

    const buttonLink = actions.includes('link') ? (
        <ButtonLink small href="#">
            Link
        </ButtonLink>
    ) : undefined;

    const secondaryButton = actions.includes('secondary') ? (
        <ButtonSecondary small onPress={() => {}}>
            Secondary Action
        </ButtonSecondary>
    ) : undefined;

    return (
        <ResponsiveLayout variant={variantOutside}>
            <Box paddingY={24}>
                <Callout
                    variant={variant}
                    asset={asset ? <IconBoxLight /> : undefined}
                    onClose={closable ? () => {} : undefined}
                    closeButtonLabel={closeButtonLabel || undefined}
                    title={title}
                    description={description}
                    small={small}
                    button={button}
                    secondaryButton={secondaryButton}
                    buttonLink={buttonLink}
                    aria-label={ariaLabel || undefined}
                />
            </Box>
        </ResponsiveLayout>
    );
};

Default.storyName = 'Callout';
Default.parameters = {fullScreen: true};
Default.args = {
    title: 'Some title',
    description: 'This is a description for the callout',
    actions: 'button and link',
    small: false,
    asset: true,
    closable: true,
    variantOutside: 'default',
    variant: 'default',
    ariaLabel: '',
    closeButtonLabel: '',
};
