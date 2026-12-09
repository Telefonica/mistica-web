import {test, expect} from '../test-utils/playwright';
import {openStoryPage, screen, setRootFontSize, waitFor} from '../test-utils';

const LONG_TEXT = 'A long label that must remain fully readable even when the available width is limited';
const DEFAULT_ROOT_FONT_SIZE = 16;
const DOUBLE_ROOT_FONT_SIZE = DEFAULT_ROOT_FONT_SIZE * 2;

for (const {titleLength, titleText, expectedPosition} of [
    {titleLength: 'short', titleText: 'Sheet title', expectedPosition: 'sticky'},
    {titleLength: 'overflowing', titleText: `${LONG_TEXT} ${LONG_TEXT}`, expectedPosition: 'relative'},
]) {
    test(`Sheet ${titleLength} title stays ${expectedPosition} at 200%`, async () => {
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

        if (expectedPosition === 'relative') {
            expect(titleBottom).toBeGreaterThan(footerTop);

            const dialog = await screen.findByRole('dialog');
            await dialog.evaluate((element, distance) => {
                element.scrollTop += distance;
            }, titleBottom - footerTop);

            await waitFor(async () => {
                const visibleTitleBottom = await title.evaluate(
                    (element) => element.getBoundingClientRect().bottom
                );
                expect(visibleTitleBottom).toBeLessThanOrEqual(footerTop);
                expect(visibleTitleBottom).toBeGreaterThan(0);
            });
        } else {
            const initialTop = await title.evaluate((element) => element.getBoundingClientRect().top);
            const dialog = await screen.findByRole('dialog');
            await dialog.evaluate((element) => {
                element.scrollTop = element.clientHeight;
            });

            const scrolledTop = await title.evaluate((element) => element.getBoundingClientRect().top);
            expect(scrolledTop).toBeCloseTo(initialTop);
        }

        await action.click();
    });
}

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

for (const mode of ['closable', 'navigable'] as const) {
    test(`Chip remains usable with a long label at 200% in ${mode} mode`, async () => {
        const page = await openStoryPage({
            id: mode === 'navigable' ? 'components-chip--navigable-chip' : 'components-chip--default',
            device: 'MOBILE_IOS_SMALL',
            args: {
                label: LONG_TEXT,
                icon: true,
                closable: mode === 'closable',
            },
        });
        await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);
        const label = await screen.findByText(LONG_TEXT);
        const labelRight = await label.evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            return {right: bounds.right, viewportWidth: document.documentElement.clientWidth};
        });
        expect(labelRight.right).toBeLessThanOrEqual(labelRight.viewportWidth);

        if (mode === 'closable') {
            const closeButton = await screen.findByRole('button');
            const closeLeft = await closeButton.evaluate((element) => element.getBoundingClientRect().left);
            expect(closeLeft).toBeGreaterThanOrEqual(labelRight.right);
            page.once('dialog', (dialog) => dialog.dismiss());
            await closeButton.click();
        } else {
            await expect(await screen.findByRole('link', {name: LONG_TEXT})).toHaveAttribute(
                'href',
                'https://example.com'
            );
        }
    });
}

for (const selection of ['single', 'multiple'] as const) {
    test(`Chip supports ${selection} selection with long labels at 200%`, async () => {
        await openStoryPage({
            id: `components-chip--${selection}-selection`,
            device: 'MOBILE_IOS_SMALL',
            args: {label: LONG_TEXT, icon: true, badge: '2'},
        });
        await setRootFontSize(DOUBLE_ROOT_FONT_SIZE);

        const option = await screen.findByRole(selection === 'single' ? 'radio' : 'checkbox', {
            name: `${LONG_TEXT} 2`,
        });
        await option.click();
        await expect(option).toBeChecked();
    });
}
