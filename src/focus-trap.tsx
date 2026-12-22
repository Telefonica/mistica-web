'use client';
import * as React from 'react';
import ReactFocusLock from 'react-focus-lock';

type Props = {
    children: React.ReactNode;
    className?: string;
    disabled?: boolean;
    group?: string;
    returnFocus?: React.ComponentProps<typeof ReactFocusLock>['returnFocus'];
};

export const FocusTrapGroupContext = React.createContext<string | undefined>(undefined);

const FocusTrap = ({children, disabled, className, group, returnFocus = true}: Props): JSX.Element => {
    const parentGroup = React.useContext(FocusTrapGroupContext);
    const id = React.useId();
    const groupId = group ?? id;

    return (
        <ReactFocusLock
            noFocusGuards
            disabled={disabled}
            className={className}
            group={groupId}
            returnFocus={returnFocus}
        >
            <FocusTrapGroupContext.Provider value={disabled ? parentGroup : groupId}>
                {children}
            </FocusTrapGroupContext.Provider>
        </ReactFocusLock>
    );
};

export default FocusTrap;
