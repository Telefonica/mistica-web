import {openStoryPage, screen} from '../test-utils';
import assert from 'assert';

const MINIMUM_GAP = 16;

test.each([false, true].flatMap((wrap) => [false, true].map((legacySpacing) => ({wrap, legacySpacing}))))(
    'Inline aligns children at the end with wrap=$wrap legacySpacing=$legacySpacing',
    async ({wrap, legacySpacing}) => {
        const page = await openStoryPage({
            id: 'layout-inline--default',
            args: {justifyContent: 'end', space: `${MINIMUM_GAP}px`, wrap, fullWidth: false},
        });

        const inline = await screen.findByTestId('Inline');

        if (legacySpacing) {
            await page.evaluate(() => {
                for (const sheet of Array.from(document.styleSheets)) {
                    const rules = Array.from(sheet.cssRules);
                    for (let index = rules.length - 1; index >= 0; index--) {
                        const rule = rules[index];
                        if (
                            rule instanceof CSSSupportsRule &&
                            rule.conditionText === '(display: flex) and (gap: 0px)'
                        ) {
                            sheet.deleteRule(index);
                        }
                    }
                }
            });
        }

        const bounds = await inline.evaluate((element) => {
            const container = element.getBoundingClientRect();
            const parent = element.parentElement?.getBoundingClientRect();
            const children = Array.from(element.children)
                .map((child) => child.getBoundingClientRect())
                .filter((child) => child.width > 0);
            const [first, second] = children;
            const last = children[children.length - 1];

            return {
                parentEnd: parent?.right,
                containerEnd: container.right,
                lastChildEnd: last.right,
                gap: second.left - first.right,
                marginLeft: getComputedStyle(element).marginLeft,
            };
        });

        assert(bounds.parentEnd !== undefined);

        expect(bounds.containerEnd).toBeCloseTo(bounds.parentEnd);
        expect(bounds.lastChildEnd).toBeCloseTo(bounds.parentEnd);
        expect(bounds.gap).toBeCloseTo(MINIMUM_GAP);
        expect(bounds.marginLeft).toBe(legacySpacing ? `-${MINIMUM_GAP}px` : '0px');
    }
);

test.each`
    space        | expectedJustifyContent
    ${'16px'}    | ${'normal'}
    ${'between'} | ${'space-between'}
    ${'around'}  | ${'space-around'}
    ${'evenly'}  | ${'space-evenly'}
`('Inline preserves $space without justifyContent', async ({space, expectedJustifyContent}) => {
    await openStoryPage({id: 'layout-inline--default', args: {space}});

    const inline = await screen.findByTestId('Inline');
    expect(await inline.evaluate((element) => getComputedStyle(element).justifyContent)).toBe(
        expectedJustifyContent
    );
    expect(await inline.evaluate((element) => element.getAttribute('style'))).not.toContain(
        'justify-content'
    );
});

test.each(['between', 'around', 'evenly'].flatMap((space) => [false, true].map((wrap) => ({space, wrap}))))(
    'Inline preserves deprecated space=$space when migrating to justifyContent with wrap=$wrap',
    async ({space, wrap}) => {
        const getChildBounds = async () => {
            const inline = await screen.findByTestId('Inline');
            await inline.evaluate(() => document.fonts.ready.then(() => undefined));

            return inline.evaluate((element) =>
                Array.from(element.children)
                    .map((child) => child.getBoundingClientRect())
                    .filter((child) => child.width > 0)
                    .map(({left, right}) => ({left, right}))
            );
        };

        await openStoryPage({id: 'layout-inline--default', args: {space, wrap}});
        const deprecatedChildBounds = await getChildBounds();

        await openStoryPage({
            id: 'layout-inline--default',
            args: {space: '0px', justifyContent: `space-${space}`, wrap},
        });
        const migratedChildBounds = await getChildBounds();

        expect(migratedChildBounds).toEqual(deprecatedChildBounds);
    }
);
