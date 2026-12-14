import { createContext, useContext } from 'react';

export interface PromptOptions {
    title?: string;
    message?: string;
    placeholder?: string;
    defaultValue?: string;
    confirmLabel?: string;
    cancelLabel?: string;
}

export type Prompt = (opts: PromptOptions) => Promise<string | null>;

export const PromptContext = createContext<Prompt | null>(null);

export function usePrompt(): Prompt {
    const ctx = useContext(PromptContext);
    if (!ctx)
        throw new Error('usePrompt must be used within a PromptDialogProvider');
    return ctx;
}
