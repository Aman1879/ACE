import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Maximize2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

const VIEW_SIZE = 260;

const PHOTO_FILTERS = [
  { id: 'normal', label: 'Original', css: '' },
  { id: 'warm', label: 'Warm Studio', css: 'sepia(0.14) saturate(1.12) contrast(1.04)' },
  { id: 'crisp', label: 'Crisp Pro', css: 'contrast(1.14) saturate(1.06)' },
  { id: 'bw', label: 'Classic B&W', css: 'grayscale(1) contrast(1.12)' },
];

export default function AvatarCropModal({ file, onCancel, onConfirm, uploading = false }) {
  const previewCanvasRef = useRef(null);
  const imgRef = useRef(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [filterId, setFilterId] = useState('normal');
  const [maskShape, setMaskShape] = useState('square'); // 'square' | 'circle'
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
      setZoom(1);
      setRotation(0);
      setBrightness(100);
      setFilterId('normal');
      setOffset({ x: 0, y: 0 });
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
      setImgLoaded(false);
    };
  }, [file]);

  const getFilterString = useCallback(() => {
    const preset = PHOTO_FILTERS.find((f) => f.id === filterId)?.css || '';
    const bright = `brightness(${brightness}%)`;
    return `${bright} ${preset}`.trim();
  }, [brightness, filterId]);

  const drawToCanvas = useCallback(
    (canvas, size) => {
      const img = imgRef.current;
      if (!canvas || !img) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = size;
      canvas.height = size;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#171310';
      ctx.fillRect(0, 0, size, size);

      const natW = img.naturalWidth || 1;
      const natH = img.naturalHeight || 1;
      const normRot = ((rotation % 360) + 360) % 360;
      const isSideways = normRot === 90 || normRot === 270;
      const effW = isSideways ? natH : natW;
      const effH = isSideways ? natW : natH;

      const baseScale = Math.max(VIEW_SIZE / effW, VIEW_SIZE / effH);
      const ratio = size / VIEW_SIZE;
      const drawScale = baseScale * zoom * ratio;

      ctx.save();
      ctx.filter = getFilterString();
      ctx.translate(size / 2 + offset.x * ratio, size / 2 + offset.y * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(
        img,
        (-natW * drawScale) / 2,
        (-natH * drawScale) / 2,
        natW * drawScale,
        natH * drawScale
      );
      ctx.restore();
    },
    [zoom, rotation, offset, getFilterString]
  );

  useEffect(() => {
    if (imgLoaded && previewCanvasRef.current) {
      drawToCanvas(previewCanvasRef.current, VIEW_SIZE);
    }
  }, [imgLoaded, drawToCanvas]);

  const startDrag = (clientX, clientY) => {
    setDragging(true);
    dragStartRef.current = { x: clientX, y: clientY, ox: offset.x, oy: offset.y };
  };

  const moveDrag = (clientX, clientY) => {
    if (!dragging) return;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setOffset({
      x: Math.max(-220, Math.min(220, dragStartRef.current.ox + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.oy + dy)),
    });
  };

  const endDrag = () => setDragging(false);

  const handleConfirmCrop = () => {
    if (!imgRef.current || uploading) return;
    const exportCanvas = document.createElement('canvas');
    drawToCanvas(exportCanvas, 512);
    exportCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        const croppedFile = new File([blob], 'avatar-cropped.png', { type: 'image/png' });
        onConfirm(croppedFile);
      },
      'image/png',
      0.94
    );
  };

  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#120E0B]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !uploading && onCancel()}
    >
      <div
        className="bg-white w-full max-w-lg rounded-3xl border border-[#E6DFD3] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#171310] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#FF6B00]" />
            <div>
              <h3 className="font-serif text-base font-bold leading-none">
                Crop &amp; Edit Profile Photo
              </h3>
              <p className="text-[11px] text-[#C4BCB2] mt-1">
                Drag photo to position · Zoom, rotate or filter before saving
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="p-1.5 rounded-lg text-[#A89E92] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Interactive Crop Canvas Viewport */}
          <div className="flex flex-col items-center gap-3">
            <div
              className="relative overflow-hidden border-2 border-[#D8B692] shadow-lg select-none touch-none"
              style={{
                width: VIEW_SIZE,
                height: VIEW_SIZE,
                borderRadius: maskShape === 'circle' ? '9999px' : '1.25rem',
                cursor: dragging ? 'grabbing' : 'grab',
              }}
              onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
              onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
              onMouseUp={endDrag}
              onMouseLeave={endDrag}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) startDrag(t.clientX, t.clientY);
              }}
              onTouchMove={(e) => {
                const t = e.touches[0];
                if (t) moveDrag(t.clientX, t.clientY);
              }}
              onTouchEnd={endDrag}
              onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.8, Math.min(3, Number((z - e.deltaY * 0.001).toFixed(2)))));
              }}
            >
              <canvas ref={previewCanvasRef} className="block w-full h-full" />

              {/* Subtle rule-of-thirds crop guide */}
              <div className="pointer-events-none absolute inset-0 border border-white/25">
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/20" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/20" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
              </div>
            </div>

            {/* Quick Shape & Rotate Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setRotation((r) => r - 90)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#E6DFD3] font-bold text-[#171310] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rotate -90°</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => r + 90)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#E6DFD3] font-bold text-[#171310] cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Rotate +90°</span>
              </button>
              <button
                type="button"
                onClick={() => setMaskShape((m) => (m === 'square' ? 'circle' : 'square'))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#E6DFD3] font-bold text-[#8A6E4E] cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{maskShape === 'square' ? 'Circle Preview' : 'Square Preview'}</span>
              </button>
            </div>
          </div>

          {/* Sliders: Zoom & Brightness */}
          <div className="space-y-3 bg-[#FAF7F2] p-4 rounded-2xl border border-[#E6DFD3]">
            <div className="flex items-center gap-3">
              <ZoomOut className="w-4 h-4 text-[#8A6E4E] shrink-0" />
              <span className="text-[11px] font-bold text-[#5C544B] w-14">Zoom</span>
              <input
                type="range"
                min="0.8"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 accent-[#FF6B00] cursor-pointer"
              />
              <ZoomIn className="w-4 h-4 text-[#8A6E4E] shrink-0" />
              <span className="font-mono text-[11px] font-bold w-10 text-right">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Sun className="w-4 h-4 text-[#8A6E4E] shrink-0" />
              <span className="text-[11px] font-bold text-[#5C544B] w-14">Light</span>
              <input
                type="range"
                min="75"
                max="135"
                step="1"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="flex-1 accent-[#FF6B00] cursor-pointer"
              />
              <SlidersHorizontal className="w-4 h-4 text-[#8A6E4E] shrink-0" />
              <span className="font-mono text-[11px] font-bold w-10 text-right">
                {brightness}%
              </span>
            </div>

            {/* Studio Filter Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {PHOTO_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterId(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    filterId === f.id
                      ? 'bg-[#171310] text-white'
                      : 'bg-white border border-[#E6DFD3] text-[#5C544B] hover:border-[#9F8566]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setRotation(0);
                setBrightness(100);
                setFilterId('normal');
                setOffset({ x: 0, y: 0 });
              }}
              className="text-xs font-bold text-[#8A6E4E] hover:text-[#171310] cursor-pointer"
            >
              Reset Adjustments
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={onCancel}
                className="px-4 py-2.5 rounded-xl border border-[#E6DFD3] text-xs font-bold text-[#5C544B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading || !imgLoaded}
                onClick={handleConfirmCrop}
                className="btn-primary !py-2.5 !px-5 !text-xs inline-flex items-center gap-1.5 shadow-orange"
              >
                <Check className="w-4 h-4" />
                <span>{uploading ? 'Uploading...' : 'Crop & Set Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
