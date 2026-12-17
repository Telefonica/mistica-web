'use client';
import * as React from 'react';
import {useTheme} from './hooks';
import ScreenReaderOnly from './screen-reader-only';
import * as tokens from './text-tokens';

export type TableSortDirection = 'ascending' | 'descending';

export type TableSort = {
    /** Index of the sorted column in `heading`, like `columnWidth` and `rowHeaderIndex` */
    column: number;
    direction: TableSortDirection;
};

/**
 * The words of each direction, for example "de A a Z" or "de menor a mayor". The Table puts them in
 * every sentence about the sort: the tooltip ("Ordenar de A a Z") and the announcement
 * ("Ordenado por Name, de A a Z")
 */
export type TableSortLabels = {
    ascending: string;
    descending: string;
};

/** The cycle of a header: ascending, descending, unsorted. Another column starts at ascending */
export const getNextSort = (sort: TableSort | null, targetColumn: number): TableSort | null => {
    if (sort?.column !== targetColumn) {
        return {column: targetColumn, direction: 'ascending'};
    }

    return sort.direction === 'ascending' ? {column: targetColumn, direction: 'descending'} : null;
};

type TableSortTexts = {
    getDirectionWords: (direction: TableSortDirection, sortLabels?: TableSortLabels) => string;
    /** The visible tooltip: "Ordenar {words}" or "Quitar orden", the words of the spec */
    getNextActionText: (nextSort: TableSort | null, sortLabels?: TableSortLabels) => string;
    /**
     * For screen readers: "Pulsa para ordenar {words}" or "Pulsa para quitar el orden". "Ordenar descendente"
     * sounds like the state in the live region ("Ordenado por…"), so the hint says that a press does it
     */
    getNextActionHint: (nextSort: TableSort | null, sortLabels?: TableSortLabels) => string;
};

export const useTableSortTexts = (): TableSortTexts => {
    const {texts, t} = useTheme();

    const getDirectionWords = (direction: TableSortDirection, sortLabels?: TableSortLabels) => {
        if (sortLabels) {
            return sortLabels[direction];
        }

        return direction === 'ascending'
            ? texts.tableSortAscendingLabel || t(tokens.tableSortAscendingLabel)
            : texts.tableSortDescendingLabel || t(tokens.tableSortDescendingLabel);
    };

    /**
     * The default words of the action are a separate pair: Spanish says "Ordenado por Calories, en orden
     * ascendente", but "Ordenar ascendente". The sortLabels of the product fit both sentences
     */
    const getActionWords = (direction: TableSortDirection, sortLabels?: TableSortLabels) => {
        if (sortLabels) {
            return sortLabels[direction];
        }

        return direction === 'ascending'
            ? texts.tableSortAscendingAction || t(tokens.tableSortAscendingAction)
            : texts.tableSortDescendingAction || t(tokens.tableSortDescendingAction);
    };

    const getNextActionText = (nextSort: TableSort | null, sortLabels?: TableSortLabels) => {
        if (!nextSort) {
            return texts.tableRemoveSortAction || t(tokens.tableRemoveSortAction);
        }

        return t(
            texts.tableSortAction || tokens.tableSortAction,
            getActionWords(nextSort.direction, sortLabels)
        );
    };

    const getNextActionHint = (nextSort: TableSort | null, sortLabels?: TableSortLabels) => {
        if (!nextSort) {
            return texts.tableRemoveSortActionHint || t(tokens.tableRemoveSortActionHint);
        }

        return t(
            texts.tableSortActionHint || tokens.tableSortActionHint,
            getActionWords(nextSort.direction, sortLabels)
        );
    };

    return {getDirectionWords, getNextActionText, getNextActionHint};
};

/** The sentence of the live region: "Ordenado por {columnName}, {words}" or "Tabla sin ordenar" */
export const useTableSortAnnouncementText = (): ((
    sort: TableSort | null,
    columnName: string,
    sortLabels?: TableSortLabels
) => string) => {
    const {texts, t} = useTheme();
    const {getDirectionWords} = useTableSortTexts();

    return (sort, columnName, sortLabels) =>
        sort
            ? t(
                  texts.tableSortedAnnouncement || tokens.tableSortedAnnouncement,
                  columnName,
                  getDirectionWords(sort.direction, sortLabels)
              )
            : texts.tableUnsortedAnnouncement || t(tokens.tableUnsortedAnnouncement);
};

const getSortKey = (sort: TableSort | null) => (sort ? `${sort.column}:${sort.direction}` : 'unsorted');

type TableSortAnnouncementProps = {
    sort: TableSort | null;
    /** undefined when the sentence cannot name the column */
    text: string | undefined;
};

/**
 * Announces every change of `sort`. A new title or a new language alone does not repeat the sentence.
 * The region starts empty, so the initial sort is not announced when the page loads
 */
export const TableSortAnnouncement = ({sort, text}: TableSortAnnouncementProps): JSX.Element => {
    const [announcement, setAnnouncement] = React.useState('');
    const sortKey = getSortKey(sort);
    const previousSortKeyRef = React.useRef(sortKey);
    const textRef = React.useRef(text);
    textRef.current = text;

    React.useEffect(() => {
        if (sortKey === previousSortKeyRef.current) {
            return;
        }

        previousSortKeyRef.current = sortKey;
        setAnnouncement(textRef.current ?? '');
    }, [sortKey]);

    return (
        <ScreenReaderOnly>
            <div aria-live="polite">{announcement}</div>
        </ScreenReaderOnly>
    );
};
