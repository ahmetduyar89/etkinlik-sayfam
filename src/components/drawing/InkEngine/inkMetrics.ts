import type { Point } from '../../../types';

export interface InkMetrics {
    samples: number; points: number; predictions: number; processingMs: number; renderMs: number;
    pressure: number; velocity: number; tilt: number;
    raw: Point[]; filtered: Point[]; predicted: Point[];
}
export const emptyInkMetrics = (): InkMetrics => ({ samples: 0, points: 0, predictions: 0,
    processingMs: 0, renderMs: 0, pressure: 0, velocity: 0, tilt: 0, raw: [], filtered: [], predicted: [] });
