import {test, expectScreenshot} from '../../test-utils/playwright';
import {openStoryPage, screen} from '../../test-utils';

const expectAiCardSnapshot = async () => {
    const element = await screen.findByTestId('ai-card');
    await expectScreenshot(element);
};

test('AiCard static text', async () => {
    await openStoryPage({
        id: 'community-vivo-aicard--static-text',
        device: 'MOBILE_IOS',
        args: {text: 'Lorem ipsum consectetur'},
    });

    await expectAiCardSnapshot();
});

test('AiCard line break at chars', async () => {
    await openStoryPage({
        id: 'community-vivo-aicard--static-text',
        device: 'MOBILE_IOS',
        args: {text: 'Lorem ipsum consectetur', lineBreakAtChars: 8},
    });

    await expectAiCardSnapshot();
});
