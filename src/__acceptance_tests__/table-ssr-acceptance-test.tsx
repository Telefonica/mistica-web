import {test} from '../test-utils/playwright';
import {openSSRPage} from '../test-utils';

test('ssr table with sort and filter controls, desktop', async () => {
    await openSSRPage({name: 'table', device: 'DESKTOP'});
});

test('ssr table with sort and filter controls, collapse-rows on mobile', async () => {
    await openSSRPage({name: 'table', device: 'MOBILE_IOS'});
});
