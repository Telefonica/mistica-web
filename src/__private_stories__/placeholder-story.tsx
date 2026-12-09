import * as React from 'react';
import {Placeholder} from '..';

export default {
    title: 'Private/Placeholder',
};

const PLACEHOLDER_HEIGHT = 120;

export const ScrollableContainer: StoryComponent = () => (
    <div
        role="region"
        aria-label="Scrollable placeholder container"
        style={{height: PLACEHOLDER_HEIGHT, overflow: 'auto'}}
    >
        <Placeholder height={PLACEHOLDER_HEIGHT} />
    </div>
);
