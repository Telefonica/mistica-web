import * as React from 'react';
import {act, render, fireEvent, screen, waitFor} from '@testing-library/react';
import Tooltip from '../tooltip';
import {
    ButtonPrimary,
    IconButton,
    TextField,
    PasswordField,
    Checkbox,
    Switch,
    RadioButton,
    RadioGroup,
    Select,
    ThemeContextProvider,
} from '..';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';
import {TextFieldBase} from '../text-field-base';
import IconHomeRegular from '@telefonica/mistica-icons/icon-home-regular';

type Props = Omit<React.ComponentProps<typeof Tooltip>, 'children' | 'target'>;

const TestTooltip = (props: Props) => (
    <ThemeContextProvider theme={makeTheme()}>
        <Tooltip
            {...props}
            target={<span className="target">Press me!</span>}
            slot={<div className="content">Content</div>}
            delay={false}
        />
    </ThemeContextProvider>
);

test('target was painted', () => {
    render(<TestTooltip position="bottom" />);

    expect(screen.getByText('Press me!')).toBeInTheDocument();
});

test('keeps content mounted and hidden initially', () => {
    render(<TestTooltip position="bottom" />);

    expect(screen.getByText('Content')).not.toBeVisible();
});

test('render content after press down target', async () => {
    render(<TestTooltip position="bottom" />);

    await userEvent.click(screen.getByText('Press me!'));

    expect(screen.getByText('Content')).toBeInTheDocument();
});

test('set title and description', async () => {
    render(<TestTooltip title="Title" description="Description" />);

    await userEvent.click(screen.getByText('Press me!'));

    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
});

test('click anchor does not close tooltip', async () => {
    const linkSpy = jest.fn();

    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip target={<span className="target">Press me!</span>} delay={false}>
                <div className="content">
                    Content
                    <a tabIndex={-1} role="link" onClick={() => linkSpy()}>
                        Link
                    </a>
                </div>
            </Tooltip>
        </ThemeContextProvider>
    );

    await userEvent.click(screen.getByText('Press me!'));

    fireEvent.click(screen.getByText('Link'));

    expect(linkSpy).toHaveBeenCalled();
    expect(screen.getByText('Content')).toBeInTheDocument();
});

test('tooltip with controlled value', async () => {
    const TooltipWrapper = () => {
        const [open, setOpen] = React.useState(false);
        return (
            <ThemeContextProvider theme={makeTheme()}>
                <Tooltip
                    open={open}
                    target={<span className="target">Press me!</span>}
                    slot={<div className="content">Content</div>}
                    delay={false}
                />
                <ButtonPrimary onPress={() => setOpen(!open)}>Button</ButtonPrimary>
            </ThemeContextProvider>
        );
    };

    render(<TooltipWrapper />);

    expect(screen.getByText('Content')).not.toBeVisible();

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Content')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
        expect(screen.getByText('Content')).not.toBeVisible();
    });
});

test.each([
    {
        targetName: 'native button',
        target: <button aria-describedby="existing-description">Action</button>,
        role: 'button',
    },
    {
        targetName: 'Mistica button',
        target: (
            <ButtonPrimary onPress={() => {}} aria-describedby="existing-description">
                Action
            </ButtonPrimary>
        ),
        role: 'button',
    },
    {
        targetName: 'native input',
        target: <input aria-label="Action" aria-describedby="existing-description" />,
        role: 'textbox',
    },
    {
        targetName: 'editable native element',
        target: (
            <div
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-label="Action"
                aria-describedby="existing-description"
            />
        ),
        role: 'textbox',
    },
    {
        targetName: 'native image map link',
        target: (
            <map name="actions">
                <area href="/action" alt="Action" aria-describedby="existing-description" />
            </map>
        ),
        role: 'link',
    },
    {
        targetName: 'nested native button',
        target: (
            <div>
                <button aria-describedby="existing-description">Action</button>
            </div>
        ),
        role: 'button',
    },
])('associates the $targetName before focus and preserves existing descriptions', ({target, role}) => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <p id="existing-description">Existing description</p>
            <Tooltip target={target} description="Tooltip description" />
        </ThemeContextProvider>
    );

    const control = screen.getByRole(role, {name: 'Action'});
    const tooltip = screen.getByRole('tooltip', {hidden: true});

    expect(control).toHaveAccessibleName('Action');
    expect(control).toHaveAccessibleDescription('Existing description Tooltip description');
    expect(control.getAttribute('aria-describedby')?.split(' ')).toEqual([
        'existing-description',
        tooltip.id,
    ]);
    expect(tooltip).not.toHaveAttribute('aria-label');
    expect(tooltip).not.toBeVisible();
});

test('composes the TextField helper text and updates it without losing the tooltip description', () => {
    const renderField = (helperText: string, error: boolean) => (
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                target={<TextField name="name" label="Name" helperText={helperText} error={error} />}
                description="Tooltip description"
            />
        </ThemeContextProvider>
    );
    const {rerender} = render(renderField('Helper text', false));
    const input = screen.getByRole('textbox', {name: 'Name'});
    const tooltip = screen.getByRole('tooltip', {hidden: true});

    expect(input).toHaveAccessibleDescription('Helper text Tooltip description');

    rerender(renderField('Error text', true));

    expect(input).toHaveAccessibleDescription('Error text Tooltip description');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(
        input
            .getAttribute('aria-describedby')
            ?.split(' ')
            .filter((id) => id === tooltip.id)
    ).toHaveLength(1);

    rerender(renderField('', false));

    expect(input).toHaveAttribute('aria-describedby', tooltip.id);
    expect(input).toHaveAccessibleDescription('Tooltip description');
});

test.each([
    {helperText: undefined, expectedDescription: 'External description Tooltip description'},
    {helperText: 'Helper text', expectedDescription: 'External description Helper text Tooltip description'},
])(
    'preserves the input description with a tooltip and helperText=$helperText',
    ({helperText, expectedDescription}) => {
        render(
            <ThemeContextProvider theme={makeTheme()}>
                <p id="external-description">External description</p>
                <Tooltip
                    target={
                        <TextFieldBase
                            required
                            label="Name"
                            helperText={helperText}
                            inputProps={{'aria-describedby': 'external-description'}}
                        />
                    }
                    description="Tooltip description"
                />
            </ThemeContextProvider>
        );

        expect(screen.getByRole('textbox', {name: 'Name'})).toHaveAccessibleDescription(expectedDescription);
    }
);

test('associates a compound field with its input rather than its auxiliary button', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                target={<PasswordField name="password" label="Password" />}
                description="Password requirements"
            />
        </ThemeContextProvider>
    );

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password requirements');
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby');
});

test('allows a custom target to place the description on its inner control', () => {
    const CustomTarget = ({descriptionId}: {descriptionId?: string}) => (
        <div>
            <input aria-label="Custom input" aria-describedby={descriptionId} />
        </div>
    );
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                target={(targetProps) => <CustomTarget descriptionId={targetProps['aria-describedby']} />}
                description="Custom description"
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('textbox', {name: 'Custom input'})).toHaveAccessibleDescription(
        'Custom description'
    );
});

test('keeps each target associated with its own description', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip target={<button>First</button>} description="First description" />
            <Tooltip
                target={<ButtonPrimary onPress={() => {}}>Second</ButtonPrimary>}
                description="Second description"
            />
        </ThemeContextProvider>
    );

    const first = screen.getByRole('button', {name: 'First'});
    const second = screen.getByRole('button', {name: 'Second'});

    expect(first).toHaveAccessibleDescription('First description');
    expect(second).toHaveAccessibleDescription('Second description');
    expect(first.getAttribute('aria-describedby')).not.toBe(second.getAttribute('aria-describedby'));
});

test('keeps the same content instance mounted when opening and closing', async () => {
    const onMount = jest.fn();
    const Content = () => {
        React.useEffect(() => {
            onMount();
        }, []);
        return <span>Persistent description</span>;
    };
    const renderTooltip = (open: boolean) => (
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip target={<button>Action</button>} open={open} slot={<Content />} />
        </ThemeContextProvider>
    );
    const {rerender} = render(renderTooltip(false));
    const tooltip = screen.getByRole('tooltip', {hidden: true});

    rerender(renderTooltip(true));
    rerender(renderTooltip(false));

    await waitFor(() => expect(tooltip).toHaveAttribute('hidden'));

    expect(onMount).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', {name: 'Action'})).toHaveAccessibleDescription(
        'Persistent description'
    );
});

test('deduplicates the description supplied to a custom Mistica target', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <p id="existing-description">Existing description</p>
            <Tooltip
                target={(targetProps) => (
                    <ButtonPrimary
                        onPress={() => {}}
                        aria-describedby={`existing-description ${targetProps['aria-describedby']}`}
                    >
                        Action
                    </ButtonPrimary>
                )}
                title="Title"
                description="Description"
                slot={<span>Additional content</span>}
            />
        </ThemeContextProvider>
    );
    const target = screen.getByRole('button', {name: 'Action'});
    const tooltip = screen.getByRole('tooltip', {hidden: true});

    expect(target.getAttribute('aria-describedby')?.split(' ')).toEqual(['existing-description', tooltip.id]);
    expect(target).toHaveAccessibleDescription('Existing description Title Description Additional content');
});

test('a render target controls association for every control in its subtree', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                description="Chosen description"
                target={(targetProps) => (
                    <div>
                        <ButtonPrimary onPress={() => {}} {...targetProps}>
                            Chosen
                        </ButtonPrimary>
                        <ButtonPrimary onPress={() => {}}>Other Mistica control</ButtonPrimary>
                        <button>Other native control</button>
                    </div>
                )}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('button', {name: 'Chosen'})).toHaveAccessibleDescription('Chosen description');
    expect(screen.getByRole('button', {name: 'Other Mistica control'})).not.toHaveAttribute(
        'aria-describedby'
    );
    expect(screen.getByRole('button', {name: 'Other native control'})).not.toHaveAttribute(
        'aria-describedby'
    );
});

test('a render target can opt out when the tooltip repeats its accessible name', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip description="Home" target={() => <ButtonPrimary href="/">Home</ButtonPrimary>} />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('link', {name: 'Home'})).not.toHaveAttribute('aria-describedby');
    expect(screen.getByRole('link', {name: 'Home'})).toHaveAccessibleDescription('');
});

test.each([
    {targetName: 'Checkbox', target: <Checkbox name="choice">Choice</Checkbox>, role: 'checkbox'},
    {targetName: 'Switch', target: <Switch name="choice">Choice</Switch>, role: 'switch'},
    {
        targetName: 'RadioButton',
        target: (
            <RadioGroup name="choice">
                <RadioButton value="choice">Choice</RadioButton>
            </RadioGroup>
        ),
        role: 'radio',
    },
    {
        targetName: 'native Select',
        target: <Select name="choice" label="Choice" native options={[{value: 'one', text: 'One'}]} />,
        role: 'combobox',
    },
])('associates the $targetName with its tooltip before focus', ({target, role}) => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip target={target} description="Choice description" />
        </ThemeContextProvider>
    );

    expect(screen.getByRole(role, {name: 'Choice'})).toHaveAccessibleDescription('Choice description');
});

test('associates the custom Select with its focusable container', async () => {
    const previousEnv = process.env;
    process.env = {...previousEnv, SSR_TEST: 'true'};

    try {
        render(
            <ThemeContextProvider theme={makeTheme()}>
                <Tooltip
                    target={<Select name="choice" label="Choice" options={[{value: 'one', text: 'One'}]} />}
                    description="Choice description"
                />
            </ThemeContextProvider>
        );

        expect(await screen.findByRole('button', {name: 'Choice'})).toHaveAccessibleDescription(
            'Choice description'
        );
    } finally {
        process.env = previousEnv;
    }
});

test.each([
    {
        targetName: 'native button',
        target: <button aria-label="Home" aria-describedby="existing-description" />,
    },
    {
        targetName: 'IconButton',
        target: (
            <IconButton
                aria-label="Home"
                Icon={IconHomeRegular}
                onPress={() => {}}
                aria-describedby="existing-description"
            />
        ),
    },
    {
        targetName: 'Mistica button',
        target: (
            <ButtonPrimary onPress={() => {}} aria-describedby="existing-description">
                Home
            </ButtonPrimary>
        ),
    },
])('a visual-only tooltip preserves the $targetName description without repeating its name', ({target}) => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <span id="existing-description">Existing description</span>
            <Tooltip description="Home" disableAccessibleDescription target={target} />
        </ThemeContextProvider>
    );
    const control = screen.getByRole('button', {name: 'Home'});

    expect(control).toHaveAttribute('aria-describedby', 'existing-description');
    expect(control).toHaveAccessibleDescription('Existing description');
    expect(screen.getByRole('tooltip', {hidden: true})).toHaveTextContent('Home');
});

test('visual-only tooltips do not supply a description to a render target', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                description="Home"
                disableAccessibleDescription
                target={(targetProps) => <button {...targetProps}>Home</button>}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('button', {name: 'Home'})).not.toHaveAttribute('aria-describedby');
});

test('automatic association does not guess whether the tooltip repeats the target name', () => {
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip
                description="Home"
                target={<IconButton aria-label="Home" Icon={IconHomeRegular} onPress={() => {}} />}
            />
        </ThemeContextProvider>
    );

    expect(screen.getByRole('button', {name: 'Home'})).toHaveAccessibleDescription('Home');
});

test('a controlled tooltip follows a target that removes and restores its own DOM', async () => {
    type TargetHandle = {setVisible: (visible: boolean) => void};
    const targetRef = React.createRef<TargetHandle>();
    const ChangingTarget = React.forwardRef<TargetHandle>((_, ref) => {
        const [visible, setVisible] = React.useState(true);
        React.useImperativeHandle(ref, () => ({setVisible}), []);

        return visible ? <ButtonPrimary onPress={() => {}}>Changing target</ButtonPrimary> : null;
    });
    render(
        <ThemeContextProvider theme={makeTheme()}>
            <Tooltip open target={<ChangingTarget ref={targetRef} />} description="Target description" />
        </ThemeContextProvider>
    );
    const tooltip = screen.getByRole('tooltip', {hidden: true});
    await waitFor(() => expect(tooltip).not.toHaveAttribute('aria-hidden'));

    act(() => targetRef.current?.setVisible(false));

    await waitFor(() => expect(tooltip).toHaveAttribute('aria-hidden', 'true'));
    expect(screen.queryByRole('button', {name: 'Changing target'})).not.toBeInTheDocument();

    act(() => targetRef.current?.setVisible(true));

    await waitFor(() => expect(tooltip).not.toHaveAttribute('aria-hidden'));
    expect(screen.getByRole('button', {name: 'Changing target'})).toHaveAccessibleDescription(
        'Target description'
    );
});
