import {test, expect} from '../test-utils/playwright';
import {openStoryPage} from '../test-utils';

[
    {regular: true, light: true},
    {regular: true, light: false},
    {regular: false, light: true},
].forEach(({regular, light}) => {
    test(`icon aliases retain their names with regular=${regular} and light=${light}`, async () => {
        const page = await openStoryPage({
            id: 'icons-catalog--catalog',
            device: 'DESKTOP',
            args: {filter: 'undo', names: true, regular, light, filled: false},
        });

        const visibleName = light ? 'IconUndoLight' : 'IconUndoRegular';
        await page.waitForFunction((name: string) => document.body.textContent?.includes(name), visibleName);
        const catalogText = await page.evaluate(() => document.body.textContent);

        if (regular) {
            expect(catalogText).toContain('IconUndoRegular');
        } else {
            expect(catalogText).not.toContain('IconUndoRegular');
        }

        if (light) {
            expect(catalogText).toContain('IconUndoLight');
        } else {
            expect(catalogText).not.toContain('IconUndoLight');
        }
    });
});
