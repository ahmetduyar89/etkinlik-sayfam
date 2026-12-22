import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Pencil, User, Zap } from 'lucide-react';
import { testDeadline, remainingSeconds } from '../../utils/testTimer';
import { cn } from '../../utils/cn';
import { FullscreenToggle } from '../common/FullscreenToggle';
import { getFormattedHtml } from '../../utils/format-html';
import { StudentIdentityGate } from './StudentIdentityGate';
import { useStudentIdentity } from '../../lib/studentIdentity';
import { completeLearningAssignment } from '../../lib/learning';
import { auth, useFirestore } from '../../lib/firebase';
import { DrawingCanvas } from '../drawing/DrawingCanvas';
import { FloatingDrawingToolbar } from '../drawing/FloatingDrawingToolbar';
import { CompassTool } from '../tools/CompassTool';
import { NumberLineTool } from '../tools/NumberLineTool';
import { MiniCalculatorTool } from '../tools/MiniCalculatorTool';
import { PeriodicTableTool } from '../tools/PeriodicTableTool';
import { GeoGebraStudioTool } from '../tools/GeoGebraStudioTool';
import { SimpleMachinesTool } from '../tools/SimpleMachinesTool';
import { DnaGeneticsTool } from '../tools/DnaGeneticsTool';
import { MoleculeBuilderTool } from '../tools/MoleculeBuilderTool';
import { LinearGraphTool } from '../tools/LinearGraphTool';
import { MathFormulaTool } from '../tools/MathFormulaTool';
import { useToast } from '../common/useToast';
import { useSurfaceTint } from '../../utils/surfaceTint';
import type { Activity, DrawConfig, DrawingCanvasHandle, Submission } from '../../types';

interface StudentPortalProps {
    act: Activity;
}

export function StudentPortal({ act }: StudentPortalProps) {
    const { student, loading: identityLoading } = useStudentIdentity();
    const assignmentId = new URLSearchParams(location.search).get('assignmentId') || undefined;
    const pendingAnswers = React.useRef<Promise<unknown>>(Promise.resolve());
    const submissionSaved = React.useRef(false);
    const [deadline, setDeadline] = useState<number | null>(null);
    const submitting = React.useRef(false);
    const latestAnswers = React.useRef<Record<string, unknown>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [name, setName] = useState('');
    const [nameError, setNameError] = useState('');
    const [isStarted, setIsStarted] = useState(!act.is_test);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [isFinished, setIsFinished] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [submissionId, setSubmissionId] = useState<string | null>(null);
    const [isDrawingMode, setIsDrawingMode] = useState(false);
    const [drawConfig, setDrawConfig] = useState<DrawConfig>({
        tool: 'pencil',
        color: '#ff4d4d',
        width: 3,
        fillEnabled: false,
        stampIcon: '✅',
    });
    const [showWhiteboard, setShowWhiteboard] = useState(false);
    const [showCompass, setShowCompass] = useState(false);
    const [showNumberLine, setShowNumberLine] = useState(false);
    const [showCalculator, setShowCalculator] = useState(false);
    const [showPeriodicTable, setShowPeriodicTable] = useState(false);
    const [showGeogebra, setShowGeogebra] = useState(false);
    const [showSimpleMachines, setShowSimpleMachines] = useState(false);
    const [showDnaGenetics, setShowDnaGenetics] = useState(false);
    const [showMoleculeBuilder, setShowMoleculeBuilder] = useState(false);
    const [showLinearGraph, setShowLinearGraph] = useState(false);
    const [showMathFormula, setShowMathFormula] = useState(false);
    const [drawHistory, setDrawHistory] = useState({ canUndo: false, canRedo: false });
    const [iframeHeight, setIframeHeight] = useState(1000);
    const iframeRef = React.useRef<HTMLIFrameElement>(null);
    const canvasRef = React.useRef<DrawingCanvasHandle>(null);
    const submissionsHandler = useFirestore<Submission>('submissions');
    const isMountedRef = React.useRef(true);
    const toast = useToast();

    // Öğrenci ekranı tam ekran ve koyudur; kurulu uygulamada üstteki
    // saat/pil şeridi de aynı renge boyanır.
    useSurfaceTint('#0f172a');

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        if (deadline === null || isFinished) return;
        const tick = () => setTimeLeft(remainingSeconds(deadline, Date.now()));
        tick();
        const timer = window.setInterval(tick, 1000);
        document.addEventListener('visibilitychange', tick);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', tick);
        };
    }, [deadline, isFinished]);

    const handleSubmit = React.useCallback(async () => {
        if (isFinished || submitting.current) return;
        if (!navigator.onLine) { toast.error('Sonucu kaydetmek için internete bağlanın.'); return; }
        submitting.current = true;
        setIsSubmitting(true);
        try {
            await pendingAnswers.current.catch(() => undefined);
            if (submissionId && !submissionSaved.current) {
                await submissionsHandler.update(submissionId, { answers: latestAnswers.current, submitted_at: new Date().toISOString() });
                submissionSaved.current = true;
            }
            if (assignmentId) await completeLearningAssignment(assignmentId, submissionId || undefined);
            setIsFinished(true);
        } catch (err) {
            console.error('Submission update error:', err);
            toast.error('Sonuç kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.');
        } finally { submitting.current = false; setIsSubmitting(false); }
    }, [isFinished, submissionId, submissionsHandler, toast, assignmentId]);

    useEffect(() => {
        if (timeLeft !== 0 || isFinished) return;
        const retry = () => void handleSubmit();
        retry();
        window.addEventListener('online', retry);
        return () => window.removeEventListener('online', retry);
    }, [timeLeft, isFinished, handleSubmit]);

    const [formattedHtml, setFormattedHtml] = useState<string>('');
    const [isLoadingContent, setIsLoadingContent] = useState(true);
    const isRawHtml = act.content_mode === 'raw_html';

    useEffect(() => {
        const loadContent = async () => {
            setIsLoadingContent(true);
            try {
                let data = {
                    html_code: act.html_code,
                    js_code: act.js_code,
                    css_code: act.css_code,
                    external_libs: act.external_libs,
                    content_mode: act.content_mode
                };

                if (act.storage_url) {
                    try {
                        const res = await fetch(act.storage_url, { cache: 'no-cache' });
                        if (res.ok) {
                            const storageData = await res.json();
                            data = { ...data, ...storageData };
                        } else {
                            console.warn(`Storage URL returned non-ok: ${res.status}`);
                        }
                    } catch (err) {
                        console.warn('Storage content could not be loaded, using Firestore fallback:', err);
                    }
                }
                
                setFormattedHtml(getFormattedHtml(data));
            } catch (err) {
                console.error('Failed to load activity content:', err);
                toast.error(`İçerik yüklenemedi: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`);
            } finally {
                setIsLoadingContent(false);
            }
        };
        loadContent();
    }, [act, toast]);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.source !== iframeRef.current?.contentWindow || !event.data || typeof event.data !== 'object') return;
            const data = event.data as { type?: string; height?: number; data?: unknown; error?: string };
            if (data?.type === 'IFRAME_HEIGHT_SYNC' && (data.height ?? 0) > 0) {
                setIframeHeight(data.height as number);
            }
            if (data?.type === 'SIM_ANSWER' && submissionId && !submissionSaved.current) {
                if (submitting.current || (deadline !== null && Date.now() >= deadline)) return;
                if (!data.data || typeof data.data !== 'object' || Array.isArray(data.data)) return;
                latestAnswers.current = data.data as Record<string, unknown>;
                const answers = latestAnswers.current;
                pendingAnswers.current = pendingAnswers.current.catch(() => undefined).then(() => submissionsHandler.update(submissionId, { answers }));
                void pendingAnswers.current.catch(err => { console.error('Answer sync error:', err); toast.error('Cevaplar henüz kaydedilemedi. Bitirirken yeniden gönderilecek.'); });
            }
            if (data?.type === 'JS_ERROR') {
                const msg = data.error || '';
                if (msg && msg !== 'Script error.' && msg !== 'Script error') {
                    toast.error(`İçerik hatası: ${msg}`);
                }
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [deadline, submissionId, submissionsHandler, toast]);

    const handleToolbarCommand = (type: string) => {
        if (type === 'UNDO_DRAWING') canvasRef.current?.undo();
        else if (type === 'REDO_DRAWING') canvasRef.current?.redo();
        else if (type === 'CLEAR_DRAWING') canvasRef.current?.clear();
        else if (type === 'TOGGLE_WHITEBOARD') setShowWhiteboard((v) => !v);
    };

    const handleStart = async () => {
        if (!navigator.onLine) { toast.error('Teste başlamak için internete bağlanın.'); return; }
        const trimmed = student?.studentName || name.trim();
        if (!trimmed) {
            setNameError('Lütfen isminizi girin.');
            return;
        }
        setNameError('');
        setIsStarting(true);
        try {
            const res = await submissionsHandler.add({
                activity_id: act.id,
                student_name: trimmed,
                owner_uid: auth.currentUser?.uid || '',
                ...(student ? { student_id: student.studentId, class_id: student.classId } : {}),
                ...(assignmentId ? { assignment_id: assignmentId } : {}),
                started_at: new Date().toISOString(),
                answers: {},
                submitted_at: null,
            });
            if (isMountedRef.current) {
                setSubmissionId(res.id);
                if (act.has_timer) setDeadline(testDeadline(act.duration_minutes, Date.now()));
                setIsStarted(true);
            }
        } catch (err) {
            console.error('Submission create error:', err);
            toast.error('Teste başlanamadı. Bağlantınızı kontrol edip tekrar deneyin.');
        } finally {
            if (isMountedRef.current) setIsStarting(false);
        }
    };

    if (identityLoading && (act.is_test || assignmentId)) return <div className="p-8 text-center">Öğrenci oturumu kontrol ediliyor…</div>;
    if ((assignmentId || act.is_test && !auth.currentUser) && !student) return <StudentIdentityGate title="Etkinlik öğrenci girişi" />;

    if (isFinished) {
        return (
            <div className="min-h-[100svh] bg-white flex flex-col items-center justify-center p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-xl shadow-emerald-100">
                    <Zap className="w-10 h-10" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                    <h1 className="text-3xl font-black text-slate-800 tracking-tight">
                        {act.is_test ? 'Test Tamamlandı!' : 'Çalışma Tamamlandı!'}
                    </h1>
                    <a href="/?view=ogrenci" className="mt-3 block text-sm font-bold text-indigo-600">Çalışmalarıma dön</a>
                    <p className="text-slate-500 font-medium uppercase tracking-widest text-xs">
                        Cevaplarınız başarıyla kaydedildi.
                    </p>
                </div>
                <p className="text-slate-500 max-w-sm">
                    Dersi takip ettiğiniz için teşekkürler. Bu sekmeyi kapatabilirsiniz.
                </p>
            </div>
        );
    }

    if (timeLeft === 0 || submissionSaved.current) {
        return <main className="flex min-h-[100svh] flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-xl font-bold">{timeLeft === 0 ? 'Süreniz doldu' : 'Cevaplarınız kaydedildi'}</h1>
            <p role="status">{isSubmitting ? 'Sonuç gönderiliyor…' : 'Sonuç gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin.'}</p>
            <button disabled={isSubmitting} onClick={() => void handleSubmit()} className="rounded-xl bg-indigo-600 px-5 py-3 text-white disabled:opacity-50">Tekrar gönder</button>
        </main>;
    }

    if (!isStarted) {
        return (
            <div className="min-h-[100svh] bg-slate-50 flex items-center justify-center p-4">
                <motion.form
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!isStarting) handleStart();
                    }}
                    className="w-full max-w-md bg-white rounded-3xl p-10 shadow-2xl border border-slate-100 text-center space-y-8"
                >
                    <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-indigo-200">
                        <User className="w-8 h-8 text-white" aria-hidden="true" />
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-2xl font-black text-slate-800 tracking-tight">
                            {act.title}
                        </h1>
                        <p className="text-slate-500 text-sm font-medium">
                            {student ? 'Test sonucunuz aşağıdaki adla kaydedilecek.' : 'Başlamadan önce lütfen adınızı girin'}
                        </p>
                    </div>
                    <div className="space-y-4">
                        <div className="space-y-2 text-left">
                            <label htmlFor="student-name" className="sr-only">
                                Adınız Soyadınız
                            </label>
                            <input
                                id="student-name"
                                value={student?.studentName || name}
                                readOnly={Boolean(student)}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    if (nameError) setNameError('');
                                }}
                                placeholder="Adınız Soyadınız"
                                autoComplete="name"
                                aria-invalid={!!nameError}
                                aria-describedby={nameError ? 'student-name-error' : undefined}
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 text-center text-lg font-bold text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all placeholder:text-slate-300"
                            />
                            {nameError && (
                                <p
                                    id="student-name-error"
                                    role="alert"
                                    className="text-center text-sm font-medium text-red-500"
                                >
                                    {nameError}
                                </p>
                            )}
                        </div>
                        <button
                            type="submit"
                            disabled={isStarting}
                            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-indigo-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                            {isStarting ? 'Başlatılıyor…' : 'Teste Başla'}
                        </button>
                    </div>
                </motion.form>
            </div>
        );
    }

    return (
        <div
            className="app-safe-screen fixed inset-0 bg-[#0f172a] z-[3000] flex flex-col h-[100dvh] overflow-hidden"
            onPointerDown={(e) =>
 e.stopPropagation()}
        >
            {assignmentId && !act.is_test && <div className="relative z-40 flex items-center justify-between gap-3 bg-white p-3 text-slate-800"><a href="/?view=ogrenci" className="text-sm font-bold text-indigo-600">Çalışmalarıma dön</a><button disabled={isSubmitting} onClick={() => void handleSubmit()} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{isSubmitting ? 'Kaydediliyor…' : 'Çalışmamı tamamladım'}</button></div>}
            <header
                className="h-16 px-4 sm:px-6 border-b border-white/5 flex justify-between items-center bg-slate-900 z-[6000] shrink-0 gap-2"
                onPointerDown={(e) => e.stopPropagation()}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 bg-indigo-500/10 text-indigo-400 rounded-lg flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span className="font-bold text-slate-200 truncate">
                        {name || act.title}
                    </span>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {act.has_timer && timeLeft !== null && (
                        <div
                            aria-live="polite"
                            className={cn(
                                'font-black tabular-nums px-3 sm:px-4 py-2 rounded-xl flex items-center gap-2',
                                timeLeft < 60
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-white/5 text-slate-300'
                            )}
                        >
                            <Clock className="w-4 h-4" aria-hidden="true" />
                            {Math.floor(timeLeft / 60)}:
                            {String(timeLeft % 60).padStart(2, '0')}
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsDrawingMode(!isDrawingMode)}
                        aria-pressed={isDrawingMode}
                        className={cn(
                            'flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all',
                            isDrawingMode
                                ? 'bg-indigo-600 text-white shadow-lg'
                                : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        )}
                    >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                        <span className="hidden sm:inline">
                            {isDrawingMode ? 'Çizimi Kapat' : 'Kalem Modu'}
                        </span>
                    </button>
                    <FullscreenToggle variant="dark" />

                    {act.is_test && (
                        <button
                            type="button"
                            onClick={() => void handleSubmit()}
                            disabled={isSubmitting}
                            className="px-4 sm:px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-indigo-700 transition-colors"
                        >
                            {isSubmitting ? 'Kaydediliyor…' : 'Bitir'}
                        </button>
                    )}
                </div>
            </header>

            <div className="flex-1 min-h-0 relative">
                <AnimatePresence>
                    {isDrawingMode && (
                        <FloatingDrawingToolbar
                            onInsertElement={(src,w,h) => canvasRef.current?.insertImage(src,w,h)}
                            onCommand={handleToolbarCommand}
                            config={drawConfig}
                            setConfig={setDrawConfig}
                            showWhiteboard={showWhiteboard}
                            setShowWhiteboard={setShowWhiteboard}
                            canUndo={drawHistory.canUndo}
                            canRedo={drawHistory.canRedo}
                            onSelectTool={(toolId) => {
                                if (toolId === 'compass') setShowCompass(true);
                                else if (toolId === 'numberLine' || toolId === 'number_line') setShowNumberLine(true);
                                else if (toolId === 'calculator') setShowCalculator(true);
                                else if (toolId === 'periodicTable' || toolId === 'periodic_table') setShowPeriodicTable(true);
                                else if (toolId === 'geogebra' || toolId === 'tool_geogebra') setShowGeogebra(true);
                                else if (toolId === 'simpleMachines' || toolId === 'simple_machines' || toolId === 'tool_simple_machines') setShowSimpleMachines(true);
                                else if (toolId === 'dnaGenetics' || toolId === 'dna_genetics' || toolId === 'tool_dna_genetics') setShowDnaGenetics(true);
                                else if (toolId === 'moleculeBuilder' || toolId === 'molecule_builder' || toolId === 'tool_molecule_builder') setShowMoleculeBuilder(true);
                                else if (toolId === 'linearGraph' || toolId === 'linear_graph' || toolId === 'tool_linear_graph') setShowLinearGraph(true);
                                else if (toolId === 'mathFormula' || toolId === 'math_formula' || toolId === 'tool_math_formula') setShowMathFormula(true);
                            }}
                        />
                    )}
                </AnimatePresence>
            <main className="h-full relative bg-white overflow-y-auto overflow-x-hidden custom-scroll">
                <div
                    style={{
                        position: 'relative',
                        width: '100%',
                        minHeight: isRawHtml ? '100%' : iframeHeight,
                        height: isRawHtml ? '100%' : iframeHeight,
                    }}
                >
                    {isLoadingContent ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 gap-3">
                            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">İçerik yükleniyor...</p>
                        </div>
                    ) : (
                        <iframe
                            key={act.id}
                            ref={iframeRef}
                            srcDoc={formattedHtml}
                            title={act.title}
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads allow-pointer-lock"
                            className={cn(
                                'w-full h-full border-0',
                                isDrawingMode && drawConfig.tool !== 'pan'
                                    ? 'pointer-events-none'
                                    : 'pointer-events-auto'
                            )}
                            scrolling="auto"
                        />
                    )}
                    <DrawingCanvas
                        onConfigChange={patch => setDrawConfig(prev => ({...prev, ...patch}))}
                        ref={canvasRef}
                        config={drawConfig}
                        enabled={isDrawingMode}
                        whiteboardMode={showWhiteboard}
                        onHistoryChange={(canUndo, canRedo) =>
                            setDrawHistory({ canUndo, canRedo })
                        }
                    />
                </div>


                {showCompass && (
                    <CompassTool
                        onClose={() => setShowCompass(false)}
                        onDrawCircle={(cx, cy, r) => {
                            toast.success(`Yarıçapı ${r}px olan çember çizildi.`);
                        }}
                    />
                )}
                {showNumberLine && <NumberLineTool onClose={() => setShowNumberLine(false)} />}
                {showCalculator && <MiniCalculatorTool onClose={() => setShowCalculator(false)} />}
                {showPeriodicTable && <PeriodicTableTool onClose={() => setShowPeriodicTable(false)} />}
                {showGeogebra && (
                    <GeoGebraStudioTool
                        onClose={() => setShowGeogebra(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('GeoGebra çizimi sayfaya eklendi.');
                        }}
                    />
                )}
                {showSimpleMachines && (
                    <SimpleMachinesTool
                        onClose={() => setShowSimpleMachines(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('Basit makineler düzeneği sayfaya eklendi.');
                        }}
                    />
                )}
                {showDnaGenetics && (
                    <DnaGeneticsTool
                        onClose={() => setShowDnaGenetics(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('DNA / Çaprazlama tablosu sayfaya eklendi.');
                        }}
                    />
                )}
                {showMoleculeBuilder && (
                    <MoleculeBuilderTool
                        onClose={() => setShowMoleculeBuilder(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('Molekül modeli sayfaya eklendi.');
                        }}
                    />
                )}
                {showLinearGraph && (
                    <LinearGraphTool
                        onClose={() => setShowLinearGraph(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('Doğrusal denklem grafiği sayfaya eklendi.');
                        }}
                    />
                )}
                {showMathFormula && (
                    <MathFormulaTool
                        onClose={() => setShowMathFormula(false)}
                        onInsertImage={(dataUrl, w, h) => {
                            canvasRef.current?.insertImage(dataUrl, w, h);
                            toast.success('Matematik formülü sayfaya eklendi.');
                        }}
                    />
                )}
            </main>
            </div>
        </div>
    );
}
