import { useRef, useEffect, useState } from 'react';

// Lightweight canvas signature pad with per-stroke Undo / Redo.
// Calls onChange with a PNG data URL whenever the signature changes, and with
// '' when the pad becomes empty (Clear, or undoing every stroke).
//
// Each stroke is stored as an array of points (CSS pixels). `history` holds the
// strokes currently on the pad; `redoHistory` holds strokes removed by Undo.

const UndoIcon = () => (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
);

const RedoIcon = () => (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m15 14 5-5-5-5" />
        <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </svg>
);

const SignaturePad = ({ onChange }) => {
    const canvasRef = useRef(null);
    const drawing = useRef(false);
    const currentStroke = useRef([]);
    const [history, setHistory] = useState([]);
    const [redoHistory, setRedoHistory] = useState([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ratio = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * ratio;
        canvas.height = rect.height * ratio;
        const ctx = canvas.getContext('2d');
        ctx.scale(ratio, ratio);
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#111827';
    }, []);

    const getCtx = () => canvasRef.current.getContext('2d');

    const drawStroke = (ctx, points) => {
        if (points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
    };

    // Clear the canvas, redraw the given strokes, and report the new value.
    const redraw = (strokes) => {
        const canvas = canvasRef.current;
        const ctx = getCtx();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        strokes.forEach((points) => drawStroke(ctx, points));
        if (onChange) onChange(strokes.length ? canvas.toDataURL('image/png') : '');
    };

    const getPos = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const point = e.touches ? e.touches[0] : e;
        return { x: point.clientX - rect.left, y: point.clientY - rect.top };
    };

    const start = (e) => {
        e.preventDefault();
        drawing.current = true;
        currentStroke.current = [getPos(e)];
    };

    const move = (e) => {
        if (!drawing.current) return;
        e.preventDefault();
        const ctx = getCtx();
        const points = currentStroke.current;
        const prev = points[points.length - 1];
        const p = getPos(e);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        points.push(p);
    };

    const end = () => {
        if (!drawing.current) return;
        drawing.current = false;
        const stroke = currentStroke.current;
        currentStroke.current = [];
        if (stroke.length < 2) return; // a tap with no movement draws nothing
        setHistory((prev) => [...prev, stroke]);
        setRedoHistory([]);
        if (onChange) onChange(canvasRef.current.toDataURL('image/png'));
    };

    const undo = () => {
        if (history.length === 0) return;
        const remaining = history.slice(0, -1);
        setRedoHistory((prev) => [...prev, history[history.length - 1]]);
        setHistory(remaining);
        redraw(remaining);
    };

    const redo = () => {
        if (redoHistory.length === 0) return;
        const restored = [...history, redoHistory[redoHistory.length - 1]];
        setRedoHistory((prev) => prev.slice(0, -1));
        setHistory(restored);
        redraw(restored);
    };

    const clear = () => {
        setHistory([]);
        setRedoHistory([]);
        redraw([]);
    };

    const canUndo = history.length > 0;
    const canRedo = redoHistory.length > 0;
    const actionBtn =
        'inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

    return (
        <div>
            <canvas
                ref={canvasRef}
                className="w-full h-40 border-2 border-dashed border-gray-300 rounded-md bg-white cursor-crosshair touch-none"
                onMouseDown={start}
                onMouseMove={move}
                onMouseUp={end}
                onMouseLeave={end}
                onTouchStart={start}
                onTouchMove={move}
                onTouchEnd={end}
            />
            <div className="flex flex-wrap justify-between items-center gap-2 mt-1">
                <span className="text-xs text-gray-400">
                    Sign above using your mouse or finger. Use Undo / Redo to correct mistakes.
                </span>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={undo}
                        disabled={!canUndo}
                        title="Undo last stroke"
                        className={`${actionBtn} text-gray-700 border-gray-300 bg-white hover:bg-gray-50`}
                    >
                        <UndoIcon /> Undo
                    </button>
                    <button
                        type="button"
                        onClick={redo}
                        disabled={!canRedo}
                        title="Redo stroke"
                        className={`${actionBtn} text-gray-700 border-gray-300 bg-white hover:bg-gray-50`}
                    >
                        <RedoIcon /> Redo
                    </button>
                    <button
                        type="button"
                        onClick={clear}
                        disabled={!canUndo && !canRedo}
                        title="Clear signature"
                        className={`${actionBtn} text-red-600 border-red-300 bg-white hover:bg-red-50`}
                    >
                        Clear
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SignaturePad;
