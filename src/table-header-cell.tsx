'use client';
import * as React from 'react';
import classNames from 'classnames';
import * as styles from './table.css';

export type TableHeadingCell = {
    title: React.ReactNode;
    /**
     * Custom content rendered next to the title, for example a tooltip trigger or a badge.
     */
    slot?: React.ReactNode;
};

export type TableHeading = React.ReactNode | TableHeadingCell;

export const isTableHeadingCell = (heading: TableHeading): heading is TableHeadingCell =>
    typeof heading === 'object' && heading !== null && !React.isValidElement(heading) && 'title' in heading;

export const getHeadingTitle = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.title : heading;

export const getHeadingSlot = (heading: TableHeading): React.ReactNode =>
    isTableHeadingCell(heading) ? heading.slot : undefined;

type TableHeaderCellContentProps = {
    heading: TableHeading;
    textAlign: 'left' | 'right' | 'center';
    verticalAlign: 'top' | 'middle';
    /** Sorting and filtering controls, rendered at the end of the cell */
    controls?: React.ReactNode;
};

export const TableHeaderCellContent = ({
    heading,
    textAlign,
    verticalAlign,
    controls,
}: TableHeaderCellContentProps): JSX.Element => {
    const title = getHeadingTitle(heading);
    const slot = getHeadingSlot(heading);

    // Keep the markup of plain headings untouched
    if (!slot && !controls) {
        return <>{title}</>;
    }

    return (
        <div
            className={classNames(
                styles.headerCellContent,
                styles.headerCellContentAlign[textAlign],
                styles.headerCellContentVerticalAlign[verticalAlign]
            )}
        >
            <div
                className={classNames(
                    styles.headerCellContent,
                    styles.headerCellContentVerticalAlign[verticalAlign],
                    {[styles.headerCellTitle]: textAlign === 'left' && !!controls}
                )}
            >
                <div>{title}</div>
                {slot && <div className={styles.headerSlot}>{slot}</div>}
            </div>
            {controls && <div className={styles.headerControls}>{controls}</div>}
        </div>
    );
};
