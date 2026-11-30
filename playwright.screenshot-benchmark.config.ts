import path from 'path';
import {defineConfig} from '@playwright/test';
import baseConfig from './playwright.config';

const mode = process.env.BENCHMARK_CAPTURE_MODE;
if (mode !== 'docker' && mode !== 'native') {
    throw new Error('Run this config through scripts/screenshot-runtime-benchmark.cjs');
}

const output = path.join(__dirname, 'reports/screenshot-runtime-benchmark', mode);
const temporarySnapshots = path.join(output, 'pngs/{testFileDir}/{arg}{ext}');

export default defineConfig(baseConfig, {
    testMatch: '**/__screenshot_tests__/*-screenshot-test.tsx',
    workers: 2,
    // Generate comparison images in reports/, never in the tracked reference directories.
    updateSnapshots: 'all',
    snapshotPathTemplate: temporarySnapshots,
    outputDir: path.join(output, 'test-output'),
    reporter: [['list'], ['json', {outputFile: path.join(output, 'tests.json')}]],
    expect: {
        ...baseConfig.expect,
        toHaveScreenshot: {...baseConfig.expect?.toHaveScreenshot, pathTemplate: temporarySnapshots},
    },
    use: {
        ...baseConfig.use,
        launchOptions: {
            ...baseConfig.use?.launchOptions,
            ...(process.env.BENCHMARK_BROWSER_PATH
                ? {executablePath: process.env.BENCHMARK_BROWSER_PATH}
                : {}),
        },
    },
});
