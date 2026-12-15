'use client';
import * as React from 'react';
import ScreenReaderOnly from './screen-reader-only';

import type {TableEmptyCaseType} from './table-empty-case';

type TableRowsAnnouncementProps = {
    emptyCaseType: TableEmptyCaseType | undefined;
    isEmpty: boolean;
    /** The text of the active cause, only to run the effect again when it changes */
    activeEmptyCase: React.ReactNode;
    rowsAnnouncement: string | undefined;
};

type Announcement = {
    politeness: 'polite' | 'assertive';
    text: string;
};

const noAnnouncement: Announcement = {politeness: 'polite', text: ''};

const getEmptyCasePoliteness = (
    emptyCaseType: TableEmptyCaseType | undefined
): Announcement['politeness'] | null => {
    if (emptyCaseType === 'noResults') {
        return 'polite';
    }

    if (emptyCaseType === 'error') {
        return 'assertive';
    }

    return null;
};

const getEmptyCaseText = (regions: HTMLElement | null) =>
    regions?.parentElement?.querySelector('[data-table-empty-case]')?.textContent?.trim() ?? '';

/**
 * The regions are always in the DOM, because a screen reader can ignore a live region that is inserted together
 * with its text. The empty case text is read from the rendered empty cell, so a node also works. The Table stays
 * free of hooks, so the cell is found from this component, a sibling of the table.
 * Without rows, the empty case has priority over `rowsAnnouncement`, so the user does not hear two sentences.
 * The same text is not repeated.
 */
export const TableRowsAnnouncement = ({
    emptyCaseType,
    isEmpty,
    activeEmptyCase,
    rowsAnnouncement,
}: TableRowsAnnouncementProps): JSX.Element => {
    const regionsRef = React.useRef<HTMLDivElement>(null);
    const [announcement, setAnnouncement] = React.useState<Announcement>(noAnnouncement);

    React.useEffect(() => {
        const getNextAnnouncement = (): Announcement => {
            if (isEmpty) {
                const politeness = getEmptyCasePoliteness(emptyCaseType);
                const text = politeness ? getEmptyCaseText(regionsRef.current) : '';
                return politeness && text ? {politeness, text} : noAnnouncement;
            }

            return rowsAnnouncement ? {politeness: 'polite', text: rowsAnnouncement} : noAnnouncement;
        };

        const nextAnnouncement = getNextAnnouncement();

        setAnnouncement((previousAnnouncement) =>
            previousAnnouncement.politeness === nextAnnouncement.politeness &&
            previousAnnouncement.text === nextAnnouncement.text
                ? previousAnnouncement
                : nextAnnouncement
        );
    }, [emptyCaseType, isEmpty, activeEmptyCase, rowsAnnouncement]);

    return (
        <ScreenReaderOnly>
            <div ref={regionsRef}>
                <div role="status">{announcement.politeness === 'polite' && announcement.text}</div>
                <div role="alert">{announcement.politeness === 'assertive' && announcement.text}</div>
            </div>
        </ScreenReaderOnly>
    );
};
