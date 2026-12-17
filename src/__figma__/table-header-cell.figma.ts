// url=https://www.figma.com/design/DSWhPLyJzbliP1fBrLxDUR/M%C3%ADstica-Desktop?node-id=18880-1197
// source=src/table.tsx
// component=Table
import figma from 'figma';

const instance = figma.selectedInstance;

const headerLayer = instance.findText('HEADER');
const header = headerLayer.type === 'TEXT' ? headerLayer.textContent : 'Header';

// "Content align" VARIANT maps onto the `columnTextAlign` prop.
const columnTextAlign = instance.getEnum('Content align', {Left: 'left', Right: 'right'});

// "Slot" VARIANT maps onto a heading item with a `slot`, rendered next to the title.
const hasSlot = instance.getEnum('Slot', {True: true, False: false});

// todo https://github.com/Telefonica/mistica-web/issues/1804 map sortable and filter when the library component has them
const heading = hasSlot
    ? figma.code`{title: '${header}', slot: <IconInformationRegular size={16} />}`
    : figma.code`'${header}'`;

export default {
    example: figma.code`
        <Table
            heading={[${heading}]}
            content={[['Cell']]}
            columnTextAlign="${columnTextAlign}"
        />
    `,
    imports: [
        'import {Table} from "@telefonica/mistica";',
        'import IconInformationRegular from "@telefonica/mistica-icons/icon-information-regular";',
    ],
    id: 'table-header-cell',
    metadata: {nestable: false},
};
