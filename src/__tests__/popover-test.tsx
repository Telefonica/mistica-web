import * as React from 'react';
import {fireEvent, render, waitFor, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Popover from '../popover';
import {ButtonPrimary, IconButton, ThemeContextProvider, useDialog} from '..';
import {makeTheme} from './test-utils';

type Props = Omit<React.ComponentProps<typeof Popover>, 'description' | 'target'>;

const TestPopover = ({children, ...props}: Props) => (
    <ThemeContextProvider theme={makeTheme()}>
        <Popover {...props} description="Content" target={<span>Press me!</span>} />
    </ThemeContextProvider>
);

const UncontrolledWrapper = ({onCloseSpy}: {onCloseSpy: () => void}) => {
    return (
        <ThemeContextProvider theme={makeTheme()}>
            <Popover
                description="Content"
                onClose={onCloseSpy}
                target={<ButtonPrimary onPress={() => {}}>Press me!</ButtonPrimary>}
            />
        </ThemeContextProvider>
    );
};

const ControlledWrapper = ({onCloseSpy}: {onCloseSpy: () => void}) => {
    const [isVisible, setIsVisible] = React.useState(false);
    const handleClose = () => {
        onCloseSpy();
        setIsVisible(false);
    };
    return (
        <ThemeContextProvider theme={makeTheme()}>
            <Popover
                open={isVisible}
                description="Content"
                onClose={handleClose}
                target={<ButtonPrimary onPress={() => setIsVisible(!isVisible)}>Press me!</ButtonPrimary>}
            />
        </ThemeContextProvider>
    );
};

const AnyIcon = () => <svg data-testid="icon" />;

test('target is painted', () => {
    render(<TestPopover />);

    expect(screen.getByText('Press me!')).toBeInTheDocument();
});

test('popover is painted if open property is true', () => {
    render(<TestPopover open />);

    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getByLabelText('Cerrar')).toBeInTheDocument();
});

test('popover is not painted if open property is false', () => {
    render(<TestPopover open={false} />);

    expect(screen.queryByText('Content')).not.toBeInTheDocument();
});

test('set title and description', () => {
    render(<TestPopover title="Title" open />);

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Content')).toBeInTheDocument();
});

test('set title and asset', () => {
    render(<TestPopover title="Title" asset={<AnyIcon />} open />);

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
});

test('popover - controlled', async () => {
    const onCloseSpy = jest.fn();
    render(<ControlledWrapper onCloseSpy={onCloseSpy} />);

    const target = screen.getByText('Press me!');

    // Initially closed
    expect(screen.queryByText('Content')).not.toBeInTheDocument();

    // Opened after click on target
    fireEvent.click(target);
    expect(screen.getByText('Content')).toBeInTheDocument();

    // Closed after second click on target
    fireEvent.click(target);
    await waitFor(() => {
        expect(onCloseSpy).not.toHaveBeenCalled();
        expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });

    // Opened after third click on target
    fireEvent.click(target);
    expect(screen.getByText('Content')).toBeInTheDocument();

    // Closed after click on close button
    fireEvent.click(screen.getByLabelText('Cerrar'));
    await waitFor(() => {
        expect(onCloseSpy).toHaveBeenCalled();
        expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });
});

test('popover - uncontrolled', async () => {
    const onCloseSpy = jest.fn();
    render(<UncontrolledWrapper onCloseSpy={onCloseSpy} />);

    const target = screen.getByText('Press me!');

    // Initially closed
    expect(screen.queryByText('Content')).not.toBeInTheDocument();

    // Opened after click on target
    fireEvent.click(target);
    expect(screen.getByText('Content')).toBeInTheDocument();

    // Closed after second click on target
    fireEvent.click(target);
    await waitFor(() => {
        expect(onCloseSpy).not.toHaveBeenCalled();
        expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });

    // Opened after third click on target
    fireEvent.click(target);
    expect(screen.getByText('Content')).toBeInTheDocument();

    // Closed after click on close button
    fireEvent.click(screen.getByLabelText('Cerrar'));
    await waitFor(() => {
        expect(onCloseSpy).toHaveBeenCalled();
        expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });
});

test('popover- close button label is customizable', async () => {
    render(<TestPopover title="Title" closeButtonLabel="custom close label" />);

    const target = screen.getByText('Press me!');

    // Initially closed, the button is not visible
    expect(screen.queryByLabelText('custom close label')).not.toBeInTheDocument();

    // Opened after click on target, the button is visible
    fireEvent.click(target);
    expect(screen.getByLabelText('custom close label')).toBeInTheDocument();
});

describe('focus management', () => {
    const originalIntersectionObserver = window.IntersectionObserver;

    beforeEach(() => {
        window.IntersectionObserver = jest
            .fn()
            .mockImplementation((callback: IntersectionObserverCallback) => ({
                observe: (target: Element) => {
                    callback(
                        [{isIntersecting: true, target} as IntersectionObserverEntry],
                        {} as IntersectionObserver
                    );
                },
                disconnect: jest.fn(),
            }));
    });

    afterEach(() => {
        window.IntersectionObserver = originalIntersectionObserver;
    });

    test.each([
        {mode: 'controlled', controlled: true, closeWith: 'Escape'},
        {mode: 'uncontrolled', controlled: false, closeWith: 'the close button'},
    ])(
        'the $mode popover moves focus into the dialog and restores it after $closeWith',
        async ({controlled, closeWith}) => {
            const user = userEvent.setup();
            const onClose = jest.fn();

            const Example = () => {
                const [open, setOpen] = React.useState(false);

                return (
                    <ThemeContextProvider theme={makeTheme()}>
                        <Popover
                            target={
                                <IconButton
                                    aria-label="Contact details"
                                    Icon={AnyIcon}
                                    onPress={() => setOpen(!open)}
                                />
                            }
                            open={controlled ? open : undefined}
                            onClose={() => {
                                onClose();
                                setOpen(false);
                            }}
                            title="Amanda Harvey"
                            closeButtonLabel="Close contact details"
                            slot={<button type="button">Copy email</button>}
                        />
                        <button type="button">Next element</button>
                    </ThemeContextProvider>
                );
            };

            render(<Example />);

            const trigger = screen.getByRole('button', {name: 'Contact details'});
            expect(trigger).toHaveAttribute('aria-expanded', 'false');

            await user.tab();
            expect(trigger).toHaveFocus();
            await user.keyboard('{Enter}');

            const dialog = await screen.findByRole('dialog', {name: 'Amanda Harvey'});
            await waitFor(() => expect(dialog).toHaveFocus());
            expect(trigger).toHaveAttribute('aria-expanded', 'true');
            expect(trigger).toHaveAttribute('aria-controls', dialog.id);

            await user.tab();
            expect(screen.getByRole('button', {name: 'Copy email'})).toHaveFocus();

            if (closeWith === 'Escape') {
                await user.keyboard('{Escape}');
            } else {
                await user.tab();
                expect(screen.getByRole('button', {name: 'Close contact details'})).toHaveFocus();
                await user.keyboard('{Enter}');
            }

            expect(onClose).toHaveBeenCalledTimes(1);
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
            expect(trigger).toHaveFocus();

            await user.tab();
            expect(screen.getByRole('button', {name: 'Next element'})).toHaveFocus();
        }
    );

    test('opening with a click moves focus to the dialog', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme()}>
                <Popover title="Amanda Harvey" target={<button type="button">Show contact</button>} />
            </ThemeContextProvider>
        );

        await user.click(screen.getByRole('button', {name: 'Show contact'}));

        expect(await screen.findByRole('dialog', {name: 'Amanda Harvey'})).toHaveFocus();
        expect(screen.queryByRole('heading', {name: 'Amanda Harvey'})).not.toBeInTheDocument();
    });

    test('on iOS, opening with a click moves focus to the popover title', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme({platformOverrides: {platform: 'ios'}})}>
                <Popover title="Amanda Harvey" target={<button type="button">Show contact</button>} />
            </ThemeContextProvider>
        );

        await user.click(screen.getByRole('button', {name: 'Show contact'}));

        expect(await screen.findByRole('heading', {name: 'Amanda Harvey'})).toHaveFocus();
        expect(screen.getByRole('dialog', {name: 'Amanda Harvey'})).toBeInTheDocument();
    });

    const DialogWithPopover = ({open}: {open?: boolean}) => {
        const {dialog} = useDialog();

        return (
            <button
                type="button"
                onClick={() =>
                    dialog({
                        title: 'Outer dialog',
                        message: 'Contact information',
                        slot: (
                            <Popover
                                open={open}
                                title="Amanda Harvey"
                                target={<button type="button">Show contact</button>}
                                slot={<button type="button">Copy email</button>}
                            />
                        ),
                    })
                }
            >
                Open dialog
            </button>
        );
    };

    test('Escape closes a popover inside a Dialog and restores focus to its trigger', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme()}>
                <DialogWithPopover />
            </ThemeContextProvider>
        );

        await user.click(screen.getByRole('button', {name: 'Open dialog'}));
        const outerDialog = await screen.findByRole('dialog');
        const trigger = screen.getByRole('button', {name: 'Show contact'});
        await user.click(trigger);

        expect(await screen.findByRole('dialog', {name: 'Amanda Harvey'})).toHaveFocus();
        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog', {name: 'Amanda Harvey'})).not.toBeInTheDocument();
        expect(screen.getByRole('dialog')).toBe(outerDialog);
        expect(trigger).toHaveFocus();
    });

    test('Escape reaches the outer Dialog when the controlled popover has no close handler', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme()}>
                <DialogWithPopover open />
            </ThemeContextProvider>
        );

        await user.click(screen.getByRole('button', {name: 'Open dialog'}));
        const copyEmail = await screen.findByRole('button', {name: 'Copy email'});
        await user.click(copyEmail);
        expect(copyEmail).toHaveFocus();

        await user.keyboard('{Escape}');

        await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0));
    });

    test('a popover with only slot content has an accessible name', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme()}>
                <Popover
                    target={<button type="button">Show hours</button>}
                    slot={<p>Open Monday to Friday</p>}
                />
            </ThemeContextProvider>
        );

        await user.click(screen.getByRole('button', {name: 'Show hours'}));

        expect(await screen.findByRole('dialog', {name: 'Información adicional'})).toBeInTheDocument();
    });

    test.each([
        {initialFocus: 'Show contact', expectedRole: 'dialog', expectedName: 'Amanda Harvey'},
        {initialFocus: 'Next element', expectedRole: 'button', expectedName: 'Next element'},
    ] as const)(
        'opening a controlled popover externally moves focus from $initialFocus to $expectedName',
        async ({initialFocus, expectedRole, expectedName}) => {
            const renderExample = (open: boolean) => (
                <ThemeContextProvider theme={makeTheme()}>
                    <Popover
                        open={open}
                        title="Amanda Harvey"
                        target={<button type="button">Show contact</button>}
                    />
                    <button type="button">Next element</button>
                </ThemeContextProvider>
            );
            const {rerender} = render(renderExample(false));
            screen.getByRole('button', {name: initialFocus}).focus();

            rerender(renderExample(true));

            await screen.findByRole('dialog', {name: 'Amanda Harvey'});
            expect(screen.getByRole(expectedRole, {name: expectedName})).toHaveFocus();
        }
    );

    test('a native trigger controls a popover named by aria-label', async () => {
        const user = userEvent.setup();

        render(
            <ThemeContextProvider theme={makeTheme()}>
                <Popover aria-label="Contact details" target={<button type="button">Show contact</button>} />
            </ThemeContextProvider>
        );

        const trigger = screen.getByRole('button', {name: 'Show contact'});
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await user.tab();
        await user.keyboard(' ');

        expect(await screen.findByRole('dialog', {name: 'Contact details'})).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
});
