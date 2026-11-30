import path from 'path';
import {defineConfig} from '@playwright/test';
import baseConfig from './playwright.config';

const mode = process.env.BENCHMARK_CAPTURE_MODE;
if (mode !== 'docker' && mode !== 'native') {
    throw new Error('Run this config through scripts/screenshot-runtime-benchmark.cjs');
}

const isValidation = process.env.BENCHMARK_VALIDATE === 'true';
const runLabel = process.env.BENCHMARK_RUN_LABEL || 'full';
const root = path.join(__dirname, 'reports/screenshot-runtime-benchmark');
const output = path.join(root, isValidation ? `validation/${runLabel}` : mode);
const temporarySnapshots = isValidation
    ? path.join(root, 'approved/native/pngs/{testFileDir}/{arg}{ext}')
    : path.join(output, 'pngs/{testFileDir}/{arg}{ext}');

export default defineConfig(baseConfig, {
    testMatch: isValidation ? baseConfig.testMatch : '**/__screenshot_tests__/*-screenshot-test.tsx',
    workers: 2,
    // Capture mode generates comparison images in reports/, never in the tracked reference directories.
    // Validation mode only reads the approved images and uses the normal screenshot tolerances.
    updateSnapshots: isValidation ? 'none' : 'all',
    snapshotPathTemplate: temporarySnapshots,
    outputDir: path.join(output, 'test-output'),
    reporter: [
        ['list'],
        ['json', {outputFile: path.join(output, 'tests.json')}],
        ...(isValidation
            ? ([['html', {outputFolder: path.join(output, 'html'), open: 'never'}]] as const)
            : []),
    ],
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
