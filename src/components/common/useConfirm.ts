import { createContext, useContext } from 'react';

export interface ConfirmOptions {
    title?: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'default';
}

export type Confirm = (opts: ConfirmOptions) => Promise<boolean>;

export const ConfirmContext = createContext<Confirm | null>(null);

export function useConfirm(): Confirm {
    const ctx = useContext(ConfirmContext);
    if (!ctx)
        throw new Error('useConfirm must be used within a ConfirmDialogProvider');
    return ctx;
}
