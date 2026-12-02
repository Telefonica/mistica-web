import {runInNewContext} from 'node:vm';
import {createSvgVariants, deduplicateWeights} from '../deduplicate-icons';
import ICON_HEADER from '../icon-header';
import sortSkins from '../skin-priority';

const svg = (path: string) => JSON.stringify(`<svg><path d="${path}" /></svg>`);
const selectSvg = (icons: Array<{skin: string; jsx: string}>, skinName: string) => {
    const {source} = createSvgVariants(icons);
    return runInNewContext(`(() => {${source}})()`, {skinName});
};

const makeIcon = (weight: string, body = 'return <svg />;', concept = 'example') => {
    const componentName = `Icon${concept}${weight}`;
    return {
        name: `icon-${concept}-${weight}`,
        componentName,
        source: `const ${componentName} = () => {${body}};\nexport default ${componentName};\n`,
    };
};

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
        const result = deduplicateWeights(icons);

        expect(result.map(({name}) => name)).toEqual(icons.map(({name}) => name));

        for (const [index, icon] of result.entries()) {
            const expectedSource =
                weights[index] === expectedCanonicalWeight
                    ? icons[index].source
                    : `${ICON_HEADER}export {default} from './icon-example-${expectedCanonicalWeight}';\n`;
            expect(icon.source).toBe(expectedSource);
        }
    }
);

test('different concepts, artwork, or skin selection remain independent', () => {
    const icons = [
        makeIcon('light'),
        makeIcon('light', 'return <svg />;', 'other'),
        makeIcon('regular', 'return <svg viewBox="0 0 16 16" />;'),
        makeIcon('filled', 'return skinName === "Vivo" ? <svg /> : null;'),
    ];

    expect(deduplicateWeights(icons)).toEqual(icons);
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
