export const CODE_REQUEST = 'mistica/story-code/request';
export const CODE_RESPONSE = 'mistica/story-code/response';

export type CodeRequest = {fileName: string};
export type CodeResponse = CodeRequest & {code: string | null};
