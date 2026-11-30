const fs = require('fs');
const path = require('path');
const {execFileSync, spawnSync} = require('child_process');
const {chromium} = require('playwright');
const {PNG} = require('pngjs');

const repo = path.resolve(__dirname, '..');
const output = path.join(repo, 'reports/screenshot-runtime-benchmark');
const writeJson = (file, value) => {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, JSON.stringify(value, null, 2));
};
const filesUnder = (directory) => {
    if (!fs.existsSync(directory)) return [];

    return fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
        const file = path.join(directory, entry.name);
        return entry.isDirectory() ? filesUnder(file) : [file];
    });
};
const escapeHtml = (text) =>
    String(text).replace(/[&<>"']/g, (character) => {
        const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
        return entities[character];
    });
const imageUrl = (file) => file.split(path.sep).map(encodeURIComponent).join('/');

const capture = async (mode, filters) => {
    if (mode !== 'docker' && mode !== 'native') throw new Error('Expected docker or native');

    const isValidation = process.env.BENCHMARK_VALIDATE === 'true';
    const runLabel = process.env.BENCHMARK_RUN_LABEL || 'full';
    if (!/^[a-z0-9-]+$/.test(runLabel)) throw new Error('Invalid benchmark run label');

    const directory = path.join(output, isValidation ? `validation/${runLabel}` : mode);
    fs.rmSync(directory, {recursive: true, force: true});
    fs.mkdirSync(directory, {recursive: true});

    const browserPath =
        process.env.BENCHMARK_BROWSER_PATH ||
        (mode === 'native'
            ? filesUnder(path.join(output, 'browsers')).find(
                  (file) => path.basename(file) === 'chrome-headless-shell'
              )
            : undefined);
    if (mode === 'native' && !browserPath) {
        throw new Error('The Chromium executable copied from the CI image was not found');
    }

    const endpoint = process.env.BENCHMARK_DOCKER_ENDPOINT || 'ws://127.0.0.1:3000/';
    const browser =
        mode === 'docker'
            ? await chromium.connect({wsEndpoint: endpoint})
            : await chromium.launch({headless: true, executablePath: browserPath});
    const browserVersion = browser.version();
    await browser.close();

    if (mode === 'native') {
        const baselineMetadata = JSON.parse(
            fs.readFileSync(
                path.join(output, isValidation ? 'approved/native/metadata.json' : 'docker/metadata.json'),
                'utf8'
            )
        );
        if (baselineMetadata.browserVersion !== browserVersion) {
            throw new Error('Chromium versions differ: refusing to measure two different browser builds');
        }
    }

    const cli = path.join(path.dirname(require.resolve('playwright/package.json')), 'cli.js');
    const started = process.hrtime.bigint();
    const result = spawnSync(
        process.execPath,
        [cli, 'test', '--config', 'playwright.screenshot-benchmark.config.ts', ...filters],
        {
            cwd: repo,
            stdio: 'inherit',
            env: {
                ...process.env,
                CI: 'true',
                BENCHMARK_CAPTURE_MODE: mode,
                BENCHMARK_BROWSER_PATH: mode === 'native' ? browserPath : '',
                PLAYWRIGHT_WS_ENDPOINT: mode === 'docker' ? endpoint : '',
            },
        }
    );
    const preparationFile = path.join(output, `prepare-${mode}-ms.txt`);
    const preparationMs = fs.existsSync(preparationFile)
        ? Number(fs.readFileSync(preparationFile, 'utf8').trim())
        : null;
    const metadata = {
        mode,
        exitCode: result.status ?? 1,
        durationMs: Number(process.hrtime.bigint() - started) / 1e6,
        preparationMs,
        browserVersion,
        nodeVersion: process.version,
        platform: process.platform,
        filters,
        workers: 2,
        commit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim(),
        note: isValidation
            ? 'Normal assertions against the approved native images; snapshot updates disabled.'
            : 'Capture-only run: temporary PNGs under reports/, not assertions against tracked references.',
    };
    writeJson(path.join(directory, 'metadata.json'), metadata);
    console.log(JSON.stringify(metadata, null, 2));
    process.exitCode = metadata.exitCode;
};

const compare = () => {
    const readMetadata = (mode) => {
        const file = path.join(output, mode, 'metadata.json');
        return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    };
    const docker = readMetadata('docker');
    const native = readMetadata('native');
    const pngs = (mode) => {
        const directory = path.join(output, mode, 'pngs');
        return filesUnder(directory)
            .filter((file) => file.endsWith('.png'))
            .map((file) => path.relative(directory, file));
    };
    const dockerFiles = new Set(pngs('docker'));
    const nativeFiles = new Set(pngs('native'));
    const names = [...new Set([...dockerFiles, ...nativeFiles])].sort();
    const differences = [];
    let identical = 0;

    for (const name of names) {
        if (!dockerFiles.has(name) || !nativeFiles.has(name)) {
            differences.push({name, missingFrom: dockerFiles.has(name) ? 'native' : 'docker'});
            continue;
        }

        const before = PNG.sync.read(fs.readFileSync(path.join(output, 'docker/pngs', name)));
        const after = PNG.sync.read(fs.readFileSync(path.join(output, 'native/pngs', name)));
        const width = Math.max(before.width, after.width);
        const height = Math.max(before.height, after.height);
        const diff = new PNG({width, height});
        let changedPixels = 0;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const beforeIndex = (y * before.width + x) * 4;
                const afterIndex = (y * after.width + x) * 4;
                const diffIndex = (y * width + x) * 4;
                const inBefore = x < before.width && y < before.height;
                const inAfter = x < after.width && y < after.height;
                const equal =
                    inBefore &&
                    inAfter &&
                    before.data[beforeIndex] === after.data[afterIndex] &&
                    before.data[beforeIndex + 1] === after.data[afterIndex + 1] &&
                    before.data[beforeIndex + 2] === after.data[afterIndex + 2] &&
                    before.data[beforeIndex + 3] === after.data[afterIndex + 3];
                if (!equal) changedPixels++;

                diff.data[diffIndex] = equal ? 255 : 230;
                diff.data[diffIndex + 1] = equal ? 255 : 0;
                diff.data[diffIndex + 2] = equal ? 255 : 35;
                diff.data[diffIndex + 3] = 255;
            }
        }

        if (!changedPixels) {
            identical++;
            continue;
        }

        const diffPath = path.join(output, 'diffs', name);
        fs.mkdirSync(path.dirname(diffPath), {recursive: true});
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        differences.push({
            name,
            changedPixels,
            before: {width: before.width, height: before.height},
            after: {width: after.width, height: after.height},
        });
    }

    const complete = docker?.exitCode === 0 && native?.exitCode === 0 && names.length > 0;
    const sameBrowser = Boolean(docker && native && docker.browserVersion === native.browserVersion);
    const summary = {
        complete,
        sameBrowser,
        docker,
        native,
        dockerPngs: dockerFiles.size,
        nativePngs: nativeFiles.size,
        identical,
        differentOrMissing: differences.length,
        nativeFasterPercent:
            docker && native ? ((docker.durationMs - native.durationMs) / docker.durationMs) * 100 : null,
        includingPreparationMs: {
            docker: docker?.preparationMs == null ? null : docker.durationMs + docker.preparationMs,
            native: native?.preparationMs == null ? null : native.durationMs + native.preparationMs,
        },
        limitations: [
            'One sequential capture run per mode on the same Linux runner; repeat before drawing timing conclusions.',
            'Capture times include test-runner and static-server startup. Docker/native preparation is measured separately; shared Yarn installation and Storybook build are excluded.',
            'These runs generate temporary snapshots; normal CI still validates the tracked references.',
            'Pixel comparison is exact RGBA comparison, including antialiasing; passing screenshot tolerances are not used.',
        ],
        differences,
    };
    writeJson(path.join(output, 'summary.json'), summary);
    const rows = differences
        .map(({name, missingFrom, changedPixels}) => {
            const image = (mode) =>
                `<img loading="lazy" src="${imageUrl(`${mode}/pngs/${name}`)}" alt="${mode}">`;
            return `<section><h2>${escapeHtml(name)}</h2><p>${missingFrom ? `Missing from ${missingFrom}` : `${changedPixels} pixels differ`}</p><div class="images"><figure><figcaption>Docker</figcaption>${dockerFiles.has(name) ? image('docker') : 'Missing'}</figure><figure><figcaption>Without Docker</figcaption>${nativeFiles.has(name) ? image('native') : 'Missing'}</figure><figure><figcaption>Exact pixel diff</figcaption>${missingFrom ? 'Not comparable' : `<img loading="lazy" src="${imageUrl(`diffs/${name}`)}" alt="Pixel diff">`}</figure></div></section>`;
        })
        .join('\n');
    fs.writeFileSync(
        path.join(output, 'index.html'),
        `<!doctype html><html lang="en"><meta charset="utf-8"><title>Screenshot Docker comparison</title><style>body{font:16px system-ui;margin:32px;color:#172235}h2{font-size:15px;overflow-wrap:anywhere}.images{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:0;overflow:auto;max-height:700px;border:1px solid #ddd}img{max-width:100%;height:auto}figcaption{padding:8px;font-weight:bold}section{margin:32px 0}pre{white-space:pre-wrap}</style><h1>Screenshot Docker comparison</h1><p>${identical} identical; ${differences.length} different or missing. Complete: ${complete}. Same Chromium: ${sameBrowser}.</p><pre>${escapeHtml(JSON.stringify({docker, native, limitations: summary.limitations}, null, 2))}</pre>${rows || '<p>No pixel differences found.</p>'}</html>`
    );
    console.log(
        JSON.stringify({...summary, differences: `${differences.length} entries in summary.json`}, null, 2)
    );
    process.exitCode = complete && sameBrowser && differences.length === 0 ? 0 : 1;
};

const [command, mode, ...filters] = process.argv.slice(2);
Promise.resolve()
    .then(() => {
        if (command === 'run') return capture(mode, filters);
        if (command === 'compare') return compare();

        throw new Error(
            'Usage: node scripts/screenshot-runtime-benchmark.cjs run docker|native [test filters], or compare'
        );
    })
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
