import * as React from 'react';
import {ButtonDanger, ButtonLink, ButtonPrimary, ButtonSecondary, Stack, Text2, skinVars} from '..';

export default {
    title: 'Private/Long text in buttons',
};

const handleOnPress = () => window.alert('pressed!');

type Args = {
    text: string;
    loadingText: string;
    small: boolean;
    showSpinner: boolean;
    width: number;
};

export const Default: StoryComponent<Args> = ({text, loadingText, small, showSpinner, width}) => {
    const href = 'https://example.com';

    return (
        <div data-testid="content" style={{width, border: `1px solid ${skinVars.colors.border}`}}>
            <Stack space={8}>
                <Text2 as="p" regular>
                    ButtonPrimary
                </Text2>
                <ButtonPrimary
                    onPress={handleOnPress}
                    small={small}
                    loadingText={loadingText}
                    showSpinner={showSpinner}
                >
                    {text}
                </ButtonPrimary>

                <Text2 as="p" regular>
                    ButtonSecondary
                </Text2>

                <ButtonSecondary
                    onPress={handleOnPress}
                    small={small}
                    loadingText={loadingText}
                    showSpinner={showSpinner}
                >
                    {text}
                </ButtonSecondary>

                <Text2 as="p" regular>
                    ButtonDanger
                </Text2>

                <ButtonDanger
                    onPress={handleOnPress}
                    small={small}
                    loadingText={loadingText}
                    showSpinner={showSpinner}
                >
                    {text}
                </ButtonDanger>

                <Text2 as="p" regular>
                    ButtonLink
                </Text2>
                <Text2 as="p" regular>
                    Button (onPress):
                </Text2>
                <ButtonLink
                    onPress={handleOnPress}
                    small={small}
                    loadingText={loadingText}
                    showSpinner={showSpinner}
                >
                    {text}
                </ButtonLink>
                <Text2 as="p" regular>
                    Link (href):
                </Text2>
                <ButtonLink href={href} small={small} loadingText={loadingText} showSpinner={showSpinner}>
                    {text}
                </ButtonLink>
            </Stack>
        </div>
    );
};

Default.storyName = 'Long text in buttons';
Default.args = {
    text: 'Long text example example',
    loadingText: 'Loading long text example',
    small: false,
    showSpinner: false,
    width: 160,
};
Default.argTypes = {
    width: {control: {type: 'number'}},
};
