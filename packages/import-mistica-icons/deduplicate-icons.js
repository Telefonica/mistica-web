const {escapeRegExp} = require('lodash');
const ICON_HEADER = require('./icon-header');

/** @param {string} skin */
const getSkinCondition = (skin) => {
    const pattern = escapeRegExp(skin)
        .replace(/\//g, '\\/')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

    return `skinName.match(/^${pattern}/i)`;
};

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
            ({skin, jsx}) => `if (${getSkinCondition(skin)}) {return ${jsx}}`
        );
        return {hasVariants, source: [...earlyReturns, `return ${fallback.jsx}`].join('\n\n')};
    }

    const fallbackIndex = contents.indexOf(fallback.jsx);
    const selection = specificIcons
        .map(
            ({skin, jsx}, index) =>
                `${index === 0 ? '' : 'else '}if (${getSkinCondition(skin)}) {variant = ${contents.indexOf(jsx)};}`
        )
        .join('\n');
    const earlyReturns = contents.flatMap((jsx, index) =>
        index === fallbackIndex ? [] : [`if (variant === ${index}) {return ${jsx}}`]
    );

    return {
        hasVariants,
        source: [
            `let variant = ${fallbackIndex};`,
            selection,
            ...earlyReturns,
            `return ${fallback.jsx}`,
        ].join('\n\n'),
    };
};

const WEIGHT_PRIORITY = {regular: 0, light: 1, filled: 2};

/**
 * The variants source is the only part of a component that depends on the artwork, so two weights with
 * the same variants source render the same icon. The comparison runs before the component template and
 * prettier, so the duplicates are never formatted.
 *
 * @template {{name: string, variantsSource: string}} Icon
 * @param {Array<Icon>} icons
 * @returns {Array<Icon & {canonicalName: string}>} canonicalName is the name of the icon to render, which
 * is the icon itself when no weight with a higher priority has the same artwork.
 */
const deduplicateWeights = (icons) => {
    const canonicalIcons = new Map();
    const entries = icons.map((icon) => {
        const match = icon.name.match(/^(.*)-(light|regular|filled)$/);

        if (!match) {
            return {icon};
        }

        const [, concept, weight] = match;
        const key = JSON.stringify([concept, icon.variantsSource]);
        const priority = WEIGHT_PRIORITY[weight];
        const canonical = canonicalIcons.get(key);

        if (!canonical || priority < canonical.priority) {
            canonicalIcons.set(key, {name: icon.name, priority});
        }

        return {icon, key};
    });

    return entries.map(({icon, key}) => ({
        ...icon,
        canonicalName: canonicalIcons.get(key)?.name ?? icon.name,
    }));
};

/** @param {string} canonicalName */
const createReexportSource = (canonicalName) => `${ICON_HEADER}export {default} from './${canonicalName}';\n`;

module.exports = {createSvgVariants, deduplicateWeights, createReexportSource};
