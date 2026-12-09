import * as React from 'react';
import {renderToString} from 'react-dom/server.node';
import {ThemeContextProvider, Image} from '..';
import {makeTheme} from './test-utils';

test('Image renders the inline script in SSR html, so the image becomes visible before hydration', () => {
    const html = renderToString(
        <ThemeContextProvider theme={makeTheme()}>
            <Image src="using-vr.jpg" aspectRatio="16:9" width={200} />
        </ThemeContextProvider>
    );

    // The script makes the img visible as soon as it finishes loading, without waiting for
    // React to hydrate, so it must be part of the server rendered html.
    expect(html).toContain('<script>');
    expect(html).toContain('var img = document.getElementById(');
    expect(html).toContain('if (img.complete)');
    expect(html).toContain("img.addEventListener('load'");
});
