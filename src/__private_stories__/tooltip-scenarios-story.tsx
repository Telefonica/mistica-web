import * as React from 'react';
import {
    Align,
    Box,
    ButtonPrimary,
    ButtonSecondary,
    Popover,
    Stack,
    Text3,
    Tooltip,
    Placeholder,
    Title3,
    Grid,
    GridItem,
    DataCard,
    Circle,
    useDialog,
} from '..';
import {vars} from '../skins/skin-contract.css';
import IconShopRegular from '@telefonica/mistica-icons/icon-shop-regular';
import IconAcademicRegular from '@telefonica/mistica-icons/icon-academic-regular';

export default {
    title: 'Private/Tooltip',
};

export const InsideFixedContainer: StoryComponent = () => {
    return (
        <Stack space={16}>
            <Stack space={8}>
                <Title3>Tooltip inside a fixed container with overflow hidden</Title3>
                <Text3 regular as="p">
                    If the container has fixed position and overflow hidden, the tooltip should be visible and
                    appear next to the target.
                </Text3>
            </Stack>
            <div
                style={{
                    position: 'fixed',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    top: '50%',
                    left: '50%',
                    width: 50,
                    height: 50,
                    border: '1px solid black',
                    overflow: 'hidden',
                }}
            >
                <Tooltip
                    target={
                        <div
                            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                            tabIndex={0}
                            data-testid="target"
                        >
                            <IconShopRegular style={{display: 'block'}} />
                        </div>
                    }
                    title="Title"
                    description="Description"
                    slot={<Placeholder />}
                />
            </div>
        </Stack>
    );
};

InsideFixedContainer.storyName = 'Inside fixed container';

export const MovingTarget: StoryComponent = () => {
    const [offsetX, setOffsetX] = React.useState(100);
    const [offsetY, setOffsetY] = React.useState(100);

    React.useEffect(() => {
        const intervalId = setInterval(() => {
            setOffsetX(Math.random() * 300);
            setOffsetY(Math.random() * 300);
        }, 3000);

        return () => clearInterval(intervalId);
    }, []);

    return (
        <Stack space={16}>
            <Stack space={8}>
                <Title3>Tooltip with moving target</Title3>
                <Text3 regular as="p">
                    The tooltip should follow the target position while it's open. Try focusing the target
                    with the keyboard to keep it open.
                </Text3>
            </Stack>
            <div
                style={{
                    width: 300,
                    height: 300,
                    padding: 24,
                    position: 'relative',
                    border: '1px solid black',
                }}
            >
                <Tooltip
                    target={
                        <div
                            style={{
                                position: 'absolute',
                                left: offsetX,
                                top: offsetY,
                                transition: 'all 1s',
                            }}
                            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                            tabIndex={0}
                        >
                            <IconShopRegular style={{display: 'block'}} />
                        </div>
                    }
                    title="Title"
                    description="This is long long long description"
                />
            </div>
        </Stack>
    );
};

MovingTarget.storyName = 'With moving target';

export const MultipleTooltips: StoryComponent = () => {
    return (
        <Stack space={16}>
            <Stack space={8}>
                <Title3>Interaction between multiple tooltips</Title3>
                <Text3 regular as="p">
                    There will always be at most one active tooltip. Try opening different tooltips with mouse
                    hover and keyboard focus.
                </Text3>
            </Stack>
            <Stack space={0}>
                {Array.from({length: 9}).map((_, index) => (
                    <div key={index} style={{width: 'fit-content'}}>
                        <Tooltip
                            target={
                                <div
                                    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                                    tabIndex={0}
                                    data-testid={`target-${index}`}
                                >
                                    <IconShopRegular style={{display: 'block'}} />
                                </div>
                            }
                            title="Title"
                            delay={false}
                            position="right"
                            description="Description"
                        />
                    </div>
                ))}
            </Stack>
        </Stack>
    );
};

MultipleTooltips.storyName = 'Multiple tooltips';

export const WithTargetStyles: StoryComponent = () => {
    return (
        <Stack space={16}>
            <Stack space={8}>
                <Title3>Tooltip with custom CSS styles for the target wrapper</Title3>
                <Text3 regular as="p">
                    Sometimes you may need to style the element that wraps the target content. You can use the
                    targetStyle prop for this.
                </Text3>
            </Stack>
            <Grid columns={2} gap={8}>
                <GridItem>
                    <Tooltip
                        targetStyle={{height: '100%'}}
                        position="bottom"
                        target={
                            <DataCard
                                size="snap"
                                dataAttributes={{testid: 'target-0'}}
                                asset={
                                    <Circle size={40} backgroundColor={vars.colors.brandLow}>
                                        <IconAcademicRegular color={vars.colors.brand} />
                                    </Circle>
                                }
                                description="Description description description description description description description description description description description description description description description description description description description description"
                                title="Title"
                            />
                        }
                        title="Title"
                        description="Description"
                    />
                </GridItem>
                <GridItem>
                    <Tooltip
                        targetStyle={{height: '100%'}}
                        position="bottom"
                        target={
                            <DataCard
                                size="snap"
                                dataAttributes={{testid: 'target-1'}}
                                asset={
                                    <Circle size={40} backgroundColor={vars.colors.brandLow}>
                                        <IconAcademicRegular color={vars.colors.brand} />
                                    </Circle>
                                }
                                title="Title"
                                description="Description"
                            />
                        }
                        title="Title"
                        description="Description"
                    />
                </GridItem>
            </Grid>
        </Stack>
    );
};

WithTargetStyles.storyName = 'With custom styles for target';

const TARGET_AREA_HEIGHT = 240;
const INITIAL_CONTENT_HEIGHT = 100;
const EXPANDED_CONTENT_HEIGHT = 300;
const TOOLTIP_WIDTH = 200;

export const GrowingContent: StoryComponent<{component: 'Tooltip' | 'Popover'; open: boolean}> = ({
    component,
    open,
}) => {
    const [expanded, setExpanded] = React.useState(false);
    const Component = component === 'Popover' ? Popover : Tooltip;
    return (
        <Align x="center" y="end" height={TARGET_AREA_HEIGHT}>
            <Component
                open={open}
                position="top"
                width={TOOLTIP_WIDTH}
                target={<ButtonPrimary onPress={() => setExpanded(true)}>Expand content</ButtonPrimary>}
                slot={<Placeholder height={expanded ? EXPANDED_CONTENT_HEIGHT : INITIAL_CONTENT_HEIGHT} />}
            />
        </Align>
    );
};

GrowingContent.args = {component: 'Tooltip', open: false};
GrowingContent.argTypes = {
    component: {options: ['Tooltip', 'Popover'], control: {type: 'select'}},
    open: {control: {type: 'boolean'}},
};

export const TouchFocus: StoryComponent = () => (
    <div style={{padding: 32}}>
        <Stack space={64}>
            <Tooltip
                target={<input aria-label="Text target" />}
                description="Input help"
                slot={<ButtonPrimary onPress={() => {}}>Tooltip action</ButtonPrimary>}
                position="bottom"
                delay={false}
            />
            <ButtonPrimary onPress={() => {}}>Next control</ButtonPrimary>
        </Stack>
    </div>
);

export const PlainTouchFocus: StoryComponent = () => (
    <Box padding={32}>
        <Stack space={64}>
            <Tooltip
                target={
                    <input
                        aria-label="Campo de prueba"
                        placeholder="Haz clic o entra con Tab"
                        style={{width: 240, height: 48, padding: 8}}
                    />
                }
                description="Ayuda del campo"
                position="bottom"
                delay={false}
            />
            <ButtonSecondary onPress={() => {}}>Siguiente</ButtonSecondary>
        </Stack>
    </Box>
);

export const PopoverInDialog: StoryComponent = () => {
    const {dialog} = useDialog();

    return (
        <ButtonPrimary
            onPress={() =>
                dialog({
                    title: 'Outer dialog',
                    message: 'Open the popover to see the contact details.',
                    slot: (
                        <Popover
                            title="Contact details"
                            closeButtonLabel="Close contact details"
                            target={<ButtonSecondary onPress={() => {}}>Show contact</ButtonSecondary>}
                            slot={<ButtonSecondary onPress={() => {}}>Copy email</ButtonSecondary>}
                        />
                    ),
                })
            }
        >
            Open dialog
        </ButtonPrimary>
    );
};
