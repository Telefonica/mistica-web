import {test, expectScreenshot} from '../test-utils/playwright';
import {openStoryPage, screen} from '../test-utils';

const cases = [
    [
        'desktop fullWidth',
        {
            device: 'DESKTOP',
            args: {fullWidth: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop fullWidth false',
        {
            device: 'DESKTOP',
            args: {fullWidth: false},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop boxed',
        {
            device: 'DESKTOP',
            args: {boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop boxed fullWidth false',
        {
            device: 'DESKTOP',
            args: {boxed: true, fullWidth: false},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop inverse',
        {
            device: 'DESKTOP',
            args: {variantOutside: 'brand'},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop boxed inverse',
        {
            device: 'DESKTOP',
            args: {variantOutside: 'brand', boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop maxHeight',
        {
            device: 'DESKTOP',
            args: {maxHeight: 200},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop maxHeight boxed',
        {
            device: 'DESKTOP',
            args: {maxHeight: 200, boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop empty case',
        {
            device: 'DESKTOP',
            args: {numItems: 0},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop empty boxed',
        {
            device: 'DESKTOP',
            args: {numItems: 0, boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop with actions',
        {
            device: 'DESKTOP',
            args: {numItems: 6, actions: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop hideHeaders = true',
        {
            device: 'DESKTOP',
            args: {hideHeaders: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop hideHeaders = "desktop"',
        {
            device: 'DESKTOP',
            args: {hideHeaders: 'desktop'},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop hideHeaders = "mobile"',
        {
            device: 'DESKTOP',
            args: {hideHeaders: 'mobile'},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop header slot',
        {
            device: 'DESKTOP',
            args: {headerSlot: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop boxed header slot',
        {
            device: 'DESKTOP',
            args: {headerSlot: true, boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop collapse-rows with actions',
        {
            device: 'DESKTOP',
            args: {numItems: 6, responsive: 'collapse-rows', actions: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop collapse-rows with rowHeaderIndex = 2',
        {
            device: 'DESKTOP',
            args: {numItems: 6, responsive: 'collapse-rows', rowHeaderIndex: 2},
            fullPageScreenshot: true,
        },
    ],
    [
        'desktop boxed with actions',
        {
            device: 'DESKTOP',
            args: {numItems: 6, boxed: true, actions: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'desktop collapse-rows boxed with actions',
        {
            device: 'DESKTOP',
            args: {numItems: 6, boxed: true, responsive: 'collapse-rows', actions: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile',
        {
            device: 'MOBILE_IOS',
            args: {},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile boxed',
        {
            device: 'MOBILE_IOS',
            args: {boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile collapse-rows',
        {
            device: 'MOBILE_IOS',
            args: {responsive: 'collapse-rows'},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile collapse-rows boxed',
        {
            device: 'MOBILE_IOS',
            args: {responsive: 'collapse-rows', boxed: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile collapse-rows inverse',
        {
            device: 'MOBILE_IOS',
            args: {responsive: 'collapse-rows', variantOutside: 'brand'},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile collapse-rows boxed inverse',
        {
            device: 'MOBILE_IOS',
            args: {responsive: 'collapse-rows', boxed: true, variantOutside: 'brand'},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile hideHeaders = true',
        {
            device: 'MOBILE_IOS',
            args: {hideHeaders: true},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile hideHeaders = "desktop"',
        {
            device: 'MOBILE_IOS',
            args: {hideHeaders: 'desktop'},
            fullPageScreenshot: false,
        },
    ],
    [
        'mobile hideHeaders = "mobile"',
        {
            device: 'MOBILE_IOS',
            args: {hideHeaders: 'mobile'},
            fullPageScreenshot: false,
        },
    ],
    [
        'tablet with actions',
        {
            device: 'TABLET',
            args: {numItems: 6, actions: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows with actions',
        {
            device: 'TABLET',
            args: {numItems: 6, responsive: 'collapse-rows', actions: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows with rowHeaderIndex = 0',
        {
            device: 'TABLET',
            args: {numItems: 6, responsive: 'collapse-rows', rowHeader: true, rowHeaderIndex: 0},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows with rowHeaderIndex = 2',
        {
            device: 'TABLET',
            args: {numItems: 6, responsive: 'collapse-rows', rowHeader: true, rowHeaderIndex: 2},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet boxed with actions',
        {
            device: 'TABLET',
            args: {numItems: 6, boxed: true, actions: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows boxed with actions',
        {
            device: 'TABLET',
            args: {numItems: 6, boxed: true, responsive: 'collapse-rows', actions: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows boxed with hideHeaders = true',
        {
            device: 'TABLET',
            args: {numItems: 6, boxed: true, responsive: 'collapse-rows', hideHeaders: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows boxed with header slot',
        {
            device: 'TABLET',
            args: {numItems: 3, boxed: true, responsive: 'collapse-rows', headerSlot: true},
            fullPageScreenshot: true,
        },
    ],
    [
        'tablet collapse-rows boxed with rowHeaderIndex = 0',
        {
            device: 'TABLET',
            args: {
                numItems: 6,
                boxed: true,
                responsive: 'collapse-rows',
                rowHeader: true,
                rowHeaderIndex: 0,
            },
            fullPageScreenshot: true,
        },
    ],
] as const;

for (const testCase of cases) {
    const [, {device, args, fullPageScreenshot}] = testCase;
    test(`Table ${testCase[0]}`, async () => {
        const page = await openStoryPage({
            id: 'components-table--default',
            device,
            args,
        });

        await expectScreenshot(page, {...{fullPage: fullPageScreenshot}});
    });
}

const openSortableTable = (args: Record<string, unknown> = {}) =>
    openStoryPage({
        id: 'components-table--default',
        device: 'DESKTOP',
        args: {sortable: true, ...args},
    });

test('Table desktop sortable, unsorted', async () => {
    const page = await openSortableTable();

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable, sorted ascending with a press on the title', async () => {
    const page = await openSortableTable();

    // A press on the coordinates of the title, not on the button: the whole cell must sort
    const titleBox = await (await screen.findByText('Calories')).boundingBox();
    if (!titleBox) {
        throw new Error('The title of the Calories column is not visible');
    }
    await page.mouse.click(titleBox.x + titleBox.width / 2, titleBox.y + titleBox.height / 2);
    // the pointer would keep the hover background on the sorted header
    await page.mouse.move(0, 0);

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable, hover on an unsorted header', async () => {
    const page = await openSortableTable({boxed: true});

    await (await screen.findByRole('columnheader', {name: 'Tasty Factor'})).hover();

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable, keyboard focus', async () => {
    const page = await openSortableTable();

    await (await screen.findByRole('button', {name: 'Calories'})).focus();
    await page.keyboard.press('Tab');

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable with header slot, sorted descending', async () => {
    const page = await openSortableTable({headerSlot: true});

    const caloriesButton = await screen.findByRole('button', {name: 'Calories'});
    await caloriesButton.click();
    await caloriesButton.click();
    await page.mouse.move(0, 0);

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable with tooltip, hover', async () => {
    const page = await openSortableTable({sortTooltip: true});

    await (await screen.findByRole('button', {name: 'Calories'})).hover();

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop filterable, regular triggers', async () => {
    const page = await openStoryPage({
        id: 'components-table--default',
        device: 'DESKTOP',
        args: {filterable: true},
    });

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable and filterable, active filter', async () => {
    const page = await openSortableTable({filterable: true});

    await (await screen.findByRole('button', {name: 'Filter calories'})).click();
    await (await screen.findByRole('menuitemcheckbox', {name: 'Up to 300 kcal'})).click();
    await page.mouse.move(0, 0);

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable and filterable, Menu open', async () => {
    const page = await openSortableTable({filterable: true});

    await (await screen.findByRole('button', {name: 'Filter calories'})).click();
    await screen.findByRole('menuitemcheckbox', {name: 'All'});

    await expectScreenshot(page, {fullPage: false});
});

test('Table desktop sortable with tooltip and filterable, hover on the filter trigger', async () => {
    const page = await openSortableTable({filterable: true, sortTooltip: true});

    // Neither the sort hover background nor the sort tooltip shows on the filter trigger
    await (await screen.findByRole('button', {name: 'Filter calories'})).hover();

    await expectScreenshot(page, {fullPage: false});
});

const openCollapsedTable = (args: Record<string, unknown> = {}) =>
    openStoryPage({
        id: 'components-table--default',
        device: 'MOBILE_IOS',
        args: {responsive: 'collapse-rows', numItems: 3, ...args},
    });

test('Table mobile collapse-rows Controls, sortable and filterable, unsorted', async () => {
    const page = await openCollapsedTable({sortable: true, filterable: true});

    await expectScreenshot(page, {fullPage: false});
});

test('Table mobile collapse-rows Controls, sorted descending with an active filter', async () => {
    const page = await openCollapsedTable({sortable: true, filterable: true});

    await (await screen.findByRole('combobox', {name: 'Ordenar por'})).selectOption({label: 'Calories'});
    await (await screen.findByRole('button', {name: 'Ordenar descendente'})).click();

    await (await screen.findByRole('button', {name: 'Filters'})).click();
    await (await screen.findByRole('radio', {name: 'Up to 300 kcal'})).click();
    await page.keyboard.press('Escape');
    await screen.findByRole('button', {name: 'Filters, 1 applied'});

    await expectScreenshot(page, {fullPage: false});
});

test('Table mobile collapse-rows Controls, filterable only', async () => {
    const page = await openCollapsedTable({filterable: true});

    await expectScreenshot(page, {fullPage: false});
});
