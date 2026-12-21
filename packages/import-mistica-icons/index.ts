import * as fs from 'node:fs';
import {join, basename} from 'node:path';
import {execSync} from 'node:child_process';
import {createRequire} from 'node:module';
import mkdirp from 'mkdirp';
import rimraf from 'rimraf';
import * as prettier from 'prettier';
import lodash from 'lodash';
import glob from 'glob';
import {createSvgVariants, deduplicateWeights, createReexportSource} from './deduplicate-icons.ts';
import ICON_HEADER from './icon-header.ts';
import sortSkins from './skin-priority.ts';

const require = createRequire(import.meta.url);
const colors: Pick<typeof import('colors'), 'yellow' | 'green'> = require('colors/safe');
// SVGR 5 exposes a CommonJS default export without TypeScript declarations.
const svgr: {
    sync: (
        source: string,
        options: {
            ref: boolean;
            titleProp: boolean;
            typescript: boolean;
            plugins: Array<string>;
        }
    ) => string;
} = require('@svgr/core').default;

const {camelCase, kebabCase, upperFirst, uniq} = lodash;
const {yellow, green} = colors;
const pascalCase = (s: string) => upperFirst(camelCase(s));

type SvgIconsInfo = Record<string, Map<string, string>>;

type IconComponentData = {
    componentName: string;
    hasVariants: boolean;
    variantsSource: string;
};

type IconKeywordsInfo = Record<string, {category?: Array<string>; keywords?: Array<string>}>;
type IconMetadata = Record<string, {category: Array<string>; keywords: Array<string>}>;

const PATH_REPO_ROOT = join(import.meta.dirname, '..', '..');
const PATH_CACHE = join(import.meta.dirname, 'node_modules', '.cache');
const PATH_MISTICA_ICONS_REPO = join(PATH_CACHE, 'mistica-icons');
const PATH_OUTPUT = join(PATH_REPO_ROOT, 'packages', 'mistica-icons', 'src', 'generated');
const PATH_OUTPUT_INDEX_FILENAME = join(PATH_OUTPUT, 'index.tsx');
/**
 * The icons live in @telefonica/mistica-icons, and they read the theme of @telefonica/mistica from
 * the narrow entry point below. The bare name of the barrel also works, but it closes a dependency
 * cycle, because the barrel exports the components that render an icon. The entry point exports leaf
 * modules only, so the load order between an icon and the barrel stops mattering.
 *
 * A federated host must share this path as well as the bare name of the barrel, or the icons of a
 * remote read a second theme context. See doc/module-federation.md.
 *
 * skinVars keeps the local name vars, so the body of an icon stays short.
 */
const MISTICA_ICON_RUNTIME_MODULE = '@telefonica/mistica/icon-runtime';
const GIT_MISTICA_ICONS_BRANCH = 'production';
const GIT_MISTICA_ICONS = 'git@github.com:Telefonica/mistica-icons.git';

const SKIN_BLACKLIST: Array<string> = [];

const checkoutMisticaIconsRepo = () => {
    mkdirp.sync(PATH_CACHE);

    if (!fs.existsSync(PATH_MISTICA_ICONS_REPO)) {
        execSync(`git clone ${GIT_MISTICA_ICONS} ${PATH_MISTICA_ICONS_REPO}`, {
            cwd: PATH_CACHE,
            stdio: 'inherit',
        });
    }

    execSync(`git fetch`, {
        cwd: PATH_MISTICA_ICONS_REPO,
        stdio: 'inherit',
    });

    execSync(`git checkout ${GIT_MISTICA_ICONS_BRANCH}`, {
        cwd: PATH_MISTICA_ICONS_REPO,
        stdio: 'inherit',
    });

    execSync(`git pull`, {
        cwd: PATH_MISTICA_ICONS_REPO,
        stdio: 'inherit',
    });
};

const getSvgIconsInfo = (): {svgIconsInfo: SvgIconsInfo; warnings: Array<string>} => {
    const warnings: Array<string> = [];
    const basePath = join(PATH_MISTICA_ICONS_REPO, 'icons');
    const skins = sortSkins(
        fs.readdirSync(basePath).filter((skin) => fs.statSync(join(basePath, skin)).isDirectory()),
        (warning) => {
            warnings.push(warning);
            console.warn(warning);
        }
    );

    const result: SvgIconsInfo = {};

    for (const skin of skins) {
        if (SKIN_BLACKLIST.includes(skin)) {
            continue;
        }

        const filenames = glob.sync(join(basePath, skin, '**/*.svg'));

        const icons = new Map<string, string>();
        filenames.forEach((filename) => {
            icons.set('icon-' + basename(filename, '.svg'), filename);
        });

        result[skin] = icons;
    }
    return {svgIconsInfo: result, warnings};
};

const getAllIconNames = (svgIconsInfo: SvgIconsInfo) => {
    const allIconNames: Array<string> = [];
    Object.entries(svgIconsInfo).forEach(([, icons]) => {
        for (const [name] of icons) {
            allIconNames.push(name);
        }
    });
    return uniq(allIconNames).sort();
};

const prettierConfigPromise = prettier.resolveConfig(import.meta.filename);

const format = async (src: string) =>
    prettier.format(src, {...(await prettierConfigPromise), parser: 'babel-ts'});

const getIconJsx = (svgFilename: string) => {
    const svgSource = fs.readFileSync(svgFilename, 'utf8');
    const jsx = svgr.sync(svgSource, {
        ref: false,
        titleProp: false,
        typescript: true,
        plugins: ['@svgr/plugin-jsx'],
    });
    // this generates a complete component, but we only need the JSX
    const matches = jsx.match(/<svg(.*)<\/svg>/);
    if (!matches) {
        throw new Error(`No SVG element found in ${svgFilename}`);
    }

    const svg = '<svg' + matches[1] + '</svg>';
    const sizeMatch = svg.match(/(width|height)={(\d+)}/);

    if (!sizeMatch) {
        throw new Error(`No SVG size found in ${svgFilename}`);
    }

    const svgSize = sizeMatch[2];
    return svg
        .replace(
            /<svg .*?>/,
            `<svg width={size} height={size} viewBox="0 0 ${svgSize} ${svgSize}" role="presentation" {...rest}>`
        )
        .replace(/fill="#?\w+"/g, 'fill={fillColor}');
};

const getIconVariants = (name: string, componentName: string, svgIconsInfo: SvgIconsInfo) => {
    const availableIcons: Array<[string, string]> = [];
    for (const skin of Object.keys(svgIconsInfo)) {
        const filename = svgIconsInfo[skin].get(name);

        if (filename !== undefined) {
            availableIcons.push([skin, filename]);
        }
    }

    console.log(
        yellow(basename(name)),
        `[${availableIcons.map(([skin]) => skin).join(', ')}] =>`,
        green(componentName)
    );

    const {hasVariants, source: variantsSource} = createSvgVariants(
        availableIcons.map(([skin, filename]) => ({skin, jsx: getIconJsx(filename)}))
    );

    return {hasVariants, variantsSource};
};

const createIconComponentSource = ({componentName, hasVariants, variantsSource}: IconComponentData) => {
    const source = `${ICON_HEADER}
    import * as React from 'react';
    import {${hasVariants ? 'useTheme, ' : ''}useThemeVariant, skinVars as vars, useIconGradient} from '${MISTICA_ICON_RUNTIME_MODULE}';

    import type {IconProps} from '${MISTICA_ICON_RUNTIME_MODULE}';

    const ${componentName} = ({color, size = 24, ...rest}: IconProps): JSX.Element => {
        const themeVariant = useThemeVariant();
        const defaultColor =
            themeVariant === 'brand' || themeVariant === 'media'
                ? vars.colors.neutralHighBrand
                : themeVariant === 'negative'
                    ? vars.colors.neutralHighNegative
                    : vars.colors.neutralHigh;

        const {fillValue: fillColor, gradientDef} = useIconGradient(color ?? defaultColor);

        ${hasVariants ? 'const {skinName} = useTheme();' : ''}

        const getSvgContent = () => {
            ${variantsSource}
        };

        const svgContent = getSvgContent();
        
        if (gradientDef) {
            return React.cloneElement(svgContent, {}, [
                <defs key="gradient-defs">{gradientDef}</defs>,
                ...React.Children.toArray(svgContent.props.children),
            ]);
        }

        return svgContent;
    };

    export default ${componentName};
    `;

    return format(source);
};

const createAllIconKeywordsSource = () => {
    const keywordsPath = join(PATH_MISTICA_ICONS_REPO, 'icons', 'icons-keywords.json');
    const keywordsSource = fs.readFileSync(keywordsPath, 'utf8');
    const keywordsMap = JSON.parse(keywordsSource) as IconKeywordsInfo;

    // map icon names to kebab case
    const result: IconMetadata = {};
    for (const [icon, data] of Object.entries(keywordsMap)) {
        const iconKey = kebabCase(icon);
        result[iconKey] = {
            category: data.category || [],
            keywords: data.keywords || [],
        };
    }

    const source = `/*
     * This file was autogenerated. Don't edit this file!
     *
     * To update, execute "yarn start" inside "import-mistica-icons"
     */

    const iconMetadata: {[key: string]: {keywords: Array<string>, category: Array<string>}} = ${JSON.stringify(result)};

    export const iconKeywords: { [key: string]: Array<string> } = Object.fromEntries(
    Object.entries(iconMetadata).map(([key, value]) => [key, value.keywords])
    );

    export const iconCategories: { [key: string]: Array<string> } = Object.fromEntries(
    Object.entries(iconMetadata).map(([key, value]) => [key, value.category])
    );

    `;

    return format(source);
};

const main = async () => {
    checkoutMisticaIconsRepo();

    const {svgIconsInfo, warnings} = getSvgIconsInfo();
    const allIconNames = getAllIconNames(svgIconsInfo);

    rimraf.sync(PATH_OUTPUT);
    mkdirp.sync(PATH_OUTPUT);

    const components: Array<[string, string]> = [];

    const icons = allIconNames.map((name) => {
        const componentName = pascalCase(name);
        const importName = kebabCase(componentName);
        components.push([componentName, importName]);
        return {name: importName, componentName, ...getIconVariants(name, componentName, svgIconsInfo)};
    });

    for (const icon of deduplicateWeights(icons)) {
        const source =
            icon.canonicalName === icon.name
                ? await createIconComponentSource(icon)
                : createReexportSource(icon.canonicalName);
        fs.writeFileSync(join(PATH_OUTPUT, `${icon.name}.tsx`), source);
    }

    const indexHeader = `/*
 * This file was autogenerated. Don't edit this file!
 *
 * To update, execute "yarn start" inside "import-mistica-icons"
 *
 * This barrel serves the repository only: the Playroom scope and the icon catalog story.
 * It is not part of the published package, and src/index.tsx must never import it.
 */
`;

    const index = components
        .sort((a, b) => (a[0].toLowerCase() > b[0].toLowerCase() ? 1 : -1))
        .map(([componentName, importName]) => `export {default as ${componentName}} from './${importName}';`)
        .join('\n');

    fs.writeFileSync(
        PATH_OUTPUT_INDEX_FILENAME,
        `${indexHeader}${index}\nexport {iconKeywords, iconCategories} from './icons-keywords';\n`,
        'utf8'
    );

    console.log();
    console.log('Generating keywords for each icon.');
    const keywordsSource = await createAllIconKeywordsSource();
    fs.writeFileSync(join(PATH_OUTPUT, 'icons-keywords.tsx'), keywordsSource);

    console.log();
    console.log(`Done! (${allIconNames.length} components).`);

    if (warnings.length) {
        console.warn(`Skin priority warnings (${warnings.length}):`);
        warnings.forEach((warning) => console.warn(warning));
    }

    console.log(`The barrel for the repository is in `, yellow(PATH_OUTPUT_INDEX_FILENAME));
    console.log('The published package needs no barrel, so src/index.tsx stays untouched.');
    console.log();
};

main();
