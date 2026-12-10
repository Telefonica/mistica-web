import * as React from 'react';
import {Box, DateField, DateTimeField, Grid} from '..';

export default {
    title: 'Private/Date picker viewport',
    parameters: {fullScreen: true},
    argTypes: {
        component: {options: ['DateField', 'DateTimeField'], control: 'select'},
        position: {options: ['top', 'center', 'bottom'], control: 'select'},
        scrollablePage: {control: 'boolean'},
    },
};

type Args = {
    component: 'DateField' | 'DateTimeField';
    position: 'top' | 'center' | 'bottom';
    scrollablePage: boolean;
};

export const Default: StoryComponent<Args> = ({component, position, scrollablePage}) => {
    const Component = component === 'DateField' ? DateField : DateTimeField;
    const alignContent = {top: 'start', center: 'center', bottom: 'end'} as const;

    return (
        <>
            <Grid minHeight="100vh" alignContent={alignContent[position]} justifyItems="end">
                <Box width={200} padding={8}>
                    <Component fullWidth name="date" label="Date" />
                </Box>
            </Grid>
            {scrollablePage && <Box padding={16}>Scrollable page</Box>}
        </>
    );
};

Default.args = {component: 'DateField', position: 'top', scrollablePage: false};
