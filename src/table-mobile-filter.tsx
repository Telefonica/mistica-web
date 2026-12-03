'use client';
import * as React from 'react';
import IconChevronLeftRegular from '@telefonica/mistica-icons/icon-chevron-left-regular';
import {IconButton} from './icon-button';
import {Row, RowList} from './list';
import Box from './box';
import Inline from './inline';
import {Text3} from './text';
import {TableFilterTrigger} from './table-filter';
import {useTheme} from './hooks';
import * as styles from './table.css';
import * as tokens from './text-tokens';

import type {TableFilterPanelRenderProps} from './table-filter';

type FilterableColumn = {
    column: number;
    title: string;
    isActive: boolean;
    renderPanel: (props: TableFilterPanelRenderProps) => React.ReactNode;
};

type ColumnsPanelProps = {
    columns: ReadonlyArray<FilterableColumn>;
    close: () => void;
};

const ColumnsPanel = ({columns, close}: ColumnsPanelProps): JSX.Element => {
    const {texts, t} = useTheme();
    const [selectedColumn, setSelectedColumn] = React.useState<number | null>(null);
    const selected = columns.find(({column}) => column === selectedColumn);

    if (selected) {
        return (
            <>
                <Box paddingX={8} paddingTop={8}>
                    <Inline space={8} alignItems="center">
                        <IconButton
                            Icon={IconChevronLeftRegular}
                            aria-label={texts.backNavigationBar || t(tokens.backNavigationBar)}
                            onPress={() => setSelectedColumn(null)}
                            small
                            type="neutral"
                            backgroundType="transparent"
                        />
                        <Text3 medium>{selected.title}</Text3>
                    </Inline>
                </Box>
                {selected.renderPanel({close})}
            </>
        );
    }

    return (
        <Box paddingY={8}>
            <RowList>
                {columns.map(({column, title, isActive}) => (
                    <Row
                        key={column}
                        title={title}
                        badge={isActive}
                        onPress={() => setSelectedColumn(column)}
                    />
                ))}
            </RowList>
        </Box>
    );
};

type TableMobileFilterProps = {
    columns: ReadonlyArray<FilterableColumn>;
};

/**
 * In collapse-rows mode there is no header row, so the column filters are moved to a single trigger
 * rendered above the rows.
 */
// TODO WIP https://www.figma.com/design/0JJrfgJUM589PzFl7kdnA6/-2895--2896--2851-Table--Column-sorting-feature?node-id=192-28864#2034084915 this is a guess
// With a single filterable column, its panel is rendered directly. Otherwise, the panel lists the
// filterable columns and the selected one is rendered with a back button to return to the list.
export const TableMobileFilter = ({columns}: TableMobileFilterProps): JSX.Element | null => {
    const {texts, t} = useTheme();

    if (columns.length === 0) {
        return null;
    }

    const [firstColumn] = columns;
    const label =
        columns.length === 1
            ? t(texts.tableFilterColumnLabel || tokens.tableFilterColumnLabel, firstColumn.title)
            : texts.tableFilterLabel || t(tokens.tableFilterLabel);

    return (
        <div className={styles.mobileFilterToolbar}>
            <TableFilterTrigger
                isActive={columns.some(({isActive}) => isActive)}
                label={label}
                renderPanel={({close}) =>
                    columns.length === 1 ? (
                        firstColumn.renderPanel({close})
                    ) : (
                        <ColumnsPanel columns={columns} close={close} />
                    )
                }
            />
        </div>
    );
};
