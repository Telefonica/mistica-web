'use client';
import * as React from 'react';
import {CSSTransition} from 'react-transition-group';
import IconControlsRegular from '@telefonica/mistica-icons/icon-controls-regular';
import IconControlsFilled from '@telefonica/mistica-icons/icon-controls-filled';
import {IconButton} from './icon-button';
import {Portal} from './portal';
import Overlay from './overlay';
import FocusTrap from './focus-trap';
import {useTheme, useWindowSize} from './hooks';
import {applyCssVars} from './utils/css';
import {cancelEvent, listenResize} from './utils/dom';
import {ESC} from './utils/keys';
import {isRunningAcceptanceTest} from './utils/platform';
import * as styles from './table-filter.css';
import * as tokens from './text-tokens';

import type {TouchableElement} from './touchable';

const PANEL_OFFSET_FROM_TRIGGER = 8;
const PANEL_VIEWPORT_MARGIN = 8;
const PANEL_TRANSITION_DURATION_IN_MS = 120;

export type TableFilterPanelRenderProps = {
    close: () => void;
};

export type TableFilterColumn<Value = any> = {
    /**
     * Renders the filter trigger in the column header, which opens a panel with this content.
     * Without it, the column can only be filtered from outside the table (external mode).
     */
    renderPanel?: (
        props: TableFilterPanelRenderProps & {value: Value | undefined; onChange: (value: Value) => void}
    ) => React.ReactNode;
    /**
     * Rows are hidden when this returns false. It's only called while the column filter is active.
     * Without it, the table doesn't filter the rows of this column, for example when the content is
     * already filtered by the server.
     */
    match?: (params: {value: Value; cell: React.ReactNode; rowIndex: number}) => boolean;
    /** By default, a filter is active when its value is not undefined, null, an empty string or an empty array */
    isActive?: (value: Value | undefined) => boolean;
    /** Accessible label of the filter trigger and its panel. Defaults to "Filter {column title}" */
    'aria-label'?: string;
};

/** Filter value of every column, by column index */
export type TableFilterValues = Readonly<Record<number, unknown>>;

/**
 * The columns config is the same in both modes, only the owner of the filters value changes:
 * - internal: the table keeps the value (uncontrolled)
 * - external: the value comes from outside the table (controlled), so it can be changed by any
 *   component, like a search field or chips rendered above the table
 */
export type TableFiltering = {
    /** Filterable columns, by column index */
    columns: Readonly<Record<number, TableFilterColumn>>;
} & (
    | {
          mode: 'internal';
          defaultValue?: TableFilterValues;
          onChange?: (value: TableFilterValues) => void;
      }
    | {
          mode: 'external';
          value: TableFilterValues;
          onChange?: (value: TableFilterValues) => void;
      }
);

type ColumnFilter = {
    isActive: boolean;
    renderPanel?: (props: TableFilterPanelRenderProps) => React.ReactNode;
    'aria-label'?: string;
};

const isNotEmpty = (value: unknown): boolean =>
    value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && value.length === 0);

type IndexedRow<Row> = {row: Row; rowIndex: number};

export const useTableFiltering = <Row,>(
    filtering: TableFiltering | undefined,
    rows: ReadonlyArray<Row>,
    getCells: (row: Row) => ReadonlyArray<React.ReactNode>
): {
    getColumnFilter: (column: number) => ColumnFilter | undefined;
    /** Columns with a filter panel, sorted by column index */
    filterableColumns: ReadonlyArray<number>;
    visibleRows: ReadonlyArray<IndexedRow<Row>>;
} => {
    const [internalValue, setInternalValue] = React.useState<TableFilterValues>(
        () => (filtering?.mode === 'internal' && filtering.defaultValue) || {}
    );

    const initialModeRef = React.useRef(filtering?.mode);
    if (process.env.NODE_ENV !== 'production' && initialModeRef.current !== filtering?.mode) {
        console.error(
            `Table: filtering mode changed from "${initialModeRef.current}" to "${filtering?.mode}". The filtering mode must not change during the component's lifecycle.`
        );
        initialModeRef.current = filtering?.mode;
    }

    const indexedRows = rows.map((row, rowIndex) => ({row, rowIndex}));

    if (!filtering) {
        return {getColumnFilter: () => undefined, filterableColumns: [], visibleRows: indexedRows};
    }

    const value = filtering.mode === 'external' ? filtering.value : internalValue;

    const isColumnActive = (column: number): boolean => {
        const isActive = filtering.columns[column]?.isActive ?? isNotEmpty;
        return isActive(value[column]);
    };

    const setColumnValue = (column: number, columnValue: unknown) => {
        const nextValue = {...value, [column]: columnValue};
        if (filtering.mode === 'internal') {
            setInternalValue(nextValue);
        }
        filtering.onChange?.(nextValue);
    };

    const columns = Object.keys(filtering.columns)
        .map(Number)
        .sort((a, b) => a - b);
    const activeColumnsWithMatch = columns.filter(
        (column) => filtering.columns[column].match && isColumnActive(column)
    );

    return {
        filterableColumns: columns.filter((column) => !!filtering.columns[column].renderPanel),
        getColumnFilter: (column) => {
            const columnFilter = filtering.columns[column];
            if (!columnFilter) {
                return undefined;
            }
            const {renderPanel} = columnFilter;
            return {
                isActive: isColumnActive(column),
                'aria-label': columnFilter['aria-label'],
                renderPanel: renderPanel
                    ? ({close}) =>
                          renderPanel({
                              close,
                              value: value[column],
                              onChange: (columnValue) => setColumnValue(column, columnValue),
                          })
                    : undefined,
            };
        },
        visibleRows: indexedRows.filter(({row, rowIndex}) =>
            activeColumnsWithMatch.every(
                (column) =>
                    filtering.columns[column].match?.({
                        value: value[column],
                        cell: getCells(row)[column],
                        rowIndex,
                    }) ?? true
            )
        ),
    };
};

type PanelPosition = {top: number; left: number; maxHeight: number};

type TableFilterTriggerProps = {
    isActive: boolean;
    renderPanel: (props: TableFilterPanelRenderProps) => React.ReactNode;
    label: string;
};

/**
 * Icon button that opens a floating panel anchored to it. The panel content is fully defined by the
 * product, so it behaves like a non-modal dialog: focus is trapped inside it and it can be closed
 * with Escape, by pressing outside, or by calling `close`.
 */
export const TableFilterTrigger = ({isActive, renderPanel, label}: TableFilterTriggerProps): JSX.Element => {
    const {texts, t} = useTheme();
    const [isOpen, setIsOpen] = React.useState(false);
    const [openCount, setOpenCount] = React.useState(0);
    const [position, setPosition] = React.useState<PanelPosition | null>(null);
    const triggerRef = React.useRef<TouchableElement | null>(null);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const panelId = React.useId();
    const windowSize = useWindowSize();

    const close = React.useCallback(() => setIsOpen(false), []);

    // IconButton doesn't expose these attributes, so we set them like Menu does with its target
    React.useEffect(() => {
        const trigger = triggerRef.current;
        if (!trigger) {
            return;
        }
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
            trigger.setAttribute('aria-controls', panelId);
        } else {
            trigger.removeAttribute('aria-controls');
        }
    }, [isOpen, panelId]);

    // Only Escape is handled: the rest of the keys belong to the panel content (inputs, checkboxes...)
    React.useEffect(() => {
        if (!isOpen) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === ESC) {
                cancelEvent(event);
                close();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, close]);

    React.useLayoutEffect(() => {
        const trigger = triggerRef.current;
        const panel = panelRef.current;
        if (!isOpen || !trigger || !panel) {
            setPosition(null);
            return;
        }

        const updatePosition = () => {
            const triggerRect = trigger.getBoundingClientRect();
            const spaceBelow = windowSize.height - triggerRect.bottom - PANEL_OFFSET_FROM_TRIGGER;
            const spaceAbove = triggerRect.top - PANEL_OFFSET_FROM_TRIGGER;
            const panelHeight = panel.scrollHeight;
            const placeBelow = spaceBelow >= panelHeight || spaceBelow >= spaceAbove;
            const maxHeight = Math.max(0, placeBelow ? spaceBelow : spaceAbove);
            const height = Math.min(panelHeight, maxHeight);

            // Aligned to the trigger's end edge, as filter triggers are rendered at the end of the header cell
            const panelWidth = panel.offsetWidth;
            const left = Math.max(
                PANEL_VIEWPORT_MARGIN,
                Math.min(
                    triggerRect.right - panelWidth,
                    windowSize.width - PANEL_VIEWPORT_MARGIN - panelWidth
                )
            );

            setPosition({
                left,
                top: placeBelow
                    ? triggerRect.bottom + PANEL_OFFSET_FROM_TRIGGER
                    : triggerRect.top - PANEL_OFFSET_FROM_TRIGGER - height,
                maxHeight,
            });
        };

        updatePosition();
        // The panel content can change its size while it's open (for example, a list of options that grows)
        return listenResize(panel, updatePosition);
    }, [isOpen, windowSize]);

    return (
        <>
            <IconButton
                ref={triggerRef}
                Icon={isActive ? IconControlsFilled : IconControlsRegular}
                onPress={() => {
                    if (!isOpen) {
                        setOpenCount((count) => count + 1);
                    }
                    setIsOpen(!isOpen);
                }}
                aria-label={label}
                aria-description={
                    isActive ? texts.tableFilterActiveLabel || t(tokens.tableFilterActiveLabel) : undefined
                }
                small
                type="neutral"
                backgroundType="transparent"
                bleedY
            />
            <Portal>
                <CSSTransition
                    in={isOpen}
                    nodeRef={panelRef}
                    timeout={isRunningAcceptanceTest() ? 0 : PANEL_TRANSITION_DURATION_IN_MS}
                    classNames={styles.panelTransitionClasses}
                    mountOnEnter
                    unmountOnExit
                >
                    <Overlay
                        onPress={(e) => {
                            cancelEvent(e);
                            close();
                        }}
                        disableScroll
                    >
                        <FocusTrap>
                            <div
                                ref={panelRef}
                                id={panelId}
                                role="dialog"
                                aria-label={label}
                                tabIndex={-1}
                                className={styles.panel}
                                data-positioned={position ? true : undefined}
                                style={applyCssVars({
                                    [styles.vars.maxWidth]: `${Math.max(
                                        0,
                                        windowSize.width - 2 * PANEL_VIEWPORT_MARGIN
                                    )}px`,
                                    ...(position && {
                                        [styles.vars.top]: `${position.top}px`,
                                        [styles.vars.left]: `${position.left}px`,
                                        [styles.vars.maxHeight]: `${position.maxHeight}px`,
                                    }),
                                })}
                            >
                                {/* A new key on every opening resets the panel content state */}
                                <React.Fragment key={openCount}>{renderPanel({close})}</React.Fragment>
                            </div>
                        </FocusTrap>
                    </Overlay>
                </CSSTransition>
            </Portal>
        </>
    );
};
