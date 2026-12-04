import {test, expectScreenshot} from '../test-utils/playwright';
import {openStoryPage, screen, renderingTolerance} from '../test-utils';

for (const testCase of [
    {type: 'square', stacked: true, inverse: false},
    {type: 'circle', stacked: true, inverse: false},
    {type: 'square', stacked: false, inverse: false},
    {type: 'circle', stacked: false, inverse: false},
    {type: 'square', stacked: true, inverse: true},
    // CI can intermittently differ by 55 pixels around the photo-avatar edges in this case.
    // If rendering cannot be stabilized, increase only this case's tolerance and verify that
    // missing borders and changed overlap still fail.
    {type: 'circle', stacked: true, inverse: true},
    {type: 'square', stacked: false, inverse: true},
    {type: 'circle', stacked: false, inverse: true},
] as const) {
    const {type, stacked, inverse} = testCase;
    test(`Stacking Group. type={${testCase.type}} stacked={${testCase.stacked}} inverse={${testCase.inverse}}`, async () => {
        const variantOutside = inverse ? 'brand' : 'default';
        await openStoryPage({
            id: 'components-stackinggroup--default',
            device: 'DESKTOP',
            args: {type, stacked, variantOutside},
        });

        const element = await screen.findByTestId('stacking-group');
        await expectScreenshot(element, renderingTolerance);
    });
}
