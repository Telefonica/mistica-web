import {test, expect} from '../test-utils/playwright';
import {openStoryPage, screen, waitFor} from '../test-utils';

import type {PageApi} from '../test-utils';

const openTable = (args: Record<string, unknown> = {}) =>
    openStoryPage({
        id: 'components-table--default',
        device: 'DESKTOP',
        args: {sortable: true, filterable: true, ...args},
    });

const getFocusedName = (page: PageApi) =>
    page.evaluate(() => {
        const element = document.activeElement;
        if (!element) {
            return null;
        }

        const labelledBy = element.getAttribute('aria-labelledby');
        return labelledBy
            ? document.getElementById(labelledBy)?.textContent ?? null
            : element.getAttribute('aria-label');
    });

test('Tab goes through the slot, the sort control and the filter trigger of a header cell, in this order', async () => {
    const page = await openTable({headerSlot: true});

    await (await screen.findByRole('button', {name: 'Calories info'})).focus();
    expect(await getFocusedName(page)).toBe('Calories info');

    await page.keyboard.press('Tab');
    expect(await getFocusedName(page)).toBe('Calories');

    await page.keyboard.press('Tab');
    expect(await getFocusedName(page)).toBe('Filter calories');

    await page.keyboard.press('Tab');
    expect(await getFocusedName(page)).toBe('Tasty Factor');
});

test('Enter on a sort control sorts the column', async () => {
    const page = await openTable();

    await (await screen.findByRole('button', {name: 'Tasty Factor'})).focus();
    await page.keyboard.press('Enter');

    const header = await screen.findByRole('columnheader', {name: 'Tasty Factor'});
    await waitFor(async () => {
        expect(await header.evaluate((element) => element.getAttribute('aria-sort'))).toBe('ascending');
    });
});

test('A Menu filter opens with Enter, closes with Escape, and returns the focus to the trigger', async () => {
    const page = await openTable();

    const trigger = await screen.findByRole('button', {name: 'Filter calories'});
    await trigger.focus();
    await page.keyboard.press('Enter');

    await screen.findByRole('menuitemcheckbox', {name: 'Up to 300 kcal'});
    expect(await trigger.evaluate((element) => element.getAttribute('aria-expanded'))).toBe('true');

    await page.keyboard.press('Escape');

    await waitFor(async () => {
        expect(await page.evaluate(() => document.querySelector('[role="menuitemcheckbox"]'))).toBeNull();
        expect(await getFocusedName(page)).toBe('Filter calories');
    });
    expect(await trigger.evaluate((element) => element.getAttribute('aria-expanded'))).toBe('false');
});

test('A Drawer filter returns the focus to the trigger when it closes', async () => {
    const page = await openTable();

    await (await screen.findByRole('button', {name: 'Filter rarity'})).click();
    // The Mística Drawer gives its dialog no accessible name, so the query looks for its heading
    await screen.findByRole('heading', {name: 'Filter rarity'});

    await page.keyboard.press('Escape');

    await waitFor(async () => {
        expect(await page.evaluate(() => document.querySelector('[role="dialog"]'))).toBeNull();
        expect(await getFocusedName(page)).toBe('Filter rarity');
    });
});
