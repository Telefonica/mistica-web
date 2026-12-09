import {openStoryPage, screen} from '../test-utils';
import {test, expectScreenshot} from '../test-utils/playwright';

['light', 'dark'].forEach((colorScheme) => {
    test.describe(`Date fields in ${colorScheme} mode`, () => {
        [
            {
                componentName: 'DateField',
                storyId: 'components-input-fields-datefield--uncontrolled',
                typedDate: '06' + '10' + '1980',
            },
            {
                componentName: 'DateTimeField',
                storyId: 'components-input-fields-datetimefield--uncontrolled',
                typedDate: '06' + '10' + '1980' + '13' + '14',
            },
        ].forEach(({componentName, storyId, typedDate}) => {
            test(componentName, async () => {
                const page = await openStoryPage({
                    id: storyId,
                    isDarkMode: colorScheme === 'dark',
                    args: {defaultValue: ''},
                });

                const field = await screen.findByLabelText('Label');
                await field.focus();
                await field.pressSequentially(typedDate);
                await field.click();

                await expectScreenshot(page);
            });
        });
    });
});
