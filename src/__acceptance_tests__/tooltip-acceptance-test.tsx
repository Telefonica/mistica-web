import {test, expect} from '../test-utils/playwright';
import {openStoryPage, screen, waitFor, within} from '../test-utils';
import {VIVO_SKIN} from '../skins/constants';

import type {PageApi, StoryArgs} from '../test-utils';

const viewport = {width: 1000, height: 800};
const positions = ['top', 'bottom', 'left', 'right'] as const;
const alignments = ['start', 'middle', 'end'] as const;
const ARROW_SIZE = 20;
const BORDER_RADIUS = 8;
const LONG_DESCRIPTION = 'A long description that wraps onto several lines '.repeat(100);

const openTooltip = async (component: string, args: StoryArgs = {}, testViewport = viewport) => {
    await openStoryPage({
        id: `components-${component.toLowerCase()}--default`,
        device: 'DESKTOP',
        viewport: testViewport,
        args,
    });
    const target = await screen.findByRole('button', {name: `${component} target`});
    await target.click();
    const tooltip = await screen.findByRole('tooltip');
    const getBounds = async () => ({
        target: await target.evaluate((element) => element.getBoundingClientRect().toJSON()),
        tooltip: await tooltip.evaluate((element) =>
            element.firstElementChild?.firstElementChild?.getBoundingClientRect().toJSON()
        ),
    });
    return {tooltip, getBounds};
};

const expectPosition = (position: string, target: DOMRect, tooltip: DOMRect) => {
    switch (position) {
        case 'top':
            expect(tooltip.bottom).toBeLessThan(target.top);
            break;
        case 'bottom':
            expect(tooltip.top).toBeGreaterThan(target.bottom);
            break;
        case 'left':
            expect(tooltip.right).toBeLessThan(target.left);
            break;
        default:
            expect(tooltip.left).toBeGreaterThan(target.right);
    }
};

for (const component of ['Tooltip', 'Popover']) {
    test.describe(`${component} positioning`, () => {
        for (const testCase of positions.flatMap((position) =>
            alignments.map((alignment) => ({position, alignment}))
        )) {
            const {position, alignment} = testCase;
            test(`position=${testCase.position} alignment=${testCase.alignment}`, async () => {
                const {tooltip, getBounds} = await openTooltip(component, {position, alignment});
                await waitFor(async () => {
                    const bounds = await getBounds();
                    expectPosition(position, bounds.target, bounds.tooltip);
                    const isVertical = position === 'top' || position === 'bottom';
                    const start = isVertical ? 'left' : 'top';
                    const end = isVertical ? 'right' : 'bottom';
                    if (alignment === 'middle') {
                        expect((bounds.tooltip[start] + bounds.tooltip[end]) / 2).toBeCloseTo(
                            (bounds.target[start] + bounds.target[end]) / 2,
                            0
                        );
                    } else {
                        const edge = alignment === 'start' ? start : end;
                        expect(bounds.tooltip[edge]).toBeCloseTo(bounds.target[edge], 1);
                    }
                    const arrowOffset = await tooltip.evaluate((element, vertical) => {
                        const arrow = element.firstElementChild?.firstElementChild?.lastElementChild;
                        return arrow instanceof HTMLElement
                            ? vertical
                                ? arrow.offsetLeft
                                : arrow.offsetTop
                            : -1;
                    }, isVertical);
                    expect(arrowOffset).toBeGreaterThanOrEqual(BORDER_RADIUS);
                    expect(arrowOffset + ARROW_SIZE).toBeLessThanOrEqual(
                        (isVertical ? bounds.tooltip.width : bounds.tooltip.height) - BORDER_RADIUS
                    );
                });
            });
        }

        for (const testCase of [
            {
                position: 'top',
                targetHorizontalPosition: 'center',
                targetVerticalPosition: 'top',
                expectedPosition: 'bottom',
            },
            {
                position: 'bottom',
                targetHorizontalPosition: 'center',
                targetVerticalPosition: 'bottom',
                expectedPosition: 'top',
            },
            {
                position: 'left',
                targetHorizontalPosition: 'left',
                targetVerticalPosition: 'center',
                expectedPosition: 'right',
            },
            {
                position: 'right',
                targetHorizontalPosition: 'right',
                targetVerticalPosition: 'center',
                expectedPosition: 'left',
            },
        ] as const) {
            const {expectedPosition, ...args} = testCase;
            test(`flips from ${testCase.position} to ${testCase.expectedPosition}`, async () => {
                const {getBounds} = await openTooltip(component, args);
                await waitFor(async () => {
                    const {target, tooltip} = await getBounds();
                    expectPosition(expectedPosition, target, tooltip);
                });
            });
        }

        for (const testCase of positions.flatMap((position) =>
            alignments.map((alignment) => ({position, alignment}))
        )) {
            const {position, alignment} = testCase;
            test(`shifts within position=${testCase.position} with alignment=${testCase.alignment}`, async () => {
                const isVertical = position === 'top' || position === 'bottom';
                const isStartAligned = alignment === 'start';
                const horizontalEdge = isStartAligned ? 'right' : 'left';
                const verticalEdge = isStartAligned ? 'bottom' : 'top';
                const {getBounds} = await openTooltip(component, {
                    position,
                    alignment,
                    targetHorizontalPosition: isVertical ? horizontalEdge : 'center',
                    targetVerticalPosition: isVertical ? 'center' : verticalEdge,
                });
                await waitFor(async () => {
                    const {target, tooltip} = await getBounds();
                    expectPosition(position, target, tooltip);
                    if (alignment === 'start') {
                        expect(isVertical ? tooltip.right : tooltip.bottom).toBeCloseTo(
                            isVertical ? viewport.width : viewport.height,
                            1
                        );
                    } else {
                        expect(isVertical ? tooltip.left : tooltip.top).toBeCloseTo(0);
                    }
                });
            });
        }

        for (const testCase of ['left', 'right'].flatMap((position) =>
            ['top', 'bottom'].map((targetVerticalPosition) => ({position, targetVerticalPosition}))
        )) {
            const args = testCase;
            test(`falls back vertically from ${testCase.position} near ${testCase.targetVerticalPosition}`, async () => {
                const width = 360;
                const {getBounds} = await openTooltip(
                    component,
                    {...args, description: LONG_DESCRIPTION},
                    {...viewport, width}
                );
                await waitFor(async () => {
                    const {target, tooltip} = await getBounds();
                    expectPosition(args.targetVerticalPosition === 'top' ? 'bottom' : 'top', target, tooltip);
                    expect(tooltip.left).toBeGreaterThanOrEqual(0);
                    expect(tooltip.right).toBeLessThanOrEqual(width);
                    expect(tooltip.top).toBeGreaterThanOrEqual(0);
                    expect(tooltip.bottom).toBeLessThanOrEqual(viewport.height);
                });
            });
        }

        for (const position of positions) {
            test(`scrolls tall content in ${position}`, async () => {
                const {tooltip, getBounds} = await openTooltip(
                    component,
                    {position, description: LONG_DESCRIPTION},
                    {...viewport, width: 1400}
                );
                await waitFor(async () => {
                    const bounds = await getBounds();
                    expectPosition(position, bounds.target, bounds.tooltip);
                    expect(bounds.tooltip.top).toBeGreaterThanOrEqual(0);
                    expect(bounds.tooltip.bottom).toBeLessThanOrEqual(viewport.height);
                });
                expect(
                    await tooltip.evaluate((element) => {
                        const content = element.firstElementChild?.firstElementChild?.firstElementChild;
                        if (!(content instanceof HTMLElement)) {
                            return false;
                        }
                        content.scrollTop = content.scrollHeight;
                        return content.scrollHeight > content.clientHeight && content.scrollTop > 0;
                    })
                ).toBe(true);
            });
        }
    });
}

for (const component of ['Tooltip', 'Popover']) {
    test(`${component} flips when open content grows`, async () => {
        await openStoryPage({
            id: 'private-tooltip--growing-content',
            device: 'DESKTOP',
            viewport,
            args: {component, open: true},
        });
        const target = await screen.findByRole('button', {name: 'Expand content'});
        const tooltip = await screen.findByRole('tooltip');
        const targetBounds = await target.evaluate((element) => element.getBoundingClientRect().toJSON());
        const getTooltipBounds = () =>
            tooltip.evaluate((element) =>
                element.firstElementChild?.firstElementChild?.getBoundingClientRect().toJSON()
            );

        await waitFor(async () => expectPosition('top', targetBounds, await getTooltipBounds()));
        await target.click();
        await waitFor(async () => {
            expectPosition('bottom', targetBounds, await getTooltipBounds());
            expect(
                await tooltip.evaluate((element) => {
                    const content = element.firstElementChild?.firstElementChild?.firstElementChild;
                    return content?.scrollHeight === content?.clientHeight;
                })
            ).toBe(true);
        });
    });
}

for (const position of ['top', 'left']) {
    test(`small Tooltip keeps its arrow clear of Vivo corners in ${position}`, async () => {
        await openStoryPage({
            id: 'components-tooltip--default',
            device: 'DESKTOP',
            skin: VIVO_SKIN,
            args: {position, alignment: 'start', title: '', description: 'A'},
        });
        await (await screen.findByRole('button', {name: 'Tooltip target'})).click();
        const tooltip = await screen.findByRole('tooltip');
        await waitFor(async () => {
            const bounds = await tooltip.evaluate((element, vertical) => {
                const panel = element.firstElementChild?.firstElementChild as HTMLElement;
                const arrow = panel.lastElementChild as HTMLElement;
                return {
                    size: vertical ? panel.offsetWidth : panel.offsetHeight,
                    offset: vertical
                        ? arrow.offsetLeft + panel.clientLeft
                        : arrow.offsetTop + panel.clientTop,
                    radius: parseFloat(getComputedStyle(panel).borderTopLeftRadius),
                };
            }, position === 'top');
            expect(bounds.size).toBeGreaterThanOrEqual(2 * bounds.radius + ARROW_SIZE);
            expect(bounds.offset).toBeGreaterThanOrEqual(bounds.radius);
            expect(bounds.offset + ARROW_SIZE).toBeLessThanOrEqual(bounds.size - bounds.radius);
        });
    });
}

for (const component of ['Tooltip', 'Popover']) {
    test(`${component} exposes its default position and alignment in Storybook`, async () => {
        const {getBounds} = await openTooltip(component, {position: 'default', alignment: 'default'});
        await waitFor(async () => {
            const {target, tooltip} = await getBounds();
            expectPosition('top', target, tooltip);
            expect((tooltip.left + tooltip.right) / 2).toBeCloseTo((target.left + target.right) / 2, 0);
        });
    });
}

for (const testCase of ['Tooltip', 'Popover'].flatMap((component) =>
    (['Movistar', 'O2'] as const).map((skin) => ({component, skin}))
)) {
    const {component, skin} = testCase;
    test.describe(`${testCase.component} mobile positioning with ${testCase.skin}`, () => {
        for (const variantOutside of ['default', 'brand']) {
            test(`remains stable in the ${variantOutside} variant`, async () => {
                const page = await openStoryPage({
                    id: `components-${component.toLowerCase()}--default`,
                    device: 'MOBILE_IOS',
                    skin,
                    args: {variantOutside},
                });
                await (await screen.findByRole('button', {name: `${component} target`})).click();
                const tooltip = await screen.findByRole('tooltip');
                await page.evaluate(() => document.fonts.ready.then(() => undefined));
                await page.waitForLoadState('networkidle');

                const positions = await tooltip.evaluate(
                    (element) =>
                        new Promise<Array<string>>((resolve) => {
                            const panel = element.firstElementChild?.firstElementChild as HTMLElement;
                            const samples: Array<string> = [];
                            const STABILITY_FRAMES = 60;
                            const sample = () => {
                                samples.push(JSON.stringify(panel.getBoundingClientRect().toJSON()));
                                if (samples.length === STABILITY_FRAMES) {
                                    resolve(samples);
                                } else {
                                    requestAnimationFrame(sample);
                                }
                            };
                            requestAnimationFrame(sample);
                        })
                );
                expect([...new Set(positions)]).toEqual([positions[0]]);
                expect(await tooltip.evaluate((element) => getComputedStyle(element).visibility)).toBe(
                    'visible'
                );
            });
        }
    });
}

test.describe('Tooltip focus and hover', () => {
    const openFocusStory = async () => {
        const page = await openStoryPage({
            id: 'components-tooltip--multiple-targets',
            device: 'DESKTOP',
        });
        await screen.findByRole('button', {name: 'Target A'});
        await page.waitForLoadState('networkidle');

        return page;
    };

    const expectTooltipVisible = async (page: PageApi, description: string) => {
        const tooltip = page.locator('[role="tooltip"]').filter({hasText: description});
        await expect(tooltip).toHaveText(description);
        await expect(await screen.findByText(description)).toBeVisible();
    };

    const expectTooltipHidden = (page: PageApi, description: string) =>
        expect(page.locator('[role="tooltip"]').filter({hasText: description})).toBeHidden();

    test('Tooltip opens when the target is focused with the Tab key and closes with Escape', async () => {
        const page = await openFocusStory();
        await screen.findByRole('button', {name: 'Target A'});

        await page.keyboard.press('Tab');
        await expectTooltipVisible(page, 'Description A');

        await page.keyboard.press('Escape');
        await expectTooltipHidden(page, 'Description A');
    });

    test('Tooltip opens when the target is focused after an arrow key press', async () => {
        const page = await openFocusStory();
        const target = await screen.findByRole('button', {name: 'Target A'});

        await page.keyboard.press('ArrowRight');
        await target.focus();

        await expectTooltipVisible(page, 'Description A');
    });

    test('Tooltip closes when the target loses focus', async () => {
        const page = await openFocusStory();
        await screen.findByRole('button', {name: 'Target A'});

        await page.keyboard.press('Tab');
        await expectTooltipVisible(page, 'Description A');

        await page.keyboard.press('Tab');
        await expectTooltipVisible(page, 'Description B');
        await expectTooltipHidden(page, 'Description A');
    });

    test('Hovering another target hides the tooltip of the focused one and restores it after the hover ends', async () => {
        const page = await openFocusStory();
        const targetB = await screen.findByRole('button', {name: 'Target B'});

        await page.keyboard.press('Tab');
        await expectTooltipVisible(page, 'Description A');

        await targetB.hover();
        await expectTooltipVisible(page, 'Description B');
        await expectTooltipHidden(page, 'Description A');

        await page.mouse.move(0, 0);
        await expectTooltipVisible(page, 'Description A');
        await expectTooltipHidden(page, 'Description B');
    });

    test('Tooltip does not stay open when the target is focused with a mouse click', async () => {
        const page = await openFocusStory();
        const target = await screen.findByRole('button', {name: 'Target A'});

        // The click focuses the target, but this focus does not match :focus-visible, so only the hover opens it
        await target.click();
        await expectTooltipVisible(page, 'Description A');

        await page.mouse.move(0, 0);
        await expectTooltipHidden(page, 'Description A');
        expect(await target.evaluate((element) => element === document.activeElement)).toBe(true);
    });

    for (const {role, targetName, description, tabPresses} of [
        {role: 'button', targetName: 'Target A', description: 'Description A', tabPresses: 1},
        {role: 'textbox', targetName: 'Text target', description: 'Text description', tabPresses: 3},
    ]) {
        test(`Clicking the keyboard-focused ${targetName} releases its focus tooltip after the pointer leaves`, async () => {
            const page = await openFocusStory();
            const target = await screen.findByRole(role, {name: targetName});

            for (let index = 0; index < tabPresses; index++) {
                await page.keyboard.press('Tab');
            }
            await expect(target).toBeFocused();
            await expectTooltipVisible(page, description);

            await target.click();
            await expectTooltipVisible(page, description);

            await page.mouse.move(0, 0);
            await expect(target).toBeFocused();
            await expectTooltipHidden(page, description);
        });
    }

    test('A text input clicked with the mouse does not keep its tooltip open while typing', async () => {
        const page = await openFocusStory();
        const input = await screen.findByRole('textbox', {name: 'Text target'});

        await input.click();
        await expectTooltipVisible(page, 'Text description');

        await page.mouse.move(0, 0);
        await expectTooltipHidden(page, 'Text description');
        expect(await input.evaluate((element) => element === document.activeElement)).toBe(true);

        await page.keyboard.type('Hello');
        await expectTooltipHidden(page, 'Text description');
    });

    test('A text input still opens its tooltip with keyboard focus after a pointer interaction', async () => {
        const page = await openFocusStory();
        const input = await screen.findByRole('textbox', {name: 'Text target'});

        await page.mouse.click(0, 0);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');

        expect(await input.evaluate((element) => element === document.activeElement)).toBe(true);
        await expectTooltipVisible(page, 'Text description');

        await page.keyboard.press('Escape');
        await expectTooltipHidden(page, 'Text description');
    });

    test('New keyboard focus takes priority over a resting pointer on another target', async () => {
        const page = await openFocusStory();
        const targetA = await screen.findByRole('button', {name: 'Target A'});
        const targetB = await screen.findByRole('button', {name: 'Target B'});

        await targetB.hover();
        await expectTooltipVisible(page, 'Description B');

        await page.keyboard.press('Tab');
        expect(await targetA.evaluate((element) => element === document.activeElement)).toBe(true);
        await expectTooltipVisible(page, 'Description A');
        await expectTooltipHidden(page, 'Description B');

        await targetA.evaluate((element) => (element as HTMLElement).blur());
        await expectTooltipVisible(page, 'Description B');
        await expectTooltipHidden(page, 'Description A');

        await page.keyboard.press('Escape');
        await expectTooltipHidden(page, 'Description B');
    });

    test.describe('in browsers without :focus-visible support', () => {
        const openStoryWithoutFocusVisible = async () => {
            const page = await openFocusStory();
            await screen.findByRole('button', {name: 'Target A'});
            await page.evaluate(() => {
                const originalMatches = Element.prototype.matches;
                Element.prototype.matches = function (this: Element, selector: string) {
                    if (selector === ':focus-visible') {
                        throw new SyntaxError(`'${selector}' is not a valid selector`);
                    }
                    return originalMatches.call(this, selector);
                } as typeof Element.prototype.matches;
            });
            return page;
        };

        test('Tooltip opens when the target is focused with the Tab key', async () => {
            const page = await openStoryWithoutFocusVisible();

            await page.keyboard.press('Tab');

            await expectTooltipVisible(page, 'Description A');
        });

        test('Tooltip does not open when the target is focused programmatically', async () => {
            const page = await openStoryWithoutFocusVisible();
            const target = await screen.findByRole('button', {name: 'Target A'});

            await target.focus();
            await page.waitForTimeout(300);

            await expectTooltipHidden(page, 'Description A');
        });
    });
});

test('A tooltip opened by touch closes when focus moves to another control without tapping', async () => {
    const page = await openStoryPage({id: 'private-tooltip--touch-focus', device: 'MOBILE_IOS'});
    const input = await screen.findByRole('textbox', {name: 'Text target'});
    const nextControl = await screen.findByRole('button', {name: 'Next control'});
    await page.waitForLoadState('networkidle');

    await input.tap();
    await expect(input).toBeFocused();
    await expect(await screen.findByText('Input help')).toBeVisible();

    await nextControl.focus();
    await expect(nextControl).toBeFocused();
    await expect(page.locator('[role="tooltip"]')).toBeHidden();
});

test('A touch tooltip stays open while focus is inside its content and closes when focus leaves', async () => {
    const page = await openStoryPage({id: 'private-tooltip--touch-focus', device: 'MOBILE_IOS'});
    const input = await screen.findByRole('textbox', {name: 'Text target'});
    const nextControl = await screen.findByRole('button', {name: 'Next control'});
    await page.waitForLoadState('networkidle');

    await input.tap();
    const tooltipAction = await screen.findByRole('button', {name: 'Tooltip action'});
    await tooltipAction.focus();
    await expect(tooltipAction).toBeFocused();
    await expect(await screen.findByText('Input help')).toBeVisible();

    await nextControl.focus();
    await expect(nextControl).toBeFocused();
    await expect(page.locator('[role="tooltip"]')).toBeHidden();
});

test('A touch tooltip closes on native blur without a bubbling focusout event', async () => {
    const page = await openStoryPage({id: 'private-tooltip--touch-focus', device: 'MOBILE_IOS'});
    const input = await screen.findByRole('textbox', {name: 'Text target'});
    await page.waitForLoadState('networkidle');

    await input.tap();
    await expect(await screen.findByText('Input help')).toBeVisible();

    await input.dispatchEvent('blur', {bubbles: false, relatedTarget: null});

    await expect(page.locator('[role="tooltip"]')).toBeHidden();
});

for (const testCase of [
    {
        targetType: 'native button',
        role: 'button',
        name: 'Action',
        description: 'Existing description Tooltip description',
    },
    {
        targetType: 'Mistica button',
        role: 'button',
        name: 'Action',
        description: 'Existing description Tooltip description',
    },
    {targetType: 'TextField', role: 'textbox', name: 'Name', description: 'Helper text Tooltip description'},
    {targetType: 'custom Select', role: 'button', name: 'Choice', description: 'Tooltip description'},
    {
        targetType: 'custom input',
        role: 'textbox',
        name: 'Custom input',
        description: 'Existing description Tooltip description',
    },
] as const) {
    test(`Tooltip describes the ${testCase.targetType} before the first focus and after closing`, async () => {
        const page = await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'DESKTOP',
            args: {targetType: testCase.targetType},
        });
        const target = await screen.findByRole(testCase.role, {name: testCase.name});
        const tooltip = await screen.findByRole('tooltip', {includeHidden: true});
        const tooltipContent = await within(tooltip).findByText('Tooltip description');

        await expect(target).toHaveAccessibleDescription(testCase.description);
        await expect(tooltipContent).toBeHidden();

        await page.keyboard.press('Tab');

        await expect(target).toBeFocused();
        await expect(tooltipContent).toBeVisible();
        await expect(target).toHaveAccessibleName(testCase.name);

        await page.keyboard.press('Escape');

        await expect(tooltipContent).toBeHidden();
        await expect(target).toBeFocused();
        await expect(target).toHaveAccessibleDescription(testCase.description);

        await page.keyboard.press('Tab');

        await expect(await screen.findByRole('button', {name: 'Next control'})).toBeFocused();
    });
}

test('Tooltip opens on hover after the Select replaces its initial native control', async () => {
    await openStoryPage({
        id: 'components-tooltip--accessible-targets',
        device: 'DESKTOP',
        args: {targetType: 'custom Select'},
    });
    const target = await screen.findByRole('button', {name: 'Choice'});
    const tooltip = await screen.findByRole('tooltip', {includeHidden: true});
    const tooltipContent = await within(tooltip).findByText('Tooltip description');

    await expect(tooltipContent).toBeHidden();
    await target.hover();

    await expect(tooltipContent).toBeVisible();
    await expect(target).toHaveAccessibleDescription('Tooltip description');
});

test('Tooltip clears its anchor when the target disappears and follows it when it returns', async () => {
    await openStoryPage({
        id: 'components-tooltip--removable-target',
        device: 'DESKTOP',
        args: {open: true},
    });
    const target = await screen.findByRole('button', {name: 'Removable target'});
    const toggleTarget = await screen.findByRole('button', {name: 'Toggle target'});
    const tooltip = await screen.findByRole('tooltip', {includeHidden: true});

    await expect(tooltip).toHaveCSS('opacity', '1');
    await toggleTarget.click();

    await expect(target).toHaveCount(0);
    await expect(tooltip).toHaveCSS('opacity', '0');
    await expect(tooltip).toHaveAttribute('aria-hidden', 'true');

    await toggleTarget.click();

    await expect(target).toBeVisible();
    await expect(tooltip).toHaveCSS('opacity', '1');
    await expect(tooltip).not.toHaveAttribute('aria-hidden');
    await expect(target).toHaveAccessibleDescription('Target description');
});

for (const {targetType, role, name} of [
    {targetType: 'native button', role: 'button', name: 'Action'},
    {targetType: 'Mistica button', role: 'button', name: 'Action'},
    {targetType: 'TextField', role: 'group', name: 'Name'},
    {targetType: 'Checkbox', role: 'checkbox', name: 'Choice'},
    {targetType: 'Switch', role: 'switch', name: 'Choice'},
    {targetType: 'RadioButton', role: 'radio', name: 'Choice'},
    {targetType: 'native Select', role: 'group', name: 'Choice'},
    {targetType: 'custom Select', role: 'group', name: 'Choice'},
]) {
    test(`A touch tooltip on ${targetType} supports activation without pointer coordinates`, async () => {
        await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType, delay: false},
        });
        const target = await screen.findByRole(role, {name});
        const tooltip = await screen.findByRole('tooltip', {includeHidden: true});
        const content = await within(tooltip).findByText('Tooltip description');
        const nextControl = await screen.findByRole('button', {name: 'Next control'});

        await expect(content).toBeHidden();
        await target.dispatchEvent('click', {detail: 0, clientX: 0, clientY: 0});

        await expect(content).toBeVisible();

        await nextControl.dispatchEvent('click', {detail: 0, clientX: 0, clientY: 0});

        await expect(content).toBeHidden();
    });
}

for (const {targetType, role} of [
    {targetType: 'Checkbox', role: 'checkbox'},
    {targetType: 'Switch', role: 'switch'},
    {targetType: 'RadioButton', role: 'radio'},
]) {
    test(`A touch tooltip opens on ${targetType} while the control still changes its value`, async () => {
        await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType, delay: false},
        });
        const target = await screen.findByRole(role, {name: 'Choice'});
        const tooltip = await screen.findByRole('tooltip', {includeHidden: true});
        const content = await within(tooltip).findByText('Tooltip description');

        await expect(target).not.toBeChecked();
        await target.tap();

        await expect(target).toBeChecked();
        await expect(content).toBeVisible();
        await expect(target).toHaveAccessibleDescription('Tooltip description');
    });
}

test('Activating an outside control that stops click propagation closes the touch tooltip', async () => {
    await openStoryPage({
        id: 'components-tooltip--accessible-targets',
        device: 'MOBILE_IOS',
        args: {targetType: 'Mistica button', delay: false},
    });
    const target = await screen.findByRole('button', {name: 'Action'});
    const nextControl = await screen.findByRole('button', {name: 'Next control'});
    const content = await screen.findByText('Tooltip description');
    await nextControl.evaluate((element) => {
        element.addEventListener('click', (event) => event.stopPropagation());
    });

    await target.dispatchEvent('click', {detail: 0});
    await expect(content).toBeVisible();

    await nextControl.dispatchEvent('click', {detail: 0});

    await expect(content).toBeHidden();
});

for (const {targetType, role, name} of [
    {targetType: 'Mistica button', role: 'button', name: 'Action'},
    {targetType: 'TextField', role: 'group', name: 'Name'},
    {targetType: 'Checkbox', role: 'checkbox', name: 'Choice'},
    {targetType: 'Switch', role: 'switch', name: 'Choice'},
    {targetType: 'RadioButton', role: 'radio', name: 'Choice'},
    {targetType: 'native Select', role: 'group', name: 'Choice'},
]) {
    test(`A touch tooltip on ${targetType} opens on focus-visible after a previous pointer interaction`, async () => {
        await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType, delay: false},
        });
        const target = await screen.findByRole(role, {name});
        const nextControl = await screen.findByRole('button', {name: 'Next control'});
        const content = await screen.findByText('Tooltip description');

        await nextControl.tap();
        await expect(content).toBeHidden();

        // VoiceOver can move DOM focus with :focus-visible without sending a keyboard event.
        await target.evaluate((element) => {
            const originalMatches = element.matches.bind(element);
            element.matches = (selector) => selector === ':focus-visible' || originalMatches(selector);
            (element as HTMLElement).focus();
        });

        await expect(target).toBeFocused();
        await expect(content).toBeVisible();
    });
}

for (const {targetType, name, description} of [
    {targetType: 'TextField', name: 'Name', description: 'Helper text Tooltip description'},
    {targetType: 'native Select', name: 'Choice', description: 'Tooltip description'},
    {targetType: 'custom Select', name: 'Choice', description: 'Tooltip description'},
]) {
    test(`iOS ${targetType} preserves its default width with a single browsing stop`, async () => {
        const page = await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType, delay: false},
        });
        const container = await screen.findByRole('group', {name});
        const content = await screen.findByText('Tooltip description');

        await expect(container).toHaveCount(1);
        await expect(container).toHaveAccessibleDescription(description);
        await page.keyboard.press('Tab');

        await expect(container).toBeFocused();
        await expect(content).toBeVisible();
        const bounds = await container.evaluate((element) => ({
            width: element.getBoundingClientRect().width,
            parentWidth: element.parentElement?.getBoundingClientRect().width ?? 0,
        }));
        expect(bounds.width).toBeCloseTo(bounds.parentWidth, 1);

        await page.keyboard.press('Tab');

        await expect(await screen.findByRole('button', {name: 'Next control'})).toBeFocused();
    });
}

test('iOS TextField switches between browsing and native editing without losing its value', async () => {
    const page = await openStoryPage({
        id: 'components-tooltip--accessible-targets',
        device: 'MOBILE_IOS',
        args: {targetType: 'TextField'},
    });
    const container = await screen.findByRole('group', {name: 'Name'});
    await container.focus();
    await page.keyboard.press('Enter');

    const input = await screen.findByRole('textbox', {name: 'Name'});
    await expect(input).toBeFocused();
    await expect(container).toHaveCount(0);
    await expect(input).toHaveAccessibleDescription('Helper text Tooltip description');
    await input.fill('Ana');
    await page.keyboard.press('Tab');

    await expect(await screen.findByRole('button', {name: 'Next control'})).toBeFocused();
    await expect(await screen.findByRole('group', {name: 'Name: Ana'})).toHaveCount(1);
    await expect(input).toHaveCount(0);
});

for (const targetType of ['native Select', 'custom Select']) {
    test(`iOS ${targetType} switches to its native picker and preserves the selected value`, async () => {
        await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType},
        });
        const container = await screen.findByRole('group', {name: 'Choice'});
        await container.tap();
        const select = await screen.findByRole('combobox', {name: 'Choice'});

        await expect(select).toBeFocused();
        await expect(container).toHaveCount(0);
        await select.selectOption('one');
        await (await screen.findByRole('button', {name: 'Next control'})).focus();

        await expect(await screen.findByRole('group', {name: 'Choice: One'})).toHaveCount(1);
        await expect(select).toHaveCount(0);
    });
}

for (const targetType of ['TextField', 'native Select', 'custom Select']) {
    test(`iOS ${targetType} preserves its explicit full width`, async () => {
        await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            device: 'MOBILE_IOS',
            args: {targetType, fullWidth: true},
        });
        const container = await screen.findByRole('group');
        const bounds = await container.evaluate((element) => ({
            width: element.getBoundingClientRect().width,
            parentWidth: element.parentElement?.getBoundingClientRect().width ?? 0,
        }));

        expect(bounds.width).toBeCloseTo(bounds.parentWidth, 1);
    });
}

for (const targetType of ['native button', 'Mistica button']) {
    test(`a visual-only tooltip on ${targetType} still opens with keyboard focus`, async () => {
        const page = await openStoryPage({
            id: 'components-tooltip--accessible-targets',
            args: {targetType, disableAccessibleDescription: true, delay: false},
        });
        const target = await screen.findByRole('button', {name: 'Action'});
        const content = await screen.findByText('Tooltip description');

        await expect(target).toHaveAttribute('aria-describedby', 'existing-description');
        await expect(target).toHaveAccessibleDescription('Existing description');
        await page.keyboard.press('Tab');

        await expect(target).toBeFocused();
        await expect(content).toBeVisible();
    });
}
