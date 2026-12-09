import {test, expect} from '../test-utils/playwright';
import {openStoryPage, screen} from '../test-utils';

test('Placeholder does not overflow a scrollable container with the same height', async () => {
    await openStoryPage({id: 'private-placeholder--scrollable-container'});

    const container = await screen.findByRole('region', {name: 'Scrollable placeholder container'});
    const {clientHeight, scrollHeight} = await container.evaluate((element) => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
    }));

    expect(clientHeight).toBeGreaterThan(0);
    expect(scrollHeight).toBe(clientHeight);
});
