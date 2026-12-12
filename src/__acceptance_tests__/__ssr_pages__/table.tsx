import * as React from 'react';
import {Menu, MenuItem, ResponsiveLayout, Table, ThemeContextProvider, getMovistarSkin} from '../../..';

import type {TableFilterRenderProps} from '../../..';

/**
 * The header cells, the sort live region and the collapse-rows Controls area use useId. The ids of the
 * server must match the ids of the hydration
 */
const TableTest = (): JSX.Element => {
    return (
        <ThemeContextProvider
            theme={{
                skin: getMovistarSkin(),
                i18n: {locale: 'es-ES', phoneNumberFormattingRegionCode: 'ES'},
                platformOverrides: undefined,
            }}
        >
            <ResponsiveLayout>
                <Table
                    responsive="collapse-rows"
                    heading={[
                        'Type of food',
                        {
                            title: 'Calories',
                            sortable: true,
                            sortTooltip: true,
                            filter: {'aria-label': 'Filter calories', active: true},
                        },
                        {title: 'Price', sortable: true},
                    ]}
                    sort={{column: 1, direction: 'ascending'}}
                    onSortChange={() => {}}
                    renderFilter={({renderTrigger}: TableFilterRenderProps) => (
                        <Menu
                            renderTarget={renderTrigger}
                            renderMenu={({
                                ref,
                                className,
                            }: {
                                ref: (element: HTMLElement | null) => void;
                                className: string;
                            }) => (
                                <div ref={ref} className={className}>
                                    <MenuItem label="Up to 300 kcal" onPress={() => {}} />
                                </div>
                            )}
                        />
                    )}
                    content={[
                        {id: 'salad', cells: ['Salad', '150', '4,00€']},
                        {id: 'sushi', cells: ['Sushi', '200', '12,00€']},
                    ]}
                />
            </ResponsiveLayout>
        </ThemeContextProvider>
    );
};

export default TableTest;
