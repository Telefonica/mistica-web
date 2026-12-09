import * as React from 'react';
import {addons, types, useParameter} from 'storybook/manager-api';
import {AddonPanel, Button, SyntaxHighlighter} from 'storybook/internal/components';
import {STORY_RENDERED} from 'storybook/internal/core-events';
import {CODE_REQUEST, CODE_RESPONSE} from './events';

import type {CodeResponse} from './events';

const StoryCode = () => {
    const fileName = useParameter<string>('fileName');
    const [source, setSource] = React.useState<CodeResponse>();
    const [copyStatus, setCopyStatus] = React.useState<'idle' | 'copied' | 'error'>('idle');

    React.useEffect(() => {
        setCopyStatus('idle');
    }, [fileName]);

    const copySource = async () => {
        if (!source?.code || source.fileName !== fileName) {
            return;
        }

        try {
            await navigator.clipboard.writeText(source.code);
            setCopyStatus('copied');
        } catch {
            setCopyStatus('error');
        }
    };

    React.useEffect(() => {
        const channel = addons.getChannel();
        const receiveSource = (response: CodeResponse) => {
            if (response.fileName === fileName) {
                setSource(response);
            }
        };
        const requestSource = () => channel.emit(CODE_REQUEST, {fileName});

        channel.on(CODE_RESPONSE, receiveSource);
        channel.on(STORY_RENDERED, requestSource);
        requestSource();

        return () => {
            channel.off(CODE_RESPONSE, receiveSource);
            channel.off(STORY_RENDERED, requestSource);
        };
    }, [fileName]);

    if (!fileName) {
        return <p>No source code available for this story.</p>;
    }

    if (source?.fileName !== fileName) {
        return <p role="status">Loading story source…</p>;
    }

    return (
        <div
            style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
            }}
        >
            <div style={{padding: 16, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 16}}>
                <span style={{flex: 1, minWidth: 0, overflowWrap: 'anywhere'}}>{fileName}</span>
                <Button onClick={copySource} disabled={source.code === null}>
                    {copyStatus === 'copied' ? 'Copied' : 'Copy'}
                </Button>
                {copyStatus === 'error' && <span role="alert">Could not copy. Please try again.</span>}
            </div>
            <div
                role="region"
                aria-label="Story source"
                style={{flex: 1, minHeight: 0, overflow: 'auto', padding: '0 16px 16px'}}
            >
                <p>Original story source. Changes made in Controls are not reflected here.</p>
                {source.code === null ? (
                    <p>No source code available for this story.</p>
                ) : (
                    <SyntaxHighlighter language="tsx" bordered padded showLineNumbers>
                        {source.code}
                    </SyntaxHighlighter>
                )}
            </div>
        </div>
    );
};

addons.register('mistica/story-code', () => {
    addons.add('mistica/story-code/panel', {
        type: types.PANEL,
        title: 'Code',
        render: ({active}) => <AddonPanel active={!!active}>{active && <StoryCode />}</AddonPanel>,
    });
});
