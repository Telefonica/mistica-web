import {test, expect} from '../test-utils/playwright';
import {openPage} from '../test-utils/browser';
import {screen, within} from '../test-utils';

import type {Locator} from '../test-utils';

type Component = 'DateField' | 'DateTimeField';
type Position = 'top' | 'center' | 'bottom';

const openDatePicker = async ({
    component,
    width = 1024,
    height = 800,
    position = 'top',
    scrollablePage = false,
}: {
    component: Component;
    width?: number;
    height?: number;
    position?: Position;
    scrollablePage?: boolean;
}) => {
    const page = await openPage({
        path: `/iframe.html?id=private-date-picker-viewport--default&args=component:${component};position:${position};scrollablePage:${scrollablePage}`,
        // Exercise the Firefox fallback with the suite's browser engine.
        userAgent: 'Mozilla/5.0 Firefox/140.0',
        viewport: {width, height},
    });
    const field = page.getByLabel('Date', {exact: true});
    await expect(field).toHaveAttribute('readonly', '');
    await field.click();
    const overlay = await screen.findByTestId('Overlay');
    const calendar = overlay.locator(':scope > div');
    await expect(calendar).toBeVisible();

    return {page, field, calendar};
};

const expectInsideViewport = async (calendar: Locator) => {
    await expect
        .poll(() =>
            calendar.evaluate((element) => {
                const bounds = element.getBoundingClientRect();
                return {
                    leftVisible: bounds.left >= 0,
                    rightVisible: bounds.right <= document.documentElement.clientWidth,
                    topVisible: bounds.top >= 0,
                    bottomVisible: bounds.bottom <= document.documentElement.clientHeight,
                };
            })
        )
        .toEqual({leftVisible: true, rightVisible: true, topVisible: true, bottomVisible: true});
};

for (const component of ['DateField', 'DateTimeField'] as const) {
    test.describe(`${component} fallback calendar`, () => {
        for (const {scenario, width, height, position} of [
            {scenario: 'right edge', width: 1024, height: 800, position: 'top'},
            {scenario: 'bottom right corner', width: 1024, height: 800, position: 'bottom'},
            {scenario: 'neither side fits', width: 1024, height: 400, position: 'center'},
            {scenario: 'narrow viewport', width: 280, height: 800, position: 'top'},
        ] as const) {
            test(`stays within the viewport: ${scenario}`, async () => {
                const {calendar} = await openDatePicker({component, width, height, position});

                await expectInsideViewport(calendar);
            });
        }

        test('opens above the field near the bottom edge', async () => {
            const {field, calendar} = await openDatePicker({component, position: 'bottom'});

            const fieldTop = await field.evaluate((element) => element.getBoundingClientRect().top);
            const calendarTopMargin = await calendar
                .locator('.rdtPicker')
                .evaluate((element) => parseFloat(getComputedStyle(element).marginTop));
            await expect
                .poll(() => calendar.evaluate((element) => element.getBoundingClientRect().bottom))
                .toBeLessThanOrEqual(fieldTop + calendarTopMargin);
        });

        test('keeps dates selectable on a scrollable page', async () => {
            const {page, calendar} = await openDatePicker({component, scrollablePage: true});

            expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(
                await page.evaluate(() => document.documentElement.clientHeight)
            );
            await expectInsideViewport(calendar);
            await (await within(calendar).findByRole('cell', {name: '15', exact: true})).click();

            await expect(page.getByLabel('Date', {exact: true})).not.toHaveValue('');
        });

        test('allows scrolling both axes when the viewport is smaller than the calendar', async () => {
            const {calendar} = await openDatePicker({component, width: 200, height: 180});

            await expectInsideViewport(calendar);
            await calendar.evaluate((element) => {
                element.scrollLeft = element.scrollWidth;
                element.scrollTop = element.scrollHeight;
            });

            await expect.poll(() => calendar.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
            await expect.poll(() => calendar.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
        });

        test('repositions when the viewport shrinks while open', async () => {
            const {page, calendar} = await openDatePicker({component, position: 'center'});
            await expectInsideViewport(calendar);

            await page.setViewportSize({width: 200, height: 180});

            await expectInsideViewport(calendar);
            await expect
                .poll(() => calendar.evaluate((element) => element.clientWidth))
                .toBeLessThanOrEqual(200);
            await expect
                .poll(() => calendar.evaluate((element) => element.clientHeight))
                .toBeLessThanOrEqual(180);
        });

        test('repositions when switching calendar views changes its height', async () => {
            const {calendar} = await openDatePicker({component, height: 400, position: 'center'});
            await expectInsideViewport(calendar);

            await calendar.locator('.rdtSwitch').first().click();

            await expect(calendar.locator('.rdtMonths')).toBeVisible();
            await expectInsideViewport(calendar);
        });
    });
}
