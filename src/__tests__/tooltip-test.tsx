import * as React from 'react';
import {render, fireEvent, screen, waitFor, act} from '@testing-library/react';
import Tooltip from '../tooltip';
import {ButtonPrimary, ThemeContextProvider} from '..';
import {makeTheme} from './test-utils';
import userEvent from '@testing-library/user-event';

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

test('does not render content initially', () => {
    render(<TestTooltip position="bottom" />);

    expect(screen.queryByText('Content')).toBe(null);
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

    expect(screen.queryByText('Content')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Content')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));

    await waitFor(() => {
        expect(screen.queryByText('Content')).not.toBeInTheDocument();
    });
});

const originalMatches = Element.prototype.matches;

/**
 * jsdom (v20, used by jest) throws on `:focus-visible`. Simulate a browser that supports it: every focused element
 * matches, as it happens in real browsers with keyboard or programmatic focus.
 */
const mockFocusVisibleSupport = (supported: boolean) => {
    Element.prototype.matches = function (this: Element, selector: string) {
        if (selector === ':focus-visible') {
            if (!supported) {
                throw new SyntaxError(`'${selector}' is not a valid selector`);
            }
            return originalMatches.call(this, ':focus');
        }
        return originalMatches.call(this, selector);
    };
};

beforeEach(() => mockFocusVisibleSupport(true));

afterEach(() => {
    Element.prototype.matches = originalMatches;
});

// The matchMedia stub of the test setup answers true to every query, so the tooltip would think it runs on a touch
// device (and ignore hover). Also, jsdom has no IntersectionObserver, so the target is never considered visible and
// the tooltip resets its interactions as soon as it opens (it needs the target rect to be positioned).
const mockDesktopBrowser = () => {
    const matchMedia = window.matchMedia;
    const intersectionObserver = window.IntersectionObserver;
    const getComputedStyle = window.getComputedStyle;
    const getBoundingClientRect = Element.prototype.getBoundingClientRect;
    // jsdom returns empty paddings and zero sizes, which produce NaN styles when positioning the tooltip
    window.getComputedStyle = (element: Element, pseudo?: string | null) =>
        new Proxy(getComputedStyle(element, pseudo), {
            get(target, prop) {
                if (typeof prop === 'string' && prop.startsWith('padding')) {
                    return '0px';
                }
                const value = Reflect.get(target, prop, target);
                return typeof value === 'function' ? value.bind(target) : value;
            },
        });
    Element.prototype.getBoundingClientRect = () =>
        ({x: 10, y: 10, left: 10, top: 10, width: 100, height: 40, right: 110, bottom: 50}) as DOMRect;
    window.matchMedia = (query: string) =>
        query.includes('pointer: coarse') ? {...matchMedia(query), matches: false} : matchMedia(query);
    Object.defineProperty(window, 'IntersectionObserver', {
        writable: true,
        configurable: true,
        value: class {
            constructor(private callback: IntersectionObserverCallback) {}
            observe(element: Element) {
                this.callback(
                    [{isIntersecting: true, target: element} as IntersectionObserverEntry],
                    this as unknown as IntersectionObserver
                );
            }
            disconnect() {}
            unobserve() {}
        },
    });
    return () => {
        window.matchMedia = matchMedia;
        window.getComputedStyle = getComputedStyle;
        Element.prototype.getBoundingClientRect = getBoundingClientRect;
        Object.defineProperty(window, 'IntersectionObserver', {
            writable: true,
            configurable: true,
            value: intersectionObserver,
        });
    };
};

// The target rect is measured in a requestAnimationFrame. If the tooltip opens before that, it resets itself because it
// can't be positioned. Real users can't interact that fast, so wait for a frame before interacting in tests.
const waitForLayout = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

const FocusTooltip = () => (
    <ThemeContextProvider theme={makeTheme()}>
        <Tooltip target={<button>Focus me</button>} description="Description" delay={false} />
    </ThemeContextProvider>
);

describe('on desktop browsers', () => {
    let restoreDesktopBrowser: () => void;

    beforeEach(() => {
        restoreDesktopBrowser = mockDesktopBrowser();
    });

    afterEach(() => {
        restoreDesktopBrowser();
    });

    test('opens when target receives focus with the Tab key', async () => {
        render(<FocusTooltip />);
        await waitForLayout();

        await userEvent.tab();

        expect(await screen.findByText('Description')).toBeInTheDocument();
    });

    test('opens when target receives focus programmatically', async () => {
        render(<FocusTooltip />);
        await waitForLayout();

        act(() => screen.getByRole('button', {name: 'Focus me'}).focus());

        expect(await screen.findByText('Description')).toBeInTheDocument();
    });

    test('opens when target receives focus after an arrow key press', async () => {
        render(<FocusTooltip />);
        await waitForLayout();

        await userEvent.keyboard('{ArrowRight}');
        act(() => screen.getByRole('button', {name: 'Focus me'}).focus());

        expect(await screen.findByText('Description')).toBeInTheDocument();
    });

    test('closes when target loses focus', async () => {
        render(<FocusTooltip />);
        await waitForLayout();

        await userEvent.tab();
        expect(await screen.findByText('Description')).toBeInTheDocument();

        await userEvent.tab();

        await waitFor(() => expect(screen.queryByText('Description')).toBe(null));
    });

    test('Esc closes a tooltip opened by focus', async () => {
        render(<FocusTooltip />);
        await waitForLayout();

        await userEvent.tab();
        expect(await screen.findByText('Description')).toBeInTheDocument();

        await userEvent.keyboard('{Escape}');

        await waitFor(() => expect(screen.queryByText('Description')).toBe(null));
    });

    test('hovering another target hides the tooltip of the focused target and restores it after the hover ends', async () => {
        render(
            <ThemeContextProvider theme={makeTheme()}>
                <Tooltip target={<button>A</button>} description="Description A" delay={false} />
                <Tooltip target={<button>B</button>} description="Description B" delay={false} />
            </ThemeContextProvider>
        );
        await waitForLayout();
        const buttonA = screen.getByRole('button', {name: 'A'});

        await userEvent.tab();
        expect(await screen.findByText('Description A')).toBeInTheDocument();

        await userEvent.hover(screen.getByRole('button', {name: 'B'}));

        expect(await screen.findByText('Description B')).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText('Description A')).toBe(null));
        expect(buttonA).toHaveFocus();

        await userEvent.unhover(screen.getByRole('button', {name: 'B'}));

        expect(await screen.findByText('Description A')).toBeInTheDocument();
        await waitFor(() => expect(screen.queryByText('Description B')).toBe(null));
    });

    describe('in browsers without :focus-visible support', () => {
        beforeEach(() => mockFocusVisibleSupport(false));

        test('opens when target receives focus with the Tab key', async () => {
            render(<FocusTooltip />);
            await waitForLayout();

            await userEvent.tab();

            expect(await screen.findByText('Description')).toBeInTheDocument();
        });

        test('does not open when target receives focus programmatically', async () => {
            render(<FocusTooltip />);
            await waitForLayout();

            act(() => screen.getByRole('button', {name: 'Focus me'}).focus());

            await expect(screen.findByText('Description', undefined, {timeout: 300})).rejects.toThrow();
        });
    });
});
