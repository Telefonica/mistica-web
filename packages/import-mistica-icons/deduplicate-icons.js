const ICON_HEADER = require('./icon-header');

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

const WEIGHT_PRIORITY = {regular: 0, light: 1, filled: 2};

/**
 * @param {Array<{name: string, componentName: string, source: string}>} icons
 */
const deduplicateWeights = (icons) => {
    const canonicalIcons = new Map();
    const entries = icons.map((icon) => {
        const match = icon.name.match(/^(.*)-(light|regular|filled)$/);

        if (!match) {
            return {icon};
        }

        const [, concept, weight] = match;
        const signature = icon.source.split(icon.componentName).join('IconComponent');
        const key = JSON.stringify([concept, signature]);
        const priority = WEIGHT_PRIORITY[weight];
        const canonical = canonicalIcons.get(key);

        if (!canonical || priority < canonical.priority) {
            canonicalIcons.set(key, {name: icon.name, priority});
        }

        return {icon, key};
    });

    return entries.map(({icon, key}) => {
        const canonical = canonicalIcons.get(key);

        if (!canonical || canonical.name === icon.name) {
            return icon;
        }

        return {...icon, source: `${ICON_HEADER}export {default} from './${canonical.name}';\n`};
    });
};

module.exports = {createSvgVariants, deduplicateWeights};
