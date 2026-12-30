import {test, expectScreenshot} from '../test-utils/playwright';
import {openStoryPage, screen} from '../test-utils';
import {normalizeVariant} from '../theme-variant-context';

for (const testCase of [
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'default',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: '',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'inverse',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'over inverse',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'alternative',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'over alternative',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'inverse',
        variantOutside: 'default',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'inverse',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'inverse',
        variantOutside: 'inverse',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'inverse over inverse',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'inverse',
        variantOutside: 'alternative',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'inverse over alternative',
    },
    {
        actions: 'button and link',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'default',
        closable: false,
        asset: true,
        ariaLabel: '',
        case: 'not closable',
    },
    {
        actions: 'link',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'default',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'with button link',
    },
    {
        actions: 'none',
        title: 'Some title',
        variant: 'default',
        variantOutside: 'default',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'without actions',
    },
    {
        actions: 'none',
        title: '',
        variant: 'default',
        variantOutside: 'default',
        closable: false,
        asset: false,
        ariaLabel: 'Payment alert',
        case: 'only description',
    },
    {
        actions: 'none',
        title: '',
        variant: 'default',
        variantOutside: 'default',
        closable: true,
        asset: false,
        ariaLabel: 'Payment alert',
        case: 'only description and closable',
    },
] as const) {
    const {actions, title, variant, variantOutside, closable, asset, ariaLabel} = testCase;
    test(`Callout ${testCase.case}`, async () => {
        await openStoryPage({
            id: 'components-callout--default',
            args: {
                actions,
                title,
                variant: normalizeVariant(variant),
                variantOutside: normalizeVariant(variantOutside),
                closable,
                asset,
                ariaLabel,
            },
        });

        const callout = await screen.findByRole('region');
        await expectScreenshot(callout);
    });
}

for (const testCase of [
    {
        actions: 'button and link',
        title: 'Some title',
        closable: true,
        asset: true,
        ariaLabel: '',
        case: 'small',
    },
    {
        actions: 'none',
        title: '',
        closable: false,
        asset: false,
        ariaLabel: 'Payment alert',
        case: 'small only description',
    },
] as const) {
    const {actions, title, closable, asset, ariaLabel} = testCase;
    test(`Callout ${testCase.case}`, async () => {
        await openStoryPage({
            id: 'components-callout--default',
            args: {
                actions,
                title,
                variant: normalizeVariant('default'),
                variantOutside: normalizeVariant('default'),
                closable,
                asset,
                small: true,
                ariaLabel,
            },
        });

        const callout = await screen.findByRole('region');
        await expectScreenshot(callout);
    });
}
