import {join} from 'path';

export const managerEntries = (entry: Array<string> = []): Array<string> => [
    ...entry,
    join(import.meta.dirname, './manager.tsx'),
];

export const previewAnnotations = (entry: Array<string> = []): Array<string> => [
    ...entry,
    join(import.meta.dirname, './preview.ts'),
];
