'use client';
import * as React from 'react';

export const TooltipTargetContext = React.createContext<string | undefined>(undefined);

export type PopoverTriggerProps = {
    'aria-expanded': boolean;
    'aria-haspopup': 'dialog';
    'aria-controls'?: string;
};

export const PopoverTriggerContext = React.createContext<PopoverTriggerProps | undefined>(undefined);

export const mergeDescriptionIds = (...descriptions: Array<string | undefined>): string | undefined => {
    const ids = descriptions.flatMap((description) => description?.split(/\s+/).filter(Boolean) ?? []);
    return [...new Set(ids)].join(' ') || undefined;
};

export const useTooltipDescription = (description?: string): string | undefined => {
    const tooltipId = React.useContext(TooltipTargetContext);
    return mergeDescriptionIds(description, tooltipId);
};
