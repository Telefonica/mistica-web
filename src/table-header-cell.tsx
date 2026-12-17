'use client';
import * as React from 'react';
import classNames from 'classnames';
import * as styles from './table.css';
import {vars} from './skins/skin-contract.css';
import {Text1} from './text';

export type TableHeadingCell = {
    title: React.ReactNode;
    /**
     * Custom content next to the title, in the header cell and next to the column label of every
     * collapse-rows card. Its accessibility belongs to the product. In collapse-rows mode every card
     * renders its own copy, so a test that looks for the slot must scope the query to a columnheader
     * or a row
     */
    slot?: React.ReactNode;
};

export type TableHeading = React.ReactNode | TableHeadingCell;

const isTableHeadingCell = (heading: TableHeading): heading is TableHeadingCell =>
    typeof heading === 'object' && heading !== null && !React.isValidElement(heading) && 'title' in heading;

const getHeadingTitle = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.title : heading;

const getHeadingSlot = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.slot : undefined;

type TableHeaderCellProps = {
    heading: TableHeading;
    textAlign: 'left' | 'right' | 'center';
    verticalAlign: 'top' | 'middle';
    className: string;
    style: React.CSSProperties;
};

/**
 * The th of a column. It lives in a client component because of useId: the Table itself does not need
 * the "use client" directive
 */
export const TableHeaderCell = ({
    heading,
    textAlign,
    verticalAlign,
    className,
    style,
}: TableHeaderCellProps): JSX.Element => {
    const titleId = React.useId();
    const title = getHeadingTitle(heading);
    const slot = getHeadingSlot(heading);

    if (!slot) {
        return (
            <th scope="col" className={className} style={style}>
                {title}
            </th>
        );
    }

    return (
        // Without aria-labelledby, the slot content would be part of the name of the column
        <th scope="col" aria-labelledby={titleId} className={className} style={style}>
            <div
                className={classNames(
                    styles.headerCell,
                    styles.headerCellAlign[textAlign],
                    styles.headerCellVerticalAlign[verticalAlign]
                )}
            >
                <span id={titleId} className={styles.headerTitle}>
                    {title}
                </span>
                <div className={styles.headerSlot}>{slot}</div>
            </div>
        </th>
    );
};

/**
 * The column label of a collapse-rows card. It is aria-hidden because screen readers already read the
 * column name from the th. The slot stays outside, because it can hold a focusable element
 */
export const TableCardColumnLabel = ({heading}: {heading: TableHeading}): JSX.Element => {
    const slot = getHeadingSlot(heading);
    const label = (
        <Text1 medium color={vars.colors.textSecondary}>
            {getHeadingTitle(heading)}
        </Text1>
    );

    if (!slot) {
        return (
            <div className={styles.mobileCellHeading} aria-hidden>
                {label}
            </div>
        );
    }

    return (
        <div className={classNames(styles.mobileCellHeading, styles.mobileCellHeadingWithSlot)}>
            <div className={styles.mobileCellHeadingTitle} aria-hidden>
                {label}
            </div>
            <div className={styles.cardSlot}>{slot}</div>
        </div>
    );
};
