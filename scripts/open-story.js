const net = require('net');
const path = require('path');
const {execSync} = require('child_process');
const {chromium} = require('playwright');

// Same server as `yarn test-acceptance-docker-ui` and `yarn audit-accessibility-docker`.
const PLAYWRIGHT_PORT = 3000;
const PLAYWRIGHT_WS_ENDPOINT = process.env.PLAYWRIGHT_WS_ENDPOINT || `ws://127.0.0.1:${PLAYWRIGHT_PORT}/`;
const DOCKER_COMPOSE_FILE = path.join(__dirname, '..', 'docker-compose.playwright.yml');
const STORYBOOK_PORT = 6006;

// Keep DEVICES, the launch options, and the stability styles aligned with src/test-utils and playwright.config.ts,
// so a page here renders as it does in a screenshot test.
const IOS_USER_AGENT =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 11_0 like Mac OS X) AppleWebKit/604.1.38 (KHTML, like Gecko) Version/11.0 Mobile/15A372 Safari/604.1';
const ANDROID_USER_AGENT =
    'Mozilla/5.0 (Linux; Android 8.0; Pixel 2 Build/OPD3.170816.012) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.130 Mobile Safari/537.36';

const MOBILE_VIEWPORT = {deviceScaleFactor: 2, isMobile: true, hasTouch: true};
const DESKTOP_VIEWPORT = {deviceScaleFactor: 1, isMobile: false, hasTouch: false};

const DEVICES = {
    MOBILE_IOS_SMALL: {
        platform: 'ios',
        userAgent: IOS_USER_AGENT,
        viewport: {width: 320, height: 480, ...MOBILE_VIEWPORT},
    },
    MOBILE_IOS: {
        platform: 'ios',
        userAgent: IOS_USER_AGENT,
        viewport: {width: 375, height: 667, ...MOBILE_VIEWPORT},
    },
    MOBILE_IOS_INSET: {
        platform: 'ios',
        userAgent: IOS_USER_AGENT,
        viewport: {width: 375, height: 667, ...MOBILE_VIEWPORT, safeAreaInset: {bottom: '34px'}},
    },
    MOBILE_ANDROID: {
        platform: 'android',
        userAgent: ANDROID_USER_AGENT,
        viewport: {width: 411, height: 731, ...MOBILE_VIEWPORT},
    },
    TABLET: {
        userAgent: '',
        viewport: {width: 800, height: 600, deviceScaleFactor: 1, isMobile: true, hasTouch: true},
    },
    DESKTOP: {viewport: {width: 1280, height: 800, ...DESKTOP_VIEWPORT}},
    LARGE_DESKTOP: {viewport: {width: 1600, height: 900, ...DESKTOP_VIEWPORT}},
    EXTRA_LARGE_DESKTOP: {viewport: {width: 1920, height: 1080, ...DESKTOP_VIEWPORT}},
};

const LAUNCH_OPTIONS = {
    env: {...process.env, LANG: 'es_ES.UTF-8', LANGUAGE: 'es_ES:es'},
    args: ['--lang=es-ES', '--font-render-hinting=none', '--disable-lcd-text', '--disable-smooth-scrolling'],
};

const stabilityStyles = (safeAreaInset = {}) => `
    *, *:after, *:before {
        transition-delay: 0s !important;
        transition-duration: 0s !important;
        animation-delay: -0.0001s !important;
        animation-duration: 0s !important;
        animation-play-state: paused !important;
        caret-color: transparent !important;
        font-variant-ligatures: none !important;
    }
    *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    :root { ${Object.entries(safeAreaInset)
        .map(([position, value]) => `--acceptance-test-override-safe-area-inset-${position}: ${value};`)
        .join('\n')} }
`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isPortOpen = (port) =>
    new Promise((resolve) => {
        const socket = net.connect(port, '127.0.0.1');
        socket.setTimeout(2000);
        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.on('error', () => resolve(false));
    });

const ensurePlaywrightServer = async ({log = console.log} = {}) => {
    if (process.env.PLAYWRIGHT_WS_ENDPOINT || (await isPortOpen(PLAYWRIGHT_PORT))) {
        return;
    }

    log('Starting the Playwright server of docker-compose.playwright.yml…');
    execSync(`docker compose -f ${DOCKER_COMPOSE_FILE} up -d --wait playwright`, {stdio: 'inherit'});
};

const isStorybookReady = async () => {
    try {
        const response = await fetch(`http://localhost:${STORYBOOK_PORT}/index.json`, {
            signal: AbortSignal.timeout(3000),
        });
        return response.ok;
    } catch (error) {
        return false;
    }
};

const buildStoryUrl = (storyId, {skin, platform, args, density}) => {
    const params = new URLSearchParams();
    params.set('id', storyId);
    params.set('viewMode', 'story');

    if (skin) {
        params.set('skin', skin);
    }

    if (platform) {
        params.set('platform', platform);
    }

    if (density) {
        params.set('density', density);
    }

    if (args && Object.keys(args).length > 0) {
        params.set(
            'args',
            Object.entries(args)
                .map(([key, value]) => `${key}:${value}`)
                .join(';')
        );
    }

    return `http://localhost:${STORYBOOK_PORT}/iframe.html?${params.toString()}`;
};

const launchLocalBrowser = async ({slowMo, log}) => {
    try {
        const browser = await chromium.launch({...LAUNCH_OPTIONS, headless: false, slowMo});
        log(`Local browser: Chromium ${browser.version()} of Playwright`);
        return browser;
    } catch (error) {
        throw new Error(
            `Cannot start the local Chromium of Playwright. Run "yarn playwright install chromium". ${
                error.message.split('\n')[0]
            }`
        );
    }
};

const connectToServer = async ({slowMo, log}) => {
    await ensurePlaywrightServer({log});

    // '<loopback>' lets the browser in the container reach the Storybook of this machine as localhost.
    const browser = await chromium.connect(PLAYWRIGHT_WS_ENDPOINT, {exposeNetwork: '<loopback>', slowMo});
    log(`Dockerized browser: Chromium ${browser.version()} at ${PLAYWRIGHT_WS_ENDPOINT}`);
    return browser;
};

const openStory = async (storyId, options = {}) => {
    const {
        device = 'DESKTOP',
        args,
        skin = 'Movistar',
        density,
        darkMode = false,
        viewport,
        acceptanceMode = true,
        headed = false,
        slowMo = headed ? 50 : 0,
        log = console.log,
    } = options;

    const deviceConfig = DEVICES[device];
    if (!deviceConfig) {
        throw new Error(`Unknown device "${device}". Use one of ${Object.keys(DEVICES).join(', ')}`);
    }

    if (!(await isStorybookReady())) {
        throw new Error(
            `Storybook does not answer on port ${STORYBOOK_PORT}. Run "yarn storybook" in another terminal.`
        );
    }

    const browser = headed ? await launchLocalBrowser({slowMo, log}) : await connectToServer({slowMo, log});

    const {width, height, deviceScaleFactor, isMobile, hasTouch, safeAreaInset} =
        viewport ?? deviceConfig.viewport;

    const probe = await browser.newPage();
    const browserUserAgent = await probe.evaluate(() => navigator.userAgent);
    await probe.close();

    const userAgent = deviceConfig.userAgent || browserUserAgent;

    const context = await browser.newContext({
        viewport: {width, height},
        deviceScaleFactor,
        isMobile,
        hasTouch,
        userAgent: acceptanceMode ? `${userAgent} acceptance-test` : userAgent,
        colorScheme: darkMode ? 'dark' : 'light',
        locale: 'es-ES',
        timezoneId: 'UTC',
    });
    const page = await context.newPage();

    const messages = [];
    const pageErrors = [];
    const failedRequests = [];

    page.on('console', (message) => {
        messages.push({type: message.type(), text: message.text()});
    });
    page.on('pageerror', (error) => {
        pageErrors.push({message: error.message, stack: error.stack});
    });
    page.on('requestfailed', (request) => {
        failedRequests.push({url: request.url(), reason: request.failure()?.errorText});
    });

    if (acceptanceMode) {
        await page.addInitScript((styles) => {
            window.addEventListener('DOMContentLoaded', () => {
                const style = document.createElement('style');
                style.textContent = styles;
                document.head.appendChild(style);
            });
        }, stabilityStyles(safeAreaInset));
    }

    const url = buildStoryUrl(storyId, {skin, platform: deviceConfig.platform, args, density});
    log(`Opening ${url}`);
    await page.goto(url, {waitUntil: 'networkidle'});
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const close = async () => {
        await context.close();
        await browser.close();
    };

    return {
        browser,
        context,
        page,
        headed,
        errors: {messages, pageErrors, failedRequests},
        close,
    };
};

const measure = (page, selector) =>
    page.evaluate((currentSelector) => {
        const element = document.querySelector(currentSelector);
        if (!element) {
            return null;
        }

        const rect = element.getBoundingClientRect();
        const computedStyle = getComputedStyle(element);

        return {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            padding: computedStyle.padding,
            margin: computedStyle.margin,
            border: computedStyle.border,
            backgroundColor: computedStyle.backgroundColor,
            color: computedStyle.color,
            font: computedStyle.font,
            zIndex: computedStyle.zIndex,
        };
    }, selector);

module.exports = {
    DEVICES,
    PLAYWRIGHT_WS_ENDPOINT,
    STORYBOOK_PORT,
    buildStoryUrl,
    ensurePlaywrightServer,
    measure,
    openStory,
    wait,
};
