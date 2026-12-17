import * as React from 'react';

export type TableEmptyCaseType = 'noData' | 'noResults' | 'error';

/** What the Table shows, and announces, for each cause of the empty state */
export type TableEmptyCases = {[type in TableEmptyCaseType]?: React.ReactNode};

const isEmptyCases = (emptyCase: React.ReactNode | TableEmptyCases): emptyCase is TableEmptyCases =>
    typeof emptyCase === 'object' &&
    emptyCase !== null &&
    !React.isValidElement(emptyCase) &&
    !(Symbol.iterator in emptyCase) &&
    !('then' in emptyCase);

export const getActiveEmptyCase = (
    emptyCase: React.ReactNode | TableEmptyCases,
    emptyCaseType: TableEmptyCaseType = 'noData'
): React.ReactNode => (isEmptyCases(emptyCase) ? emptyCase[emptyCaseType] : emptyCase);
