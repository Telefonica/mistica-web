import * as React from 'react';
import {Box, ResponsiveLayout, Text} from '@telefonica/mistica';
import {kebabCase, camelCase, upperFirst, sortBy} from 'lodash';
import {iconKeywords, iconCategories} from '@telefonica/mistica-icons/keywords';

import type {IconProps, ThemeVariant} from '@telefonica/mistica';

type Variant = React.ComponentProps<typeof ThemeVariant>['variant'];

/**
 * './path/icon-name-filled.tsx' => 'IconNameFilled'
 */
const fileNameToComponentName = (fileName: string) => {
    const lastSlashIdx = fileName.lastIndexOf('/');
    return upperFirst(camelCase(fileName.slice(lastSlashIdx + 1).replace('.tsx', '')));
};

const iconModules = import.meta.glob(
    ['../generated/icon-*.tsx', '!../generated/index.tsx', '!../generated/icons-keywords.tsx'],
    {eager: true}
);

// require all icons
const misticaIcons = Object.entries(iconModules).map(([id, module]) => {
    return {
        component: (module as {default: React.ComponentType<IconProps>}).default,
        componentName: fileNameToComponentName(id),
    };
});

const availableCategories = ['All', ...new Set(sortBy(Object.values(iconCategories).flat()))];

export default {
    title: 'Icons/Catalog',
    argTypes: {
        size: {
            control: {type: 'range', min: 16, max: 48, step: 4},
        },
        category: {
            control: {type: 'select'},
            options: availableCategories,
        },
        variantOutside: {
            options: ['default', 'brand', 'negative', 'alternative'],
            control: {type: 'select'},
        },
        gradient: {
            control: {type: 'boolean'},
        },
    },
    parameters: {
        fullScreen: true,
    },
};

type Args = {
    category: string;
    filter: string;
    size: number;
    regular: boolean;
    light: boolean;
    filled: boolean;
    variantOutside: Variant;
    names: boolean;
    background: boolean;
    gradient: boolean;
};

export const Catalog: StoryComponent<Args> = ({
    category,
    filter,
    size,
    regular,
    light,
    filled,
    variantOutside,
    names,
    background,
    gradient,
}) => {
    const getRealName = (name: string) => name.replace(/^Icon/, '').replace(/(Regular|Filled|Light)$/, '');
    const getTypeSortValue = (name: string) => {
        if (name.endsWith('Regular')) {
            return 0;
        }
        if (name.endsWith('Light')) {
            return 1;
        }
        return 2;
    };

    const filterIcon = (name: string): boolean => {
        if (!filled && name.endsWith('Filled')) {
            return false;
        }
        if (!light && name.endsWith('Light')) {
            return false;
        }
        if (!regular && name.endsWith('Regular')) {
            return false;
        }

        const realName = getRealName(name);
        const iconKeywordsData = iconKeywords[kebabCase(realName)];
        const iconCategoriesData = iconCategories[kebabCase(realName)];

        if (category && category !== 'All') {
            const categories = iconCategoriesData || [];

            if (!categories.includes(category)) {
                return false;
            }
        }

        if (filter) {
            const keywords = iconKeywordsData || [];
            const categories = iconCategoriesData || [];
            const allSearchableTerms = [...keywords, ...categories, realName.toLowerCase()];
            return allSearchableTerms.some((key) => key.toLowerCase().includes(filter.toLowerCase()));
        }

        return true;
    };

    const compareNames = (a: string, b: string): number => {
        const realA = getRealName(a);
        const realB = getRealName(b);
        if (realA < realB) {
            return -1;
        }
        if (realA > realB) {
            return 1;
        }
        return getTypeSortValue(a) < getTypeSortValue(b) ? -1 : 1;
    };

    const breakName = (name: string) =>
        kebabCase(name)
            .split('-')
            .map(upperFirst)
            .map((part, i) => (
                <span key={i}>
                    {part}
                    <wbr />
                </span>
            ));

    const iconBackgroundColor = background ? '#aaa' : 'none';
    const gradientColor = 'linear-gradient(225deg, #AE42E4 17.51%, #BD4AFF 38.3%, #EF7E9C 82.5%)';

    return (
        <ResponsiveLayout fullWidth variant={variantOutside}>
            {misticaIcons
                .filter(({componentName}) => filterIcon(componentName))
                .sort((a, b) => compareNames(a.componentName, b.componentName))
                .map(({component: Icon, componentName}) => (
                    <div
                        key={componentName}
                        style={{display: 'inline-block', verticalAlign: 'top', textAlign: 'center'}}
                    >
                        <div
                            style={{
                                textAlign: 'center',
                                padding: 16,
                                width: size,
                                minWidth: names ? 100 : 0,
                            }}
                        >
                            <div
                                style={{
                                    width: size,
                                    margin: 'auto',
                                    background: iconBackgroundColor,
                                    fontSize: 0,
                                }}
                            >
                                <Icon size={size} color={gradient ? gradientColor : undefined} />
                            </div>
                            {names && (
                                <Box paddingTop={8}>
                                    <Text size={13}>{breakName(componentName)}</Text>
                                </Box>
                            )}
                        </div>
                    </div>
                ))}
        </ResponsiveLayout>
    );
};

Catalog.args = {
    category: 'All',
    filter: '',
    size: 24,
    regular: true,
    light: true,
    filled: true,
    variantOutside: 'default',
    names: true,
    background: false,
    gradient: false,
};
