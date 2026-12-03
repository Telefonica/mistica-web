import * as React from 'react';
import {
    ResponsiveLayout,
    Box,
    Table,
    Tag,
    Tooltip,
    Touchable,
    Checkbox,
    Stack,
    Chip,
    Inline,
    SearchField,
} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import IconInformationRegular from '@telefonica/mistica-icons/icon-information-regular';

import type {Variant} from '../theme-variant-context';
import type {TableFilterColumn, TableFiltering, TableFilterValues} from '..';

export default {
    title: 'Components/Table',
    parameters: {fullScreen: true},
};

const foodList = [
    ['Slice of pizza', '450', '95%', '5,00€', <Tag>Common</Tag>, '8/10'],
    ['Hamburger', '350', '87%', '3,50€', <Tag>Common</Tag>, '7.5/10'],
    ['Salad', '150', '70%', '4,00€', <Tag>Common</Tag>, '6/10'],
    ['Sushi', '200', '90%', '12,00€', <Tag type="warning">Rare</Tag>, '9/10'],
    ['Ice cream', '350', '95%', '3,00€', <Tag>Common</Tag>, '8/10'],
    ['Cake', '500', '90%', '5,00€', <Tag>Common</Tag>, '8/10'],
    ['Pasta', '300', '80%', '6,00€', <Tag>Common</Tag>, '7/10'],
    ['Fries', '250', '85%', '2,50€', <Tag>Common</Tag>, '7/10'],
    ['Hot dog', '400', '80%', '4,00€', <Tag>Common</Tag>, '7/10'],
    ['Steak', '600', '95%', '15,00€', <Tag type="warning">Rare</Tag>, '9/10'],
    ['Ramen', '400', '85%', '10,00€', <Tag type="warning">Rare</Tag>, '8/10'],
    ['Pancakes', '350', '90%', '4,00€', <Tag>Common</Tag>, '8/10'],
    ['Tacos', '300', '85%', '8,00€', <Tag>Common</Tag>, '7/10'],
    ['Donuts', '300', '95%', '2,00€', <Tag>Common</Tag>, '8/10'],
    ['Soup', '200', '80%', '3,00€', <Tag>Common</Tag>, '6/10'],
    ['Curry', '400', '90%', '9,00€', <Tag>Common</Tag>, '8/10'],
    ['Fish and chips', '500', '85%', '7,00€', <Tag>Common</Tag>, '7/10'],
    ['Burger', '350', '85%', '4,00€', <Tag>Common</Tag>, '7/10'],
    ['Kebab', '500', '90%', '6,00€', <Tag>Common</Tag>, '8/10'],
    ['Waffles', '400', '95%', '5,00€', <Tag>Common</Tag>, '8/10'],
    ['Pretzel', '300', '85%', '2,50€', <Tag>Common</Tag>, '7/10'],
    ['Cheeseburger', '450', '85%', '5,00€', <Tag>Common</Tag>, '7/10'],
    ['Nachos', '300', '80%', '3,00€', <Tag>Common</Tag>, '6/10'],
    ['Lasagna', '500', '90%', '8,00€', <Tag>Common</Tag>, '8/10'],
];

type Args = {
    variantOutside: Variant;
    boxed: boolean;
    responsive: 'scroll' | 'collapse-rows';
    fullWidth: boolean;
    scrollOverResponsiveLayout: boolean;
    maxHeight: string | undefined;
    numItems: number;
    emptyCase: string;
    columnTextAlign: Array<'left' | 'right' | 'center'>;
    rowVerticalAlign: 'top' | 'middle';
    columnWidth: Array<number | string>;
    actions: boolean;
    hideHeaders: 'true' | 'false' | 'mobile' | 'desktop';
    rowHeader: boolean;
    rowHeaderIndex: number;
    headerSlot: boolean;
    filtering: 'none' | 'internal' | 'external';
    filterByName: boolean;
};

const NAME_COLUMN = 0;
const RARITY_COLUMN = 4;
const rarityOptions = ['Common', 'Rare'];

const getRarity = (row: ReadonlyArray<React.ReactNode>): string =>
    React.isValidElement<{children: string}>(row[RARITY_COLUMN]) ? row[RARITY_COLUMN].props.children : '';

type RarityFilterPanelProps = {
    value: ReadonlyArray<string>;
    onChange: (value: ReadonlyArray<string>) => void;
};

const RarityFilterPanel = ({value, onChange}: RarityFilterPanelProps) => (
    <Box padding={16}>
        <Stack space={16}>
            {rarityOptions.map((option) => (
                <Checkbox
                    key={option}
                    name={`rarity-${option}`}
                    checked={value.includes(option)}
                    onChange={(checked) =>
                        onChange(checked ? [...value, option] : value.filter((item) => item !== option))
                    }
                >
                    {option}
                </Checkbox>
            ))}
        </Stack>
    </Box>
);

const caloriesHeaderSlot = (
    <Tooltip
        description="Kilocalories per serving"
        target={
            <Touchable onPress={() => {}} aria-label="Calories info">
                <IconInformationRegular size={16} style={{display: 'block'}} />
            </Touchable>
        }
    />
);

export const Default: StoryComponent<Args> = ({
    variantOutside,
    boxed,
    responsive,
    fullWidth,
    scrollOverResponsiveLayout,
    maxHeight,
    numItems,
    emptyCase,
    columnTextAlign,
    rowVerticalAlign,
    columnWidth,
    actions,
    hideHeaders,
    rowHeader,
    rowHeaderIndex,
    headerSlot,
    filtering,
    filterByName,
}) => {
    const [externalFilters, setExternalFilters] = React.useState<TableFilterValues>({});
    const externalRarityFilter = (externalFilters[RARITY_COLUMN] as ReadonlyArray<string> | undefined) ?? [];

    const items = foodList.slice(0, numItems);

    const rarityFilter: TableFilterColumn = {
        renderPanel: ({value = [], onChange}) => <RarityFilterPanel value={value} onChange={onChange} />,
        match: ({value, rowIndex}) => value.includes(getRarity(items[rowIndex])),
    };

    const nameFilter: TableFilterColumn = {
        renderPanel: ({value = '', onChange}) => (
            <Box padding={16}>
                <SearchField name="food" label="Search food" value={value} onChangeValue={onChange} />
            </Box>
        ),
        match: ({value, cell}) => String(cell).toLowerCase().includes(value.toLowerCase()),
    };

    const filterColumns: TableFiltering['columns'] = filterByName
        ? {[NAME_COLUMN]: nameFilter, [RARITY_COLUMN]: rarityFilter}
        : {[RARITY_COLUMN]: rarityFilter};

    const getFilteringProp = (): TableFiltering | undefined => {
        if (filtering === 'internal') {
            return {mode: 'internal', columns: filterColumns};
        }
        if (filtering === 'external') {
            return {
                mode: 'external',
                value: externalFilters,
                onChange: setExternalFilters,
                columns: filterColumns,
            };
        }
        return undefined;
    };

    return (
        <ResponsiveLayout variant={variantOutside}>
            <Box paddingY={24}>
                {filtering === 'external' && (
                    <Box paddingBottom={16}>
                        <Inline space={8} alignItems="center">
                            {rarityOptions.map((option) => (
                                <Chip
                                    key={option}
                                    active={externalRarityFilter.includes(option)}
                                    onPress={() =>
                                        setExternalFilters({
                                            ...externalFilters,
                                            [RARITY_COLUMN]: externalRarityFilter.includes(option)
                                                ? externalRarityFilter.filter((item) => item !== option)
                                                : [...externalRarityFilter, option],
                                        })
                                    }
                                >
                                    {option}
                                </Chip>
                            ))}
                        </Inline>
                    </Box>
                )}
                <Table
                    fullWidth={fullWidth}
                    maxHeight={maxHeight}
                    responsive={responsive}
                    boxed={boxed}
                    heading={[
                        'Type of food',
                        headerSlot ? {title: 'Calories', slot: caloriesHeaderSlot} : 'Calories',
                        'Tasty Factor',
                        'Average Price',
                        'Rarity',
                        'Average Rating',
                    ]}
                    columnTextAlign={columnTextAlign}
                    columnWidth={columnWidth}
                    rowVerticalAlign={rowVerticalAlign}
                    rowHeaderIndex={rowHeader ? rowHeaderIndex : undefined}
                    filtering={getFilteringProp()}
                    content={items.map((row, index) => {
                        const actionsCount = actions ? (index + 1) % 3 : 0;
                        return actionsCount === 0
                            ? row
                            : {
                                  cells: row,
                                  actions: Array.from({length: actionsCount}, (_, id) => ({
                                      onPress: () => {},
                                      Icon: IconLightningRegular,
                                      label: `row-${index}-action-${id}`,
                                  })),
                              };
                    })}
                    emptyCase={emptyCase}
                    scrollOverResponsiveLayout={scrollOverResponsiveLayout}
                    hideHeaders={
                        hideHeaders === 'true' || hideHeaders === 'false'
                            ? hideHeaders === 'true'
                            : hideHeaders
                    }
                />
            </Box>
        </ResponsiveLayout>
    );
};

Default.storyName = 'Table';
Default.args = {
    variantOutside: 'default',
    boxed: false,
    responsive: 'scroll',
    fullWidth: true,
    scrollOverResponsiveLayout: true,
    maxHeight: undefined,
    numItems: 5,
    emptyCase: 'No food items found',
    columnTextAlign: ['left', 'right', 'right', 'right', 'center', 'right'],
    rowVerticalAlign: 'middle',
    columnWidth: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
    actions: false,
    hideHeaders: 'false',
    rowHeader: false,
    rowHeaderIndex: 0,
    headerSlot: false,
    filtering: 'none',
    filterByName: false,
};
Default.argTypes = {
    filtering: {
        options: ['none', 'internal', 'external'],
        control: {type: 'select'},
    },
    filterByName: {if: {arg: 'filtering', neq: 'none'}},
    variantOutside: {
        options: ['default', 'brand', 'negative', 'alternative'],
        control: {type: 'select'},
    },
    responsive: {
        options: ['scroll', 'collapse-rows'],
        control: {type: 'select'},
    },
    maxHeight: {
        control: {type: 'text'},
    },
    numItems: {
        control: {type: 'range', min: 0, max: foodList.length, step: 1},
    },
    rowVerticalAlign: {
        options: ['top', 'middle'],
        control: {type: 'select'},
    },
    hideHeaders: {
        options: ['false', 'true', 'mobile', 'desktop'],
        control: {type: 'select'},
    },
    rowHeaderIndex: {if: {arg: 'rowHeader'}},
};
