// Only the subset of the dynamically loaded PDF.js API used by this app.
export interface PdfRenderTask {
    promise: Promise<void>;
    cancel(): void;
}

interface PdfViewport { width: number; height: number; rotation: number }
interface PdfPage {
    rotate: number;
    getViewport(options: { scale: number; rotation?: number }): PdfViewport;
    render(options: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewport }): PdfRenderTask;
    getTextContent(): Promise<{ items: ({ str: string } | { type: string })[] }>;
}

interface PdfReference { num: number; gen: number }
type PdfDestination = [PdfReference | number, ...unknown[]];

export interface PdfOutlineEntry {
    title: string;
    dest: string | PdfDestination | null;
    items: PdfOutlineEntry[];
}

export interface PdfDocument {
    numPages: number;
    getPage(pageNumber: number): Promise<PdfPage>;
    getOutline(): Promise<PdfOutlineEntry[] | null>;
    getDestination(name: string): Promise<PdfDestination | null>;
    getPageIndex(ref: PdfReference): Promise<number>;
}

export interface PdfLibrary {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument(options: { data: ArrayBuffer | Uint8Array }): { promise: Promise<PdfDocument> };
}

declare global {
    interface Window { pdfjsLib?: PdfLibrary }
}
