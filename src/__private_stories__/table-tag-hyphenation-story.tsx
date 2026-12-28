import * as React from 'react';
import {Table, Tag} from '..';

export default {
    title: 'Private/Table Tag hyphenation',
    parameters: {fullScreen: true},
};

export const Default: StoryComponent<{language: string}> = ({language}) => (
    <div lang={language}>
        <Table
            heading={['Status', 'Name', 'Plan', 'Price']}
            content={[
                [<Tag type="warning">Pending telecommunications</Tag>, 'Alex', 'Premium fiber', '39.99 €'],
                [<Tag type="warning">Pendiente de telecomunicaciones</Tag>, 'Sam', 'Basic fiber', '19.99 €'],
            ]}
        />
    </div>
);

Default.args = {language: 'es-ES'};
Default.argTypes = {language: {options: ['es-ES', 'en-US'], control: {type: 'select'}}};

export const GermanHeaders: StoryComponent = () => (
    <div lang="de-DE">
        <Table
            heading={[
                'Tarif',
                'Mindestvertragslaufzeit',
                'Datenübertragungsgeschwindigkeit',
                'Durchschnittspreis',
            ]}
            content={[
                [<Tag type="warning">Aktiv</Tag>, '24 Monate', '1 Gbit/s', '39,99 €'],
                [<Tag type="warning">Verfügbar</Tag>, '12 Monate', '250 Mbit/s', '19,99 €'],
            ]}
        />
    </div>
);
