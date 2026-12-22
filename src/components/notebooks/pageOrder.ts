import type { Notebook } from '../../types';

type PageEdit = { kind: 'insert' | 'duplicate' | 'delete'; index: number }
    | { kind: 'move'; from: number; to: number };

/** Canvas indices are zero-based. Bookmarks, rotations and source PDF pages are one-based. */
export function pageMetadataAfterEdit(notebook: Pick<Notebook, 'pdf_bookmarks' | 'pdf_rotations'>,
    total: number, pdfMap: (number | null)[] | null, edit: PageEdit): Partial<Notebook> {
    const order: (number | null)[] = Array.from({length: total}, (_, i) => i + 1);
    switch (edit.kind) {
        case 'insert': order.splice(edit.index, 0, null); break;
        case 'delete': order.splice(edit.index, 1); break;
        case 'duplicate': order.splice(edit.index + 1, 0, order[edit.index]); break;
        case 'move': order.splice(edit.to, 0, order.splice(edit.from, 1)[0]); break;
    }
    const patch: Partial<Notebook> = {};
    if (pdfMap) {
        patch.pdf_page_map = order.map(source => source === null ? null : pdfMap[source - 1] ?? null);
        patch.page_count = order.length;
    }
    if (notebook.pdf_bookmarks?.length) {
        const marked = new Set(notebook.pdf_bookmarks);
        patch.pdf_bookmarks = order.flatMap((source, i) =>
            source !== null && marked.has(source) && !(edit.kind === 'duplicate' && i === edit.index + 1) ? [i + 1] : []);
    }
    if (notebook.pdf_rotations && Object.keys(notebook.pdf_rotations).length) {
        const rotations: Record<number, number> = {};
        order.forEach((source, i) => {
            if (source !== null && notebook.pdf_rotations?.[source]) rotations[i + 1] = notebook.pdf_rotations[source];
        });
        patch.pdf_rotations = rotations;
    }
    return patch;
}
