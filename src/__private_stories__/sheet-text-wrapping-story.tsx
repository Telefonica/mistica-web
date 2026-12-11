import * as React from 'react';
import {Box, ButtonPrimary, Sheet, SheetBody} from '..';

export default {
    title: 'Private/Sheet text wrapping',
    parameters: {fullScreen: true},
};

export const Default: StoryComponent<{title: string}> = ({title}) => {
    const [open, setOpen] = React.useState(false);

    return (
        <Box padding={16}>
            <ButtonPrimary onPress={() => setOpen(true)}>Open sheet</ButtonPrimary>
            {open && (
                <Sheet onClose={() => setOpen(false)}>
                    {({modalTitleId, closeModal}) => (
                        <SheetBody
                            modalTitleId={modalTitleId}
                            title={title}
                            description={'Body content that remains readable when scrolling. '.repeat(30)}
                            button={<ButtonPrimary onPress={closeModal}>Continue</ButtonPrimary>}
                        />
                    )}
                </Sheet>
            )}
        </Box>
    );
};

Default.args = {title: 'Sheet title'};
Default.argTypes = {title: {control: {type: 'text'}}};
