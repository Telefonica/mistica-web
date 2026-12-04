import {runInNewContext} from 'node:vm';
import {createReexportSource, createSvgVariants, deduplicateWeights} from '../deduplicate-icons.ts';
import ICON_HEADER from '../icon-header.ts';
import sortSkins from '../skin-priority.ts';

const svg = (path: string) => JSON.stringify(`<svg><path d="${path}" /></svg>`);
const selectSvg = (icons: Array<{skin: string; jsx: string}>, skinName: string) => {
    const {source} = createSvgVariants(icons);
    return runInNewContext(`(() => {${source}})()`, {skinName});
};

const makeIcon = (weight: string, variantsSource = 'return <svg />;', concept = 'example') => ({
    name: `icon-${concept}-${weight}`,
    variantsSource,
});

test('identical artwork across all skins emits one SVG without a skin lookup', () => {
    const icons = ['o2', 'vivo', 'telefonica'].map((skin) => ({skin, jsx: svg('shared')}));
    const {hasVariants, source} = createSvgVariants(icons);

    expect(hasVariants).toBe(false);
    expect(source).toBe(`return ${svg('shared')}`);
    expect(selectSvg(icons, 'Unknown')).toBe('<svg><path d="shared" /></svg>');
});

describe.each([{fallbackPath: 'shared'}, {fallbackPath: 'fallback'}])(
    'partial duplicates with $fallbackPath fallback',
    ({fallbackPath}) => {
        const icons = [
            {skin: 'vivo-evolution', jsx: svg('shared')},
            {skin: 'vivo', jsx: svg('vivo')},
            {skin: 'o2', jsx: svg('shared')},
            {skin: 'telefonica', jsx: svg(fallbackPath)},
        ];

        test('each SVG is emitted once', () => {
            const {hasVariants, source} = createSvgVariants(icons);

            expect(hasVariants).toBe(true);
            expect(source.split(svg('shared')).length - 1).toBe(1);
        });

        test.each([
            {skinName: 'Vivo-evolution', expectedPath: 'shared'},
            {skinName: 'Vivo', expectedPath: 'vivo'},
            {skinName: 'Vivo-future', expectedPath: 'vivo'},
            {skinName: 'O2', expectedPath: 'shared'},
            {skinName: 'Telefonica', expectedPath: fallbackPath},
            {skinName: 'Unknown', expectedPath: fallbackPath},
        ])('$skinName selects $expectedPath', ({skinName, expectedPath}) => {
            expect(selectSvg(icons, skinName)).toBe(`<svg><path d="${expectedPath}" /></svg>`);
        });
    }
);

test('distinct artwork keeps the existing early returns', () => {
    const icons = [
        {skin: 'vivo', jsx: svg('vivo')},
        {skin: 'telefonica', jsx: svg('fallback')},
    ];
    const {source} = createSvgVariants(icons);

    expect(source).toBe(`if (skinName.match(/^vivo/i)) {return ${svg('vivo')}}\n\nreturn ${svg('fallback')}`);
});

test.each([
    {weights: ['filled', 'light', 'regular'], expectedCanonicalWeight: 'regular'},
    {weights: ['regular', 'filled', 'light'], expectedCanonicalWeight: 'regular'},
    {weights: ['filled', 'light'], expectedCanonicalWeight: 'light'},
])(
    '$weights prefer $expectedCanonicalWeight regardless of input order',
    ({weights, expectedCanonicalWeight}) => {
        const icons = weights.map((weight) => makeIcon(weight));

        expect(deduplicateWeights(icons)).toEqual(
            icons.map((icon) => ({...icon, canonicalName: `icon-example-${expectedCanonicalWeight}`}))
        );
    }
);

test('different concepts, artwork, or skin selection remain independent', () => {
    const icons = [
        makeIcon('light'),
        makeIcon('light', 'return <svg />;', 'other'),
        makeIcon('regular', 'return <svg viewBox="0 0 16 16" />;'),
        makeIcon('filled', 'return skinName === "Vivo" ? <svg /> : null;'),
    ];

    expect(deduplicateWeights(icons)).toEqual(icons.map((icon) => ({...icon, canonicalName: icon.name})));
});

test('icons without a weight suffix are their own canonical icon', () => {
    const icons = [{name: 'icon-example', variantsSource: 'return <svg />;'}, makeIcon('regular')];

    expect(deduplicateWeights(icons).map(({canonicalName}) => canonicalName)).toEqual([
        'icon-example',
        'icon-example-regular',
    ]);
});

test('a duplicate weight re-exports the canonical icon', () => {
    expect(createReexportSource('icon-example-regular')).toBe(
        `${ICON_HEADER}export {default} from './icon-example-regular';\n`
    );
});

test('explicit skin priorities put vivo-evolution before vivo and keep telefonica as fallback', () => {
    expect(sortSkins(['telefonica', 'vivo', 'vivo-evolution', 'o2', 'blau'])).toEqual([
        'vivo-evolution',
        'blau',
        'o2',
        'vivo',
        'telefonica',
    ]);
});

test('unknown skins warn and use a deterministic order without stopping generation', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const skins = ['new', 'telefonica', 'new-evolution', 'vivo-evolution', 'abc'];
    const expectedOrder = ['new-evolution', 'abc', 'new', 'vivo-evolution', 'telefonica'];

    expect(sortSkins(skins)).toEqual(expectedOrder);
    expect(warn).toHaveBeenCalledTimes(3);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Unknown icon skin "new"'));
    expect(sortSkins([...skins].reverse())).toEqual(expectedOrder);
});

test('unknown skin warnings can be collected for the final generation summary', () => {
    const warnings: Array<string> = [];

    sortSkins(['telefonica', 'new-brand'], (warning) => warnings.push(warning));

    expect(warnings).toEqual([
        'Unknown icon skin "new-brand". Add it to SKIN_SPECIFICITY to define its priority.',
    ]);
});

describe.each([{duplicateContent: false}, {duplicateContent: true}])(
    'literal skin matching with duplicateContent=$duplicateContent',
    ({duplicateContent}) => {
        test.each([
            {skin: 'brand+', unrelatedSkin: 'branddd'},
            {skin: 'brand(test)', unrelatedSkin: 'brandtest'},
            {skin: 'brand.test', unrelatedSkin: 'brandXtest'},
            {skin: 'brand[ab]', unrelatedSkin: 'branda'},
            {skin: 'brand/test', unrelatedSkin: 'brand-test'},
            {skin: 'brand\\test', unrelatedSkin: 'brandtest'},
            {skin: 'brand\nnew', unrelatedSkin: 'brandnew'},
        ])('$skin is matched as a literal prefix', ({skin, unrelatedSkin}) => {
            const icons = [
                {skin, jsx: svg('brand')},
                {skin: 'another-brand', jsx: svg(duplicateContent ? 'brand' : 'different')},
                {skin: 'telefonica', jsx: svg('fallback')},
            ];

            expect(selectSvg(icons, skin.toUpperCase())).toBe('<svg><path d="brand" /></svg>');
            expect(selectSvg(icons, `${skin}-future`)).toBe('<svg><path d="brand" /></svg>');
            expect(selectSvg(icons, unrelatedSkin)).toBe('<svg><path d="fallback" /></svg>');
        });
    }
);

test('shared artwork uses grouped skin conditions without an auxiliary variant', () => {
    const icons = [
        {skin: 'blau', jsx: svg('shared')},
        {skin: 'o2', jsx: svg('o2')},
        {skin: 'vivo', jsx: svg('shared')},
        {skin: 'telefonica', jsx: svg('fallback')},
    ];
    const {source} = createSvgVariants(icons);

    expect(source).toContain(
        `if (skinName.match(/^blau/i) || skinName.match(/^vivo/i)) {return ${svg('shared')}}`
    );
    expect(source).not.toContain('variant');
});

test('grouped artwork preserves first-match priority for every combination of three artworks', () => {
    const skins = ['vivo-evolution', 'blau', 'vivo', 'o2', 'telefonica'];
    const artworks = ['first', 'second', 'third'];
    let combinations: Array<Array<{skin: string; jsx: string}>> = [[]];

    for (const skin of skins) {
        combinations = combinations.flatMap((icons) =>
            artworks.map((artwork) => [...icons, {skin, jsx: svg(artwork)}])
        );
    }

    for (const icons of combinations) {
        for (const skinName of [
            'Vivo-evolution',
            'VIVO',
            'Vivo-future',
            'Blau',
            'O2',
            'Telefonica',
            'Unknown',
        ]) {
            const firstMatchingIcon = icons
                .slice(0, -1)
                .find(({skin}) => skinName.toLowerCase().startsWith(skin.toLowerCase()));
            const expectedIcon = firstMatchingIcon ?? icons[icons.length - 1];

            expect(selectSvg(icons, skinName)).toBe(JSON.parse(expectedIcon.jsx));
        }
    }
});
