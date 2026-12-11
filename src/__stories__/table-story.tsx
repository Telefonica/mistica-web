import * as React from 'react';
import {ResponsiveLayout, Box, Inline, Table, Tag, Tooltip, Touchable} from '..';
import IconLightningRegular from '@telefonica/mistica-icons/icon-lightning-regular';
import IconInformationRegular from '@telefonica/mistica-icons/icon-information-regular';
import IconEuroSymbolRegular from '@telefonica/mistica-icons/icon-euro-symbol-regular';

import type {Variant} from '../theme-variant-context';
import type {TableHeading, TableNonSortableHeading, TableSort} from '..';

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
    sortable: boolean;
    sortTooltip: boolean;
    sortDisabled: boolean;
    priceTitleNode: boolean;
    compareRows: 'cells' | 'function' | 'none';
};

const SORTABLE_COLUMNS = [1, 2, 3];

/** The number in each cell ("5,00€" is 5, "95%" is 95), or NaN when the cell has no number */
type FoodRowData = Array<number>;

const getFoodRowData = (row: (typeof foodList)[number]): FoodRowData =>
    row.map((cell) => (typeof cell === 'string' ? parseFloat(cell.replace(',', '.')) : NaN));

// The product decides the order: numbers by value, and cells with no number last in both directions
const compareFoodRows = (first: FoodRowData, second: FoodRowData, sort: TableSort): number => {
    const firstValue = first[sort.column];
    const secondValue = second[sort.column];

    if (Number.isNaN(firstValue) || Number.isNaN(secondValue)) {
        return Number(Number.isNaN(firstValue)) - Number(Number.isNaN(secondValue));
    }

    return (sort.direction === 'ascending' ? 1 : -1) * (firstValue - secondValue);
};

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
    sortable,
    sortTooltip,
    sortDisabled,
    priceTitleNode,
    compareRows,
}) => {
    const [sort, setSort] = React.useState<TableSort | null>(null);

    type ColumnHeading = {title: string; column: number; slot?: React.ReactNode; titleNode?: React.ReactNode};

    const getNonSortableHeading = ({title, slot, titleNode}: ColumnHeading): TableNonSortableHeading => {
        if (titleNode) {
            return {title: titleNode, slot};
        }

        return slot ? {title, slot} : title;
    };

    const getSortableHeading = (columnHeading: ColumnHeading): TableHeading => {
        const {title, column, slot, titleNode} = columnHeading;
        if (!SORTABLE_COLUMNS.includes(column)) {
            return getNonSortableHeading(columnHeading);
        }

        // A node title has no text, so columnName names the column in the sort announcement
        return titleNode
            ? {title: titleNode, columnName: title, slot, sortable: true, sortTooltip}
            : {title, slot, sortable: true, sortTooltip};
    };

    const getHeadings = <Heading,>(
        getHeading: (columnHeading: ColumnHeading) => Heading
    ): Array<Heading | string> => [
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
        'Rarity',
        'Average Rating',
    ];

    const tableProps = {
        fullWidth,
        maxHeight,
        responsive,
        boxed,
        columnTextAlign,
        columnWidth,
        rowVerticalAlign,
        rowHeaderIndex: rowHeader ? rowHeaderIndex : undefined,
        // The id keeps the actions of each row with it when the Table sorts the rows
        content: foodList.slice(0, numItems).map((row, index) => {
            const actionsCount = actions ? (index + 1) % 3 : 0;
            return {
                id: String(row[0]),
                cells: row,
                actions: Array.from({length: actionsCount}, (_, id) => ({
                    onPress: () => {},
                    Icon: IconLightningRegular,
                    label: `row-${index}-action-${id}`,
                })),
                rowData: getFoodRowData(row),
            };
        }),
        emptyCase,
        scrollOverResponsiveLayout,
        hideHeaders: hideHeaders === 'true' || hideHeaders === 'false' ? hideHeaders === 'true' : hideHeaders,
    };

    return (
        <ResponsiveLayout variant={variantOutside}>
            <Box paddingY={24}>
                {/* Without sortable, the story keeps a Table with no sort props */}
                {!sortable && <Table {...tableProps} heading={getHeadings(getNonSortableHeading)} />}
                {sortable && compareRows !== 'none' && (
                    <Table
                        {...tableProps}
                        heading={getHeadings(getSortableHeading)}
                        sort={sort}
                        onSortChange={setSort}
                        sortDisabled={sortDisabled}
                        compareRows={compareRows === 'cells' ? 'cells' : compareFoodRows}
                    />
                )}
                {/* Without compareRows, the content comes already sorted, as a server would send it */}
                {sortable && compareRows === 'none' && (
                    <Table
                        {...tableProps}
                        content={
                            sort
                                ? [...tableProps.content].sort((first, second) =>
                                      compareFoodRows(first.rowData, second.rowData, sort)
                                  )
                                : tableProps.content
                        }
                        heading={getHeadings(getSortableHeading)}
                        sort={sort}
                        onSortChange={setSort}
                        sortDisabled={sortDisabled}
                    />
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
    sortDisabled: false,
    priceTitleNode: false,
    compareRows: 'cells',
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
    sortable: {description: 'Calories, Tasty Factor and Average Price get a sort control'},
    sortTooltip: {if: {arg: 'sortable'}},
    sortDisabled: {if: {arg: 'sortable'}},
    compareRows: {
        description:
            'cells: the default sort of the Table. function: a compareRows function on rowData. none: the story sorts the content, as a server would',
        options: ['cells', 'function', 'none'],
        control: {type: 'select'},
        if: {arg: 'sortable'},
    },
    priceTitleNode: {
        description:
            'Average Price gets a node title with an icon. When sortable, its columnName names it in the sort announcement',
    },
};
