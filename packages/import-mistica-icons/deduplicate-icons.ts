import lodash from 'lodash';
import ICON_HEADER from './icon-header.ts';

const {escapeRegExp} = lodash;

export type SvgIcon = {skin: string; jsx: string};

export type SvgVariants = {hasVariants: boolean; source: string};

type WeightIcon = {name: string; variantsSource: string};

const getSkinCondition = (skin: string) => {
    const pattern = escapeRegExp(skin)
        .replace(/\//g, '\\/')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');

    return `skinName.match(/^${pattern}/i)`;
};

const getPrioritizedSkinCondition = (icons: Array<SvgIcon>, index: number): string => {
    const {skin, jsx} = icons[index];
    const skinPrefix = new RegExp(`^${escapeRegExp(skin)}`, 'i');
    const higherPrioritySkins = icons.slice(0, index).filter((previous) => {
        if (previous.jsx === jsx) {
            return false;
        }

        const previousPrefix = new RegExp(`^${escapeRegExp(previous.skin)}`, 'i');
        return previousPrefix.test(skin) || skinPrefix.test(previous.skin);
    });
    const condition = getSkinCondition(skin);

    if (!higherPrioritySkins.length) {
        return condition;
    }

    const exclusions = higherPrioritySkins.map(({skin}) => getSkinCondition(skin)).join(' || ');
    return `(${condition} && !(${exclusions}))`;
};

export const createSvgVariants = (icons: Array<SvgIcon>): SvgVariants => {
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

    const earlyReturns = contents.flatMap((jsx) => {
        if (jsx === fallback.jsx) {
            return [];
        }

        const conditions = specificIcons.flatMap((icon, index) =>
            icon.jsx === jsx ? [getPrioritizedSkinCondition(icons, index)] : []
        );
        return [`if (${conditions.join(' || ')}) {return ${jsx}}`];
    });

    return {hasVariants, source: [...earlyReturns, `return ${fallback.jsx}`].join('\n\n')};
};

const WEIGHT_PRIORITY = {regular: 0, light: 1, filled: 2};

/**
 * The variants source is the only part of a component that depends on the artwork, so two weights with
 * the same variants source render the same icon. The comparison runs before the component template and
 * prettier, so the duplicates are never formatted.
 */
export const deduplicateWeights = <Icon extends WeightIcon>(
    icons: Array<Icon>
): Array<Icon & {canonicalName: string}> => {
    const canonicalIcons = new Map<string, {name: string; priority: number}>();
    const entries = icons.map((icon) => {
        const match = icon.name.match(/^(.*)-(light|regular|filled)$/);

        if (!match) {
            return {icon};
        }

        const [, concept, weight] = match;
        const key = JSON.stringify([concept, icon.variantsSource]);
        const priority = WEIGHT_PRIORITY[weight as keyof typeof WEIGHT_PRIORITY];
        const canonical = canonicalIcons.get(key);

        if (!canonical || priority < canonical.priority) {
            canonicalIcons.set(key, {name: icon.name, priority});
        }

        return {icon, key};
    });

    return entries.map(({icon, key}) => {
        const canonicalName = key ? canonicalIcons.get(key)?.name : undefined;
        return {...icon, canonicalName: canonicalName ?? icon.name};
    });
};

export const createReexportSource = (canonicalName: string): string =>
    `${ICON_HEADER}export {default} from './${canonicalName}';\n`;
