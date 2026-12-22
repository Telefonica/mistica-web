import {test, expect} from '../test-utils/playwright';
import {openStoryPage, screen, setRootFontSize, waitFor} from '../test-utils';

const LONG_TEXT = 'A long label that must remain fully readable even when the available width is limited';
const DEFAULT_ROOT_FONT_SIZE = 16;
const DOUBLE_ROOT_FONT_SIZE = DEFAULT_ROOT_FONT_SIZE * 2;
const DESKTOP_SNACKBAR_MAX_WIDTH = 800;

for (const {language, storyId, headingNames} of [
    {
        language: 'en-US',
        storyId: 'components-table--default',
        headingNames: ['Average Price', 'Average Rating'],
    },
    {
        language: 'es-ES',
        storyId: 'components-table--default',
        headingNames: ['Average Price', 'Average Rating'],
    },
    {
        language: 'de-DE',
        storyId: 'private-table-tag-hyphenation--german-headers',
        headingNames: ['Mindestvertragslaufzeit', 'Datenübertragungsgeschwindigkeit'],
    },
]) {
    for (const fontSize of [DEFAULT_ROOT_FONT_SIZE, DOUBLE_ROOT_FONT_SIZE]) {
        test(`Table headings allow hyphenation without clipping in ${language} at font size ${fontSize}`, async () => {
            await openStoryPage({
                id: storyId,
                device: 'MOBILE_IOS_SMALL',
            });
            await setRootFontSize(fontSize);

            const table = await screen.findByTestId('Table');
            await table.evaluate((element, lang) => element.setAttribute('lang', lang), language);

            for (const headingText of headingNames) {
                const heading = await screen.findByRole('columnheader', {name: headingText});
                await heading.scrollIntoViewIfNeeded();
                await expect(heading).toBeVisible();
                await expect(heading).toHaveText(headingText);

                const layout = await heading.evaluate((element) => ({
                    hyphens: getComputedStyle(element).hyphens,
                    overflowWrap: getComputedStyle(element).overflowWrap,
                    fits: element.scrollWidth <= element.clientWidth,
                }));
                expect(layout.hyphens).toBe('auto');
                expect(layout.overflowWrap).not.toBe('anywhere');
                expect(layout.fits).toBe(true);
            }
        });
    }
}

test('Sheet short title stays sticky at 200%', async () => {
    const titleText = 'Sheet title';
    await openStoryPage({
        id: 'private-sheet-text-wrapping--default',
        device: 'MOBILE_IOS_SMALL',
        args: {title: titleText},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);
    await (await screen.findByRole('button', {name: 'Open sheet'})).click();

    const title = await screen.findByRole('heading', {name: titleText});
    const initialTop = await title.evaluate((element) => element.getBoundingClientRect().top);
    const dialog = await screen.findByRole('dialog');
    await dialog.evaluate((element) => {
        element.scrollTop = element.clientHeight;
    });

    const scrolledTop = await title.evaluate((element) => element.getBoundingClientRect().top);
    expect(scrolledTop).toBeCloseTo(initialTop);
    await (await screen.findByRole('button', {name: 'Continue'})).click();
});

test('Sheet overflowing title scrolls above the footer at 200%', async () => {
    const titleText = `${LONG_TEXT} ${LONG_TEXT}`;
    await openStoryPage({
        id: 'private-sheet-text-wrapping--default',
        device: 'MOBILE_IOS_SMALL',
        args: {title: titleText},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);
    await (await screen.findByRole('button', {name: 'Open sheet'})).click();

    const title = await screen.findByRole('heading', {name: titleText});
    const action = await screen.findByRole('button', {name: 'Continue'});
    const footerTop = await action.evaluate((element) => element.getBoundingClientRect().top);
    const titleBottom = await title.evaluate((element) => element.getBoundingClientRect().bottom);
    expect(titleBottom).toBeGreaterThan(footerTop);

    const dialog = await screen.findByRole('dialog');
    await dialog.evaluate((element, distance) => {
        element.scrollTop += distance;
    }, titleBottom - footerTop);

    await waitFor(async () => {
        const visibleTitleBottom = await title.evaluate((element) => element.getBoundingClientRect().bottom);
        expect(visibleTitleBottom).toBeLessThanOrEqual(footerTop);
        expect(visibleTitleBottom).toBeGreaterThan(0);
    });

    await action.click();
});

test('Sheet releases a multiline title before it crowds out the body', async () => {
    const titleText = 'A medium title on several lines';
    await openStoryPage({
        id: 'private-sheet-text-wrapping--default',
        device: 'MOBILE_IOS_SMALL',
        args: {title: titleText},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);
    await (await screen.findByRole('button', {name: 'Open sheet'})).click();

    const title = await screen.findByRole('heading', {name: titleText});
    const action = await screen.findByRole('button', {name: 'Continue'});
    const footerTop = await action.evaluate((element) => element.getBoundingClientRect().top);
    const titleBottom = await title.evaluate((element) => element.getBoundingClientRect().bottom);
    expect(titleBottom).toBeLessThan(footerTop);

    const initialTop = await title.evaluate((element) => element.getBoundingClientRect().top);
    const dialog = await screen.findByRole('dialog');
    await dialog.evaluate((element) => {
        element.scrollTop = element.clientHeight;
    });
    await waitFor(async () => {
        expect(await title.evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(
            initialTop
        );
    });
});

test('Snackbar keeps its long action usable at 200%', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_IOS_SMALL',
        args: {message: LONG_TEXT, buttonText: LONG_TEXT, persistent: true, dismiss: true},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);
    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();

    const action = await screen.findByRole('button', {name: LONG_TEXT});
    await expect(action).toBeVisible();
    const layout = await action.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return {
            fits: element.scrollWidth <= element.clientWidth,
            right: bounds.right,
            viewportWidth: document.documentElement.clientWidth,
            text: element.textContent,
        };
    });

    expect(layout.fits).toBe(true);
    expect(layout.right).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.text).toBe(LONG_TEXT);
    await action.click();
});

test('Closable Chip remains usable with a long label at 200%', async () => {
    const page = await openStoryPage({
        id: 'components-chip--default',
        device: 'MOBILE_IOS_SMALL',
        args: {label: LONG_TEXT, icon: true, closable: true},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);

    const label = await screen.findByText(LONG_TEXT);
    const labelBounds = await label.evaluate((element) => ({
        right: element.getBoundingClientRect().right,
        viewportWidth: document.documentElement.clientWidth,
    }));
    expect(labelBounds.right).toBeLessThanOrEqual(labelBounds.viewportWidth);

    const closeButton = await screen.findByRole('button');
    const closeLeft = await closeButton.evaluate((element) => element.getBoundingClientRect().left);
    expect(closeLeft).toBeGreaterThanOrEqual(labelBounds.right);
    page.once('dialog', (dialog) => dialog.dismiss());
    await closeButton.click();
});

test('Navigable Chip retains its link with a long label at 200%', async () => {
    await openStoryPage({
        id: 'components-chip--navigable-chip',
        device: 'MOBILE_IOS_SMALL',
        args: {label: LONG_TEXT, icon: true},
    });
    await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);

    const label = await screen.findByText(LONG_TEXT);
    const labelBounds = await label.evaluate((element) => ({
        right: element.getBoundingClientRect().right,
        viewportWidth: document.documentElement.clientWidth,
    }));
    expect(labelBounds.right).toBeLessThanOrEqual(labelBounds.viewportWidth);

    await expect(await screen.findByRole('link', {name: LONG_TEXT})).toHaveAttribute(
        'href',
        'https://example.com'
    );
});

for (const {selection, role} of [
    {selection: 'single', role: 'radio'},
    {selection: 'multiple', role: 'checkbox'},
] as const) {
    test(`Chip supports ${selection} selection with long labels at 200%`, async () => {
        await openStoryPage({
            id: `components-chip--${selection}-selection`,
            device: 'MOBILE_IOS_SMALL',
            args: {label: LONG_TEXT, icon: true, badge: '2'},
        });
        await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);

        const option = await screen.findByRole(role, {
            name: `${LONG_TEXT} 2`,
        });
        await option.click();
        await expect(option).toBeChecked();
    });
}

for (const fontSize of [DEFAULT_ROOT_FONT_SIZE, DOUBLE_ROOT_FONT_SIZE]) {
    test(`Tag reserves whole words in a scrollable Table at font size ${fontSize}`, async () => {
        await openStoryPage({id: 'components-table--default', device: 'MOBILE_IOS'});
        await setRootFontSize(fontSize);

        const table = await screen.findByTestId('Table');
        const scrollable = await table.evaluate((element) => element.scrollWidth > element.clientWidth);
        expect(scrollable).toBe(true);

        const tag = (await screen.findAllByTestId('Tag'))[0];
        await tag.scrollIntoViewIfNeeded();
        const label = (await screen.findAllByText('Common'))[0];
        const labelLayout = await label.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const bounds = element.getBoundingClientRect();
            return {lines: range.getClientRects().length, left: bounds.left, right: bounds.right};
        });
        const tagLayout = await tag.evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            return {left: bounds.left, right: bounds.right, viewport: document.documentElement.clientWidth};
        });

        expect(labelLayout.lines).toBe(1);
        expect(labelLayout.left).toBeGreaterThanOrEqual(tagLayout.left);
        expect(labelLayout.right).toBeLessThanOrEqual(tagLayout.right);
        expect(Math.round(tagLayout.left)).toBeGreaterThanOrEqual(0);
        expect(Math.round(tagLayout.right)).toBeLessThanOrEqual(tagLayout.viewport);
    });
}

for (const small of [false, true]) {
    test(`Tag wraps an unbroken label outside Table at 200%, small=${small}`, async () => {
        const labelText = 'Supercalifragilisticexpialidocious'.repeat(4);
        await openStoryPage({
            id: 'components-tag--default',
            device: 'MOBILE_IOS_SMALL',
            args: {label: labelText, small, icon: true, badge: '1'},
        });
        await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);

        const tag = (await screen.findAllByTestId('Tag'))[0];
        const layout = await tag.evaluate((element) => ({
            fits: element.scrollWidth <= element.clientWidth,
            right: element.getBoundingClientRect().right,
            viewport: document.documentElement.clientWidth,
        }));

        expect(layout.fits).toBe(true);
        expect(layout.right).toBeLessThanOrEqual(layout.viewport);
        await expect(tag).toHaveText(labelText + '1');
    });
}

for (const fontSize of [DEFAULT_ROOT_FONT_SIZE, DOUBLE_ROOT_FONT_SIZE]) {
    test(`Snackbar keeps its width limit and action usable on a wide desktop at font size ${fontSize}`, async () => {
        const actionText = `${LONG_TEXT} ${LONG_TEXT}`;
        await openStoryPage({
            id: 'components-snackbar--default',
            device: 'EXTRA_LARGE_DESKTOP',
            args: {message: LONG_TEXT, buttonText: actionText, persistent: true, dismiss: true},
        });
        await setRootFontSize(fontSize);
        await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();

        const snackbar = await screen.findByRole('alert');
        const layout = await snackbar.evaluate((element) => ({
            width: parseFloat(getComputedStyle(element).width),
            fits: element.scrollWidth <= element.clientWidth,
        }));
        expect(layout.width).toBeLessThanOrEqual(DESKTOP_SNACKBAR_MAX_WIDTH);
        expect(layout.fits).toBe(true);

        const action = await screen.findByRole('button', {name: actionText});
        await expect(action).toBeVisible();
        await action.click();
        await expect(snackbar).toBeHidden();
    });
}
