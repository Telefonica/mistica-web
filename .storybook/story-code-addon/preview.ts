import {addons} from 'storybook/preview-api';
import {CODE_REQUEST, CODE_RESPONSE} from './events';

import type {CodeRequest} from './events';

const sources = import.meta.glob<string>(
    [
        '/.storybook/welcome-story.tsx',
        '/src/__stories__/*-story.tsx',
        '/packages/mistica-icons/src/__stories__/*-story.tsx',
        '/src/community/__stories__/**/*-story.tsx',
    ],
    {query: '?raw', import: 'default'}
);

const channel = addons.getChannel();
const privateSources = process.env.VERCEL_PROD_BUILD
    ? {}
    : import.meta.glob<string>('/src/**/__private_stories__/*-story.tsx', {
          query: '?raw',
          import: 'default',
      });

const sendSource = async ({fileName}: CodeRequest) => {
    if (!fileName) {
        return;
    }

    const sourcePath = fileName.replace(/^\.\//, '/');
    const loadSource = sources[sourcePath] || privateSources[sourcePath];

    try {
        const code = loadSource ? await loadSource() : null;
        channel.emit(CODE_RESPONSE, {fileName, code});
    } catch {
        channel.emit(CODE_RESPONSE, {fileName, code: null});
    }
};

channel.on(CODE_REQUEST, sendSource);

import.meta.hot?.dispose(() => {
    channel.off(CODE_REQUEST, sendSource);
});
