import {test, expectScreenshot} from '../test-utils/playwright';
import {openStoryPage, screen, setRootFontSize} from '../test-utils';

const DEFAULT_ROOT_FONT_SIZE = 16;
const DOUBLE_ROOT_FONT_SIZE = DEFAULT_ROOT_FONT_SIZE * 2;

for (const position of ['top-right', 'bottom-left'] as const) {
    test(`Snackbar position=${position} on desktop`, async () => {
        const page = await openStoryPage({
            id: 'components-snackbar--default',
            device: 'DESKTOP',
            args: {position, persistent: true},
        });

        await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
        await screen.findByRole('alert');
        await expectScreenshot(page);
    });
}

test('informative', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('critical', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {type: 'CRITICAL'},
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('long message', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            message: 'The quick brown fox jumps over the lazy dog - Pack my box with five dozen liquor jugs',
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('long action', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            buttonText: 'This action is long enough',
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('long action and message', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            message: 'The quick brown fox jumps over the lazy dog - Pack my box with five dozen liquor jugs',
            buttonText: 'This action is long enough',
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('with dismiss button', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            dismiss: true,
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('with dismiss button and long message', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            message: 'The quick brown fox jumps over the lazy dog - Pack my box with five dozen liquor jugs',
            dismiss: true,
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('with dismiss button and long action', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            buttonText: 'This action is long enough',
            dismiss: true,
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

test('with dismiss button and long action and message', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_ANDROID',
        args: {
            message: 'The quick brown fox jumps over the lazy dog - Pack my box with five dozen liquor jugs',
            buttonText: 'This action is long enough',
            dismiss: true,
        },
    });

    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    const snackbar = await screen.findByRole('alert');
    await expectScreenshot(snackbar);
});

['INFORMATIVE', 'CRITICAL'].forEach((type) => {
    test(`${type} in dark mode`, async () => {
        await openStoryPage({
            id: 'components-snackbar--default',
            device: 'MOBILE_ANDROID',
            args: {type},
            isDarkMode: true,
        });

        await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
        const snackbar = await screen.findByRole('alert');
        await expectScreenshot(snackbar);
    });
});

test('Snackbar wraps a long action at 200% font size', async () => {
    await openStoryPage({
        id: 'components-snackbar--default',
        device: 'MOBILE_IOS_SMALL',
        args: {
            message: 'A long message that must remain fully readable',
            buttonText: 'A long action that must remain fully readable',
            persistent: true,
            dismiss: true,
        },
    });
    await setRootFontSize(32);
    await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
    await expectScreenshot(await screen.findByRole('alert'));
});

for (const fontSize of [DEFAULT_ROOT_FONT_SIZE, DOUBLE_ROOT_FONT_SIZE]) {
    test(`Snackbar wraps a long action on a wide desktop at font size ${fontSize}`, async () => {
        await openStoryPage({
            id: 'components-snackbar--default',
            device: 'EXTRA_LARGE_DESKTOP',
            args: {
                message: 'A long message that must remain fully readable on a wide desktop',
                buttonText:
                    'A long action that must remain fully readable even when its label spans several lines',
                persistent: true,
                dismiss: true,
            },
        });
        await setRootFontSize(fontSize);
        await (await screen.findByRole('button', {name: 'Open Snackbar'})).click();
        await expectScreenshot(await screen.findByRole('alert'));
    });
}
