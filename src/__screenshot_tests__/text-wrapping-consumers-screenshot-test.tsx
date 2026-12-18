import {test, expectScreenshot} from '../test-utils/playwright';
import {openStoryPage, screen, setRootFontSize} from '../test-utils';

const LONG_TAG = 'A long tag that must remain readable inside its parent component';

test('Table with long German headings', async () => {
    const page = await openStoryPage({
        id: 'private-table-tag-hyphenation--german-headers',
        device: 'MOBILE_IOS_SMALL',
    });

    await expectScreenshot(page);
});

for (const language of ['es-ES', 'en-US']) {
    test(`Table with long lowercase Tag labels in ${language}`, async () => {
        const page = await openStoryPage({
            id: 'private-table-tag-hyphenation--default',
            device: 'MOBILE_IOS_SMALL',
            args: {language},
        });

        await expectScreenshot(page);
    });
}

for (const {component, storyId, testId} of [
    {component: 'DataCard', storyId: 'components-cards-datacard--default', testId: 'DataCard'},
    {
        component: 'AdvancedDataCard',
        storyId: 'community-vivo-advanceddatacard--default',
        testId: 'advanced-data-card',
    },
]) {
    test(`${component} with a long tag at 200%`, async () => {
        await openStoryPage({
            id: storyId,
            device: 'MOBILE_IOS_SMALL',
            args: {headline: LONG_TAG},
        });
        await setRootFontSize(32);
        await expectScreenshot(await screen.findByTestId(testId));
    });
}

test('RadioListSheet with long tags at 200%', async () => {
    const page = await openStoryPage({
        id: 'private-sheet-presets--radio-list',
        device: 'MOBILE_IOS_SMALL',
        args: {tagLabel: 'A long tag that remains fully readable'},
    });
    await setRootFontSize(32);
    await (await screen.findByRole('button', {name: 'Open'})).click();
    const dialog = await screen.findByRole('dialog');
    await dialog.evaluate((element) => {
        element.scrollTop = 0;
    });
    await expectScreenshot(page);
});

test('Tag keeps whole words in a horizontally scrollable Table', async () => {
    const page = await openStoryPage({
        id: 'components-table--default',
        device: 'MOBILE_IOS',
    });

    const rarityHeader = await screen.findByRole('columnheader', {name: 'Rarity'});
    await rarityHeader.scrollIntoViewIfNeeded();

    await expectScreenshot(page);
});
