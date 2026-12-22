import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react';
import { RotateCcw } from 'lucide-react';
import type { DrawConfig, Point } from '../../../types';
import { actualSamples, InkInput, smoothingFactor } from '../InkEngine/input';
import { detectInputProfile } from '../InkEngine/deviceProfile';
import { renderFreehandStroke } from '../penEngine';
import type { GoodnotesPen } from './types';

interface Trial {
    samples: { event: PointerEvent; pos: Point }[];
    complete: boolean;
}

/** Local-only ink. Replay input when settings change, without touching the notebook's undo stack. */
export function PenPractice({ config, pen }: { config: DrawConfig; pen: GoodnotesPen }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const repaint = useRef<() => void>(() => {});
    const trials = useRef<Trial[]>([]);
    const active = useRef<number | null>(null);
    const [dirty, setDirty] = useState(false);
    const { color, width, pressureResponse, tipSharpness, boardMode, streamlineLevel } = config;
    const light = parseInt(color.slice(1, 3), 16) * .3 + parseInt(color.slice(3, 5), 16) * .59 +
        parseInt(color.slice(5, 7), 16) * .11 > 185;

    useLayoutEffect(() => {
        const canvas = ref.current!;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const paint = () => {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            const dpr = Math.min(3, window.devicePixelRatio || 1);
            const pixelW = Math.round(w * dpr), pixelH = Math.round(h * dpr);
            if (canvas.width !== pixelW || canvas.height !== pixelH) {
                canvas.width = pixelW;
                canvas.height = pixelH;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = color;
            const draw = (points: Point[], inkComplete: boolean) => renderFreehandStroke(ctx, {
                tool: 'pencil', inkVersion: 5, penType: pen, points, color, width,
                inkComplete, tipSharpness, pressureResponse,
            }, width);
            if (!trials.current.length) {
                draw(Array.from({length: 160}, (_, i) => {
                    const t = i / 159, a = t * Math.PI * 8;
                    return { x: 24 + (w - 48) * t - 14 * Math.sin(a), y: h / 2 + 17 * Math.cos(a),
                        p: .55 + .36 * Math.sin(a / 2), velocity: 420, timestamp: i * 8 };
                }), true);
            }
            for (const trial of trials.current) {
                const filter = new InkInput(smoothingFactor(streamlineLevel), false,
                    detectInputProfile(trial.samples[0].event, boardMode));
                const points: Point[] = [];
                for (const { event, pos } of trial.samples) {
                    const end = event.type === 'pointerup';
                    const point = filter.sample(event, pos, pen, end);
                    if (!point) continue;
                    if (end && points.length) {
                        const last = points[points.length - 1];
                        if (Math.hypot(last.x - pos.x, last.y - pos.y) <= .01) continue;
                        point.p = last.p;
                    }
                    points.push(point);
                }
                draw(points, trial.complete);
            }
        };
        let frame = 0;
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
        };
        repaint.current = schedule;
        const observer = new ResizeObserver(schedule);
        observer.observe(canvas);
        paint();
        return () => { observer.disconnect(); cancelAnimationFrame(frame); };
    }, [pen, color, width, pressureResponse, tipSharpness, boardMode, streamlineLevel]);

    const sample = (e: ReactPointer<HTMLCanvasElement>) => {
        if (active.current !== e.pointerId) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const trial = trials.current.at(-1)!;
        for (const event of actualSamples(e.nativeEvent)) {
            if (trial.samples.length >= 1500) break;
            trial.samples.push({ event, pos: { x: event.clientX - rect.left, y: event.clientY - rect.top } });
        }
        if (e.type === 'pointerup') {
            active.current = null;
            trial.complete = true;
        }
        repaint.current();
    };
    const cancel = (e: ReactPointer) => {
        if (active.current !== e.pointerId) return;
        active.current = null;
        trials.current.pop();
        setDirty(Boolean(trials.current.length));
        repaint.current();
    };
    return <div className={'gn-practice' + (light ? ' is-dark' : '')}>
        <div><span>{dirty ? 'Deneme alanı' : 'Burada yazmayı dene'}</span>
            <button type="button" aria-label="Deneme alanını temizle" disabled={!dirty} onClick={() => {
                active.current = null; trials.current = []; setDirty(false); repaint.current();
            }}><RotateCcw size={15}/>Temizle</button>
        </div>
        <canvas ref={ref} aria-label="Kalem deneme alanı" onPointerDown={e => {
            if (active.current !== null || e.button !== 0 || (e.pointerType === 'touch' && config.fingerPan)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            active.current = e.pointerId;
            if (trials.current.length >= 16) trials.current.shift();
            trials.current.push({ samples: [], complete: false });
            setDirty(true);
            sample(e);
        }} onPointerMove={sample} onPointerUp={sample} onPointerCancel={cancel} onLostPointerCapture={cancel}/>
    </div>;
}
