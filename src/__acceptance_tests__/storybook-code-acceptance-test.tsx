import fs from 'fs';
import path from 'path';
import {openPage} from '../test-utils/browser';
import {screen, waitFor} from '../test-utils';
import {test, expect} from '../test-utils/playwright';

const openCodePanel = async () => {
    const page = await openPage({
        path: '/?path=/story/components-buttons--primary-button',
        viewport: {width: 1000, height: 800},
    });
    const codeTab = await screen.findByRole('tab', {name: 'Code'});
    await codeTab.click();

    const source = await screen.findByRole('region', {name: 'Story source'});
    await waitFor(async () => {
        expect(await source.evaluate((element) => element.textContent)).toContain(
            'export const primaryButton'
        );
    });

    return {page, source};
};

test('Code shows original source after loading, reloading and switching stories', async () => {
    const {page} = await openCodePanel();

    await page.reload();

    await waitFor(async () => {
        const source = await screen.findByRole('region', {name: 'Story source'});
        expect(await source.evaluate((element) => element.textContent)).toContain(
            'export const primaryButton'
        );
    });

    await page.evaluate(() => {
        history.pushState({}, '', '/?path=/story/components-text--text-components');
        window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(async () => {
        const source = await screen.findByRole('region', {name: 'Story source'});
        const code = await source.evaluate((element) => element.textContent);
        expect(code).toContain('export const TextComponents');
        expect(code).not.toContain('export const primaryButton');
    });
});

test('Copy stays visible while scrolling and copies the complete original file', async () => {
    const {page, source} = await openCodePanel();
    const copyButton = await screen.findByRole('button', {name: 'Copy', exact: true});
    const initialButtonBounds = await copyButton.boundingBox();

    const scrollTop = await source.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        return element.scrollTop;
    });

    expect(scrollTop).toBeGreaterThan(0);
    expect(await copyButton.boundingBox()).toEqual(initialButtonBounds);
    await expect(copyButton).toBeInViewport();

    const clipboardWrites: Array<string> = [];
    await page.exposeFunction('writeStoryClipboard', (text: string) => {
        clipboardWrites.push(text);
    });
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: (text: string) =>
                    (
                        window as unknown as {writeStoryClipboard: (text: string) => Promise<void>}
                    ).writeStoryClipboard(text),
            },
        });
    });

    await copyButton.click();

    await screen.findByRole('button', {name: 'Copied', exact: true});
    const expectedSource = fs.readFileSync(
        path.resolve(__dirname, '../__stories__/button-story.tsx'),
        'utf8'
    );
    expect(clipboardWrites).toEqual([expectedSource]);
});
