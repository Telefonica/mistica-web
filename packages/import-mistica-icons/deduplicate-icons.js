/**
 * @param {Array<{skin: string, jsx: string}>} icons Icons in skin matching order, fallback last.
 */
const createSvgVariants = (icons) => {
    const contents = [...new Set(icons.map(({jsx}) => jsx))];
    const hasVariants = contents.length > 1;

    if (!hasVariants) {
        return {hasVariants, source: `return ${contents[0]}`};
    }

    const specificIcons = icons.slice(0, -1);
    const fallback = icons[icons.length - 1];

    if (contents.length === icons.length) {
        const earlyReturns = specificIcons.map(
            ({skin, jsx}) => `if (skinName.match(/^${skin}/i)) {return ${jsx}}`
        );
        return {hasVariants, source: [...earlyReturns, `return ${fallback.jsx}`].join('\n\n')};
    }

    const fallbackIndex = contents.indexOf(fallback.jsx);
    const selection = specificIcons
        .map(({skin, jsx}) => `skinName.match(/^${skin}/i) ? ${contents.indexOf(jsx)} : `)
        .join('');
    const earlyReturns = contents.flatMap((jsx, index) =>
        index === fallbackIndex ? [] : [`if (variant === ${index}) {return ${jsx}}`]
    );

    return {
        hasVariants,
        source: [
            `const variant = ${selection}${fallbackIndex};`,
            ...earlyReturns,
            `return ${fallback.jsx}`,
        ].join('\n\n'),
    };
};

/**
 * @param {Array<{name: string, componentName: string, source: string}>} icons
 */
const deduplicateWeights = (icons) => {
    const canonicalIcons = new Map();

    return icons.map((icon) => {
        const concept = icon.name.match(/^(.*)-(light|regular|filled)$/)?.[1];

        if (!concept) {
            return icon;
        }

        const signature = icon.source.split(icon.componentName).join('IconComponent');
        const key = JSON.stringify([concept, signature]);
        const canonicalName = canonicalIcons.get(key);

        if (!canonicalName) {
            canonicalIcons.set(key, icon.name);
            return icon;
        }

        const header = icon.source.slice(0, icon.source.indexOf('import * as React'));
        return {...icon, source: `${header}export {default} from './${canonicalName}';\n`};
    });
};

module.exports = {createSvgVariants, deduplicateWeights};
