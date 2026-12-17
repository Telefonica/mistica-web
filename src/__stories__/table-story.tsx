import * as React from 'react';
import {
    ResponsiveLayout,
    Box,
    Drawer,
    Inline,
    Menu,
    MenuItem,
    RadioButton,
    RadioGroup,
    Stack,
    Table,
    Tag,
    Tooltip,
    Touchable,
} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import IconInformationRegular from '@telefonica/mistica-icons/icon-information-regular';
import IconEuroSymbolRegular from '@telefonica/mistica-icons/icon-euro-symbol-regular';

import type {Variant} from '../theme-variant-context';
import type {
    TableEmptyCaseType,
    TableFilterRenderProps,
    TableHeading,
    TableNonSortableHeading,
    TableSort,
} from '..';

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
    emptyCaseType: TableEmptyCaseType;
    rowsAnnouncement: boolean;
    columnTextAlign: Array<'left' | 'right' | 'center'>;
    rowVerticalAlign: 'top' | 'middle';
    columnWidth: Array<number | string>;
    actions: boolean;
    hideHeaders: 'true' | 'false' | 'mobile' | 'desktop';
    rowHeader: boolean;
    rowHeaderIndex: number;
    headerSlot: boolean;
    sortable: boolean;
    sortTooltip: boolean;
    headerControlsDisabled: boolean;
    priceTitleNode: boolean;
    filterable: boolean;
    filterLabel: string;
};

const SORTABLE_COLUMNS = [1, 2, 3];

// The Table does not reorder the rows yet, so the story sorts them, like a server would
const sortFoodList = (list: typeof foodList, sort: TableSort | null) => {
    if (!sort) {
        return list;
    }

    const getValue = (row: (typeof foodList)[number]) =>
        parseFloat(String(row[sort.column]).replace(',', '.'));
    const direction = sort.direction === 'ascending' ? 1 : -1;

    return [...list].sort((first, second) => direction * (getValue(first) - getValue(second)));
};

type CaloriesFilter = '' | 'light' | 'heavy';
type RarityFilter = '' | 'Common' | 'Rare';

const CALORIES_FILTER_LIMIT = 300;

const getRarity = (row: (typeof foodList)[number]) =>
    (row[4] as React.ReactElement<{children: string}>).props.children;

// The Table does not filter the rows, so the story filters them, like a server would
const filterFoodList = (list: typeof foodList, caloriesFilter: CaloriesFilter, rarityFilter: RarityFilter) =>
    list.filter((row) => {
        const calories = Number(row[1]);
        const matchesCalories =
            !caloriesFilter ||
            (caloriesFilter === 'light'
                ? calories <= CALORIES_FILTER_LIMIT
                : calories > CALORIES_FILTER_LIMIT);

        return matchesCalories && (!rarityFilter || getRarity(row) === rarityFilter);
    });

const caloriesHeaderSlot = (
    <Tooltip
        description="Kilocalories per serving"
        target={
            <Touchable onPress={() => {}} aria-label="Serving details">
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
    emptyCaseType,
    rowsAnnouncement,
    columnTextAlign,
    rowVerticalAlign,
    columnWidth,
    actions,
    hideHeaders,
    rowHeader,
    rowHeaderIndex,
    headerSlot,
    sortable,
    sortTooltip,
    headerControlsDisabled,
    priceTitleNode,
    filterable,
    filterLabel,
}) => {
    const [sort, setSort] = React.useState<TableSort | null>(null);
    const [caloriesFilter, setCaloriesFilter] = React.useState<CaloriesFilter>('');
    const [rarityFilter, setRarityFilter] = React.useState<RarityFilter>('');
    const [isRarityDrawerOpen, setIsRarityDrawerOpen] = React.useState(false);
    const [isFiltersDrawerOpen, setIsFiltersDrawerOpen] = React.useState(false);
    const activeFiltersCount = [caloriesFilter, rarityFilter].filter(Boolean).length;
    const hasActiveFilter = activeFiltersCount > 0;

    const rarityRadioGroup = (
        <RadioGroup
            name="rarity"
            aria-label="Rarity"
            value={rarityFilter}
            onChange={(value) => setRarityFilter(value as RarityFilter)}
        >
            <Stack space={16}>
                <RadioButton value="">All</RadioButton>
                <RadioButton value="Common">Common</RadioButton>
                <RadioButton value="Rare">Rare</RadioButton>
            </Stack>
        </RadioGroup>
    );

    const caloriesFilterHeading = filterable
        ? {filter: {'aria-label': 'Filter calories', active: !!caloriesFilter}}
        : {};
    const rarityHeading: TableNonSortableHeading = filterable
        ? {title: 'Rarity', filter: {'aria-label': 'Filter rarity', active: !!rarityFilter}}
        : 'Rarity';

    // A Menu for Calories and a Drawer for Rarity: each filter chooses its own container
    const renderFilter = ({column, renderTrigger}: TableFilterRenderProps) => {
        if (column === 1) {
            return (
                <Menu
                    renderTarget={renderTrigger}
                    renderMenu={({ref, className, close}) => (
                        <div ref={ref} className={className}>
                            {(
                                [
                                    ['', 'All'],
                                    ['light', `Up to ${CALORIES_FILTER_LIMIT} kcal`],
                                    ['heavy', `More than ${CALORIES_FILTER_LIMIT} kcal`],
                                ] as const
                            ).map(([value, label]) => (
                                <MenuItem
                                    key={value}
                                    label={label}
                                    controlType="checkbox"
                                    checked={caloriesFilter === value}
                                    onPress={() => {
                                        setCaloriesFilter(value);
                                        close();
                                    }}
                                />
                            ))}
                        </div>
                    )}
                />
            );
        }

        // undefined: the single trigger of the collapse-rows Controls area, which opens every filter
        if (column === undefined) {
            return renderTrigger({
                onPress: () => setIsFiltersDrawerOpen(true),
                'aria-haspopup': 'dialog',
                'aria-expanded': isFiltersDrawerOpen,
            });
        }

        return renderTrigger({
            onPress: () => setIsRarityDrawerOpen(true),
            'aria-haspopup': 'dialog',
            'aria-expanded': isRarityDrawerOpen,
        });
    };

    type ColumnHeading = {title: string; column: number; slot?: React.ReactNode; titleNode?: React.ReactNode};

    const getNonSortableHeading = ({
        title,
        column,
        slot,
        titleNode,
    }: ColumnHeading): TableNonSortableHeading => {
        if (titleNode) {
            return {title: titleNode, slot};
        }

        return slot || column === 1 ? {title, slot, ...caloriesFilterHeading} : title;
    };

    const getSortableHeading = (columnHeading: ColumnHeading): TableHeading => {
        const {title, column, slot, titleNode} = columnHeading;
        if (!SORTABLE_COLUMNS.includes(column)) {
            return getNonSortableHeading(columnHeading);
        }

        const filterHeading = column === 1 ? caloriesFilterHeading : {};

        // A node title has no text, so columnName names the column in the sort announcement
        return titleNode
            ? {title: titleNode, columnName: title, slot, sortable: true, sortTooltip, ...filterHeading}
            : {title, slot, sortable: true, sortTooltip, ...filterHeading};
    };

    const getHeadings = <Heading,>(
        getHeading: (columnHeading: ColumnHeading) => Heading
    ): Array<Heading | TableNonSortableHeading> => [
        'Type of food',
        getHeading({title: 'Calories', column: 1, slot: headerSlot ? caloriesHeaderSlot : undefined}),
        getHeading({title: 'Tasty Factor', column: 2}),
        getHeading({
            title: 'Average Price',
            column: 3,
            titleNode: priceTitleNode ? (
                <Inline space={4} alignItems="center">
                    <IconEuroSymbolRegular size={16} />
                    Price
                </Inline>
            ) : undefined,
        }),
        rarityHeading,
        'Average Rating',
    ];

    const filteredFoodList = filterFoodList(foodList.slice(0, numItems), caloriesFilter, rarityFilter);

    const tableProps = {
        fullWidth,
        maxHeight,
        responsive,
        boxed,
        columnTextAlign,
        columnWidth,
        rowVerticalAlign,
        rowHeaderIndex: rowHeader ? rowHeaderIndex : undefined,
        content: sortFoodList(filteredFoodList, sortable ? sort : null).map((row, index) => {
            const actionsCount = actions ? (index + 1) % 3 : 0;
            // The food name is unique and stays with the row when the story sorts the list
            const id = String(row[0]);
            return actionsCount === 0
                ? {id, cells: row}
                : {
                      id,
                      cells: row,
                      actions: Array.from({length: actionsCount}, (_, id) => ({
                          onPress: () => {},
                          Icon: IconLightningRegular,
                          label: `row-${index}-action-${id}`,
                      })),
                  };
        }),
        emptyCase: {
            noData: emptyCase,
            noResults: 'No food matches the filters',
            error: 'We could not load the food',
        },
        // The Table cannot know why there is no row: the story tells it, so it shows and announces the right text
        emptyCaseType: hasActiveFilter ? 'noResults' : emptyCaseType,
        rowsAnnouncement:
            rowsAnnouncement && hasActiveFilter
                ? `${filteredFoodList.length} food items match ${[
                      caloriesFilter && `Calories: ${caloriesFilter}`,
                      rarityFilter && `Rarity: ${rarityFilter}`,
                  ]
                      .filter(Boolean)
                      .join(', ')}`
                : undefined,
        scrollOverResponsiveLayout,
        hideHeaders: hideHeaders === 'true' || hideHeaders === 'false' ? hideHeaders === 'true' : hideHeaders,
        renderFilter,
        filterLabel: activeFiltersCount ? `${filterLabel}, ${activeFiltersCount} applied` : filterLabel,
    };

    return (
        <ResponsiveLayout variant={variantOutside}>
            <Box paddingY={24}>
                {/* Without sortable, the story keeps a Table with no sort props */}
                {sortable ? (
                    <Table
                        {...tableProps}
                        heading={getHeadings(getSortableHeading)}
                        sort={sort}
                        onSortChange={setSort}
                        headerControlsDisabled={headerControlsDisabled}
                    />
                ) : (
                    <Table {...tableProps} heading={getHeadings(getNonSortableHeading)} />
                )}
                {isRarityDrawerOpen && (
                    <Drawer
                        title="Filter rarity"
                        onClose={() => setIsRarityDrawerOpen(false)}
                        onDismiss={() => {}}
                    >
                        {rarityRadioGroup}
                    </Drawer>
                )}
                {isFiltersDrawerOpen && (
                    <Drawer
                        title="Filters"
                        onClose={() => setIsFiltersDrawerOpen(false)}
                        onDismiss={() => {}}
                    >
                        <Stack space={32}>
                            <RadioGroup
                                name="calories"
                                aria-label="Calories"
                                value={caloriesFilter}
                                onChange={(value) => setCaloriesFilter(value as CaloriesFilter)}
                            >
                                <Stack space={16}>
                                    <RadioButton value="">All</RadioButton>
                                    <RadioButton value="light">
                                        Up to {CALORIES_FILTER_LIMIT} kcal
                                    </RadioButton>
                                    <RadioButton value="heavy">
                                        More than {CALORIES_FILTER_LIMIT} kcal
                                    </RadioButton>
                                </Stack>
                            </RadioGroup>
                            {rarityRadioGroup}
                        </Stack>
                    </Drawer>
                )}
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
    emptyCaseType: 'noData',
    rowsAnnouncement: true,
    columnTextAlign: ['left', 'right', 'right', 'right', 'center', 'right'],
    rowVerticalAlign: 'middle',
    columnWidth: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
    actions: false,
    hideHeaders: 'false',
    rowHeader: false,
    rowHeaderIndex: 0,
    headerSlot: false,
    sortable: false,
    sortTooltip: false,
    headerControlsDisabled: false,
    priceTitleNode: false,
    filterable: false,
    filterLabel: 'Filters',
};
Default.argTypes = {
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
    emptyCase: {
        description: 'The noData text. The story gives the noResults and error texts',
    },
    numItems: {
        control: {type: 'range', min: 0, max: foodList.length, step: 1},
    },
    rowsAnnouncement: {
        description:
            'With an active filter, the story gives "N food items match Rarity: Rare", and screen readers hear it',
    },
    emptyCaseType: {
        options: ['noData', 'noResults', 'error'],
        control: {type: 'select'},
        description:
            'The cause of the empty state (numItems = 0): the Table shows its text from emptyCase, and announces the noResults and error texts. With an active filter, the story uses noResults',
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
    sortable: {description: 'Calories, Tasty Factor and Average Price get a sort control'},
    sortTooltip: {if: {arg: 'sortable'}},
    headerControlsDisabled: {
        description: 'Disables the sort controls and the filter triggers, as while the server answers',
    },
    priceTitleNode: {
        description:
            'Average Price gets a node title with an icon. When sortable, its columnName names it in the sort announcement',
    },
    filterable: {
        description:
            'Calories gets a filter trigger that opens a Menu, Rarity one that opens a Drawer. The story filters the rows',
    },
    filterLabel: {
        description:
            'Name of the single filter trigger of the collapse-rows Controls area on mobile. The story adds the number of active filters',
        if: {arg: 'filterable'},
    },
};
