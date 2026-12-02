import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import QRCode from 'qrcode';
import {
  ShieldCheck,
  Copy,
  Check,
  Download,
  QrCode,
  ExternalLink,
  RotateCw,
  Sparkles,
  Globe,
  Maximize2,
  Hand,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../common/BrandLogo';
import Avatar from '../common/Avatar';
import Modal from '../common/Modal';

export default function VirtualIdCard({ user, profile }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [isShaking, setIsShaking] = useState(false);

  const swingControls = useAnimationControls();
  const cardStageRef = useRef(null);

  const isSchoolStudent = String(profile?.studentType || user?.studentType || '')
    .toLowerCase()
    .includes('school');

  const aceId = user?.aceId || 'Pending';
  const username = user?.username || aceId || 'student';
  const publicUrl = `${window.location.origin}/u/${username}`;

  const displayName = user?.name || 'ACE Student';
  const displayProfileType = isSchoolStudent ? 'School Student' : 'College Student';
  const displayInstitution = profile?.college || user?.college || 'ACE Member Institution';
  const formattedGrade = profile?.grade
    ? String(profile.grade).toLowerCase().includes('class')
      ? profile.grade
      : `Class ${profile.grade}`
    : 'Class 6-10';
  const displayCourse = isSchoolStudent
    ? `${formattedGrade} · ${profile?.board || 'CBSE'}`
    : `${profile?.degree || 'B.Tech'}${profile?.branch ? ` · ${profile.branch}` : ''}`;

  const currentYear = new Date().getFullYear();
  const displayBatch = isSchoolStudent
    ? `Batch ${currentYear}–${String(currentYear + 1).slice(-2)}`
    : profile?.graduationYear
    ? `Batch ${profile.graduationYear}`
    : `Batch ${currentYear + 1}`;

  const joinDateFormatted = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      })
    : new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      });

  const avatarSrc = profile?.avatar || user?.avatar || '';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(publicUrl, {
      width: 380,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#171310',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore transient QR errors
      });
    return () => {
      active = false;
    };
  }, [publicUrl]);

  // Realistic hanging pendulum swing animation when touched, clicked, or hovered
  const triggerPendulumShake = useCallback(
    async (intensity = 1) => {
      setIsShaking(true);
      await swingControls.stop();
      await swingControls.start({
        rotate: [
          0,
          -8.2 * intensity,
          7.0 * intensity,
          -4.8 * intensity,
          3.2 * intensity,
          -1.8 * intensity,
          0.8 * intensity,
          0,
        ],
        x: [
          0,
          -6 * intensity,
          5 * intensity,
          -3.5 * intensity,
          2.2 * intensity,
          -1.2 * intensity,
          0.5 * intensity,
          0,
        ],
        transition: {
          duration: 1.05,
          ease: [0.22, 1, 0.36, 1],
        },
      });
      setIsShaking(false);
    },
    [swingControls]
  );

  const handleCardPointerMove = (e) => {
    if (!cardStageRef.current) return;
    const rect = cardStageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-7, Math.min(7, -py * 12)),
      ry: Math.max(-9, Math.min(9, px * 15)),
    });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleCopyAceId = (e) => {
    e?.stopPropagation?.();
    if (!aceId) return;
    navigator.clipboard.writeText(aceId);
    setCopiedId(true);
    toast.success(`ACE ID ${aceId} copied!`);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleCopyProfileLink = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success('Scannable profile link copied!');
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `ACE-QR-${aceId || username}.png`;
    link.click();
    toast.success('Profile QR Code downloaded!');
  };

  const loadImageSafe = (src) =>
    new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  // Exports high-resolution PNG matching the hanging portrait brown & white ID Card
  const handleDownloadIdCard = async () => {
    try {
      setDownloadingCard(true);
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 1220;
      const ctx = canvas.getContext('2d');

      // Studio Background
      ctx.fillStyle = '#EAE4DC';
      ctx.fillRect(0, 0, 760, 1220);

      // Lanyard Strap at top center
      const strapGrad = ctx.createLinearGradient(320, 0, 440, 0);
      strapGrad.addColorStop(0, '#1D1510');
      strapGrad.addColorStop(0.5, '#3B2A1D');
      strapGrad.addColorStop(1, '#1D1510');
      ctx.fillStyle = strapGrad;
      ctx.fillRect(344, 0, 72, 165);

      ctx.save();
      ctx.translate(380, 78);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#D8B692';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ACE ACADEMIC & CAREER', 0, 4);
      ctx.restore();

      // Metal Ring & Clasp
      ctx.strokeStyle = '#9F8566';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(380, 174, 20, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#231B15';
      ctx.beginPath();
      ctx.roundRect(348, 176, 64, 52, 10);
      ctx.fill();

      ctx.fillStyle = '#D8B692';
      ctx.beginPath();
      ctx.arc(380, 194, 6, 0, Math.PI * 2);
      ctx.fill();

      // Card Outer Frame (#EAE4DC beveled plastic card)
      const cx = 80;
      const cy = 205;
      const cw = 600;
      const ch = 950;

      ctx.shadowColor = 'rgba(23, 19, 16, 0.25)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#F5F0E8';
      ctx.beginPath();
      ctx.roundRect(cx - 14, cy - 14, cw + 28, ch + 28, 34);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // White inner card
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 24);
      ctx.clip();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx, cy, cw, ch);

      // Diagonal Warm Espresso Brown Top Wave
      const brownGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + 380);
      brownGrad.addColorStop(0, '#171310');
      brownGrad.addColorStop(0.55, '#3E2A1C');
      brownGrad.addColorStop(1, '#8C6C4C');
      ctx.fillStyle = brownGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cw, cy);
      ctx.lineTo(cx + cw, cy + 365);
      ctx.lineTo(cx, cy + 215);
      ctx.closePath();
      ctx.fill();

      // Secondary translucent wave ribbon
      ctx.fillStyle = 'rgba(216, 182, 146, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 120);
      ctx.lineTo(cx + cw, cy + 310);
      ctx.lineTo(cx + cw, cy + 365);
      ctx.lineTo(cx, cy + 215);
      ctx.closePath();
      ctx.fill();

      // Top Brand Header inside Brown Wave
      ctx.fillStyle = '#F7F4EE';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('ACE', cx + cw - 42, cy + 88);

      ctx.fillStyle = '#D8B692';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('ACADEMIC & CAREER ENGINE', cx + cw - 42, cy + 114);
      ctx.textAlign = 'left';

      // Slot punch dots
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.roundRect(350, cy + 14, 60, 10, 5);
      ctx.fill();

      // Centered Circular Photo
      const avR = 96;
      const avX = 380;
      const avY = cy + 280;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(avX, avY, avR + 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(avX, avY, avR, 0, Math.PI * 2);
      ctx.clip();

      const avatarImg = await loadImageSafe(avatarSrc);
      if (avatarImg) {
        ctx.drawImage(avatarImg, avX - avR, avY - avR, avR * 2, avR * 2);
      } else {
        const avBg = ctx.createLinearGradient(avX - avR, avY - avR, avX + avR, avY + avR);
        avBg.addColorStop(0, '#3E2A1C');
        avBg.addColorStop(1, '#9F8566');
        ctx.fillStyle = avBg;
        ctx.fillRect(avX - avR, avY - avR, avR * 2, avR * 2);

        const initials = displayName
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 68px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials, avX, avY);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
      ctx.restore();

      ctx.strokeStyle = '#9F8566';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(avX, avY, avR + 2, 0, Math.PI * 2);
      ctx.stroke();

      // Student Name & Profile Subtitle
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1C1814';
      ctx.font = 'bold 36px Georgia, serif';
      ctx.fillText(displayName.slice(0, 26), 380, avY + 150);

      ctx.fillStyle = '#8C6C4C';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(displayProfileType.toUpperCase(), 380, avY + 182);

      // Aligned Fields (ACE ID, COURSE, BATCH, INSTITUTION)
      ctx.textAlign = 'left';
      const rows = [
        ['ACE ID', String(aceId)],
        [isSchoolStudent ? 'CLASS' : 'COURSE', displayCourse],
        ['BATCH', displayBatch],
        [isSchoolStudent ? 'SCHOOL' : 'COLLEGE', displayInstitution],
      ];

      rows.forEach(([label, val], idx) => {
        const ry = avY + 238 + idx * 46;
        ctx.fillStyle = '#645D54';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(label, cx + 64, ry);
        ctx.fillText('—', cx + 178, ry);
        ctx.fillStyle = idx === 0 ? '#FF6B00' : '#1C1814';
        ctx.font = idx === 0 ? 'bold 20px monospace' : '600 18px sans-serif';
        ctx.fillText(String(val).slice(0, 28), cx + 210, ry);
      });

      // Bottom Framed Barcode + Scannable QR Strip
      const boxY = cy + ch - 196;
      ctx.strokeStyle = '#9F8566';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx + 54, boxY, cw - 108, 140);

      // Barcode lines on left inside box
      const barsStartX = cx + 82;
      for (let i = 0; i < 36; i++) {
        const w = (i * 7 + aceId.charCodeAt(i % aceId.length)) % 3 === 0 ? 5 : 2.5;
        ctx.fillStyle = '#171310';
        ctx.fillRect(barsStartX + i * 7.5, boxY + 28, w, 72);
      }
      ctx.fillStyle = '#645D54';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`ACE-${aceId}`, barsStartX, boxY + 122);

      // Mini Scannable QR on right inside box
      if (qrDataUrl) {
        const qrImg = await loadImageSafe(qrDataUrl);
        if (qrImg) {
          ctx.drawImage(qrImg, cx + cw - 186, boxY + 12, 114, 114);
        }
      }

      ctx.restore();

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `ACE-Lanyard-ID-${aceId || username}.png`;
      a.click();
      toast.success('Hanging Virtual ID Card downloaded!');
    } catch {
      toast.error('Could not generate downloadable ID card.');
    } finally {
      setDownloadingCard(false);
    }
  };

  return (
    <>
      <div className="rounded-3xl bg-gradient-to-br from-[#171310] via-[#211A14] to-[#130F0C] border border-[#3B2F25] text-[#F7F4EE] shadow-studio relative overflow-hidden p-5 sm:p-8">
        {/* Warm Ambient Backlight */}
        <div
          className="absolute -top-24 left-1/4 w-96 h-96 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(216,182,146,0.16) 0%, rgba(255,107,0,0.05) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* LEFT: Hanging Lanyard Physical Virtual ID Card Stage (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              ref={cardStageRef}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              onClick={() => triggerPendulumShake(1)}
              onTouchStart={() => triggerPendulumShake(1.1)}
              className="relative flex flex-col items-center select-none cursor-pointer group pt-0 pb-6"
              title="Tap or hover card to swing it"
            >
              {/* Fixed Lanyard Anchor & Strap Descending from Top */}
              <div className="relative z-20 flex flex-col items-center pointer-events-none">
                {/* Ceiling / Anchor Hook Bar */}
                <div className="w-24 h-1.5 rounded-full bg-gradient-to-r from-transparent via-[#D8B692]/60 to-transparent mb-0.5" />

                {/* Woven Lanyard Strip with Vertical Text */}
                <div className="relative w-12 h-24 sm:h-28 bg-gradient-to-r from-[#1A130E] via-[#3A281A] to-[#1A130E] border-x border-[#9F8566]/55 shadow-lg flex items-center justify-center overflow-hidden">
                  {/* Subtle stitched side trim */}
                  <div className="absolute inset-y-0 left-1 border-l border-dashed border-[#D8B692]/30" />
                  <div className="absolute inset-y-0 right-1 border-r border-dashed border-[#D8B692]/30" />
                  <span
                    className="text-[7px] font-mono font-bold tracking-[0.14em] text-[#D8B692] whitespace-nowrap uppercase"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    ACE · CAREER &amp; ACADEMIC ENGINE
                  </span>
                </div>
              </div>

              {/* Pivoting Ring + Clasp + Hanging ID Card Body */}
              <motion.div
                animate={swingControls}
                style={{
                  transformOrigin: 'top center',
                  perspective: 1200,
                }}
                whileHover={{ scale: 1.015 }}
                onHoverStart={() => triggerPendulumShake(0.65)}
                className="relative z-10 flex flex-col items-center -mt-1.5"
              >
                {/* Metal Jump-Ring */}
                <div className="w-6 h-6 rounded-full border-[3.5px] border-[#D8B692] shadow-md bg-transparent -mb-2 z-20" />

                {/* Espresso Brass Lanyard Clip */}
                <div className="w-11 h-9 rounded-lg bg-gradient-to-b from-[#2E241C] to-[#14100C] border border-[#9F8566]/70 shadow-lg flex flex-col items-center justify-center z-20 -mb-4 relative">
                  <span className="w-2 h-2 rounded-full bg-[#FF6B00] ring-2 ring-[#D8B692]/70" />
                  <span className="w-5 h-0.5 bg-[#D8B692]/50 rounded-full mt-1.5" />
                </div>

                {/* 3D Flip Container */}
                <motion.div
                  animate={{
                    rotateY: isFlipped ? 180 : tilt.ry,
                    rotateX: isFlipped ? 0 : tilt.rx,
                  }}
                  transition={{ type: 'spring', stiffness: 170, damping: 18 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-[300px] sm:w-[328px]"
                >
                  {/* ─── FRONT SIDE OF ID CARD (White & Homepage Brown Diagonal Design) ─── */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className="rounded-[24px] p-2 bg-[#E8E0D5] shadow-[0_24px_55px_-12px_rgba(0,0,0,0.75)] border border-white/60"
                  >
                    <div className="rounded-[18px] bg-white text-[#1C1814] overflow-hidden relative shadow-inner">
                      {/* Card Top Punch Slot & Alignment Dots (Matching Reference) */}
                      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 pointer-events-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-white/50" />
                        <span className="w-11 h-2 rounded-full bg-[#1C1814]/40 border border-white/30" />
                        <span className="w-1.5 h-1.5 rounded-full bg-white/50" />
                      </div>

                      {/* Diagonal Warm Espresso Brown Top Wave */}
                      <div className="relative h-44 sm:h-48 overflow-hidden">
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(135deg, #171310 0%, #3E2A1C 58%, #9F8566 100%)',
                            clipPath: 'polygon(0 0, 100% 0, 100% 94%, 0 58%)',
                          }}
                        />
                        {/* Diagonal translucent gold ribbon wave */}
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(135deg, rgba(216,182,146,0.22) 0%, rgba(255,107,0,0.12) 100%)',
                            clipPath: 'polygon(0 38%, 100% 78%, 100% 94%, 0 58%)',
                          }}
                        />

                        {/* Brand Logo & Tagline at Top Right (Matching Reference Logo Position) */}
                        <div className="relative z-20 flex items-start justify-between px-5 pt-7">
                          <span className="px-2 py-0.5 rounded-full bg-[#57C76F]/20 border border-[#57C76F]/45 text-[#7AE58F] text-[9px] font-mono font-bold uppercase">
                            Verified
                          </span>

                          <BrandLogo variant="horizontal" theme="dark" size="sm" />
                        </div>
                      </div>

                      {/* Centered Circular Student Photo Medallion Overlapping Diagonal */}
                      <div className="relative z-20 -mt-20 flex justify-center">
                        <div className="p-1.5 rounded-full bg-white shadow-lg ring-2 ring-[#9F8566]/60">
                          {avatarSrc ? (
                            <img
                              src={avatarSrc}
                              alt={displayName}
                              className="w-24 h-24 rounded-full object-cover border-2 border-[#FAF7F2]"
                            />
                          ) : (
                            <Avatar
                              name={displayName}
                              size="xl"
                              className="!w-24 !h-24 !text-2xl !border-0"
                            />
                          )}
                        </div>
                      </div>

                      {/* Clean White Card Body */}
                      <div className="px-5 pt-3 pb-5 text-center space-y-3.5">
                        <div>
                          <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#1C1814] tracking-tight leading-tight">
                            {displayName}
                          </h3>
                          <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#8C6C4C] mt-0.5">
                            {displayProfileType}
                          </p>
                        </div>

                        {/* Aligned Label — Value Rows (Exact Reference Rhythm) */}
                        <div className="text-left text-[11px] space-y-1.5 bg-[#FAF7F2] rounded-xl p-3 border border-[#E6DFD3]">
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-4 font-mono font-bold text-[#645D54] uppercase">
                              ACE ID
                            </span>
                            <span className="col-span-1 text-[#9F8566] font-bold">—</span>
                            <span className="col-span-7 font-mono font-black text-[#FF6B00] tracking-wider flex items-center justify-between">
                              <span>{aceId}</span>
                              <button
                                type="button"
                                onClick={handleCopyAceId}
                                title="Copy ACE ID"
                                className="p-0.5 text-[#8C6C4C] hover:text-[#1C1814]"
                              >
                                {copiedId ? (
                                  <Check className="w-3 h-3 text-[#57C76F]" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </span>
                          </div>

                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-4 font-mono font-bold text-[#645D54] uppercase">
                              {isSchoolStudent ? 'CLASS' : 'COURSE'}
                            </span>
                            <span className="col-span-1 text-[#9F8566] font-bold">—</span>
                            <span className="col-span-7 font-semibold text-[#1C1814] truncate">
                              {displayCourse}
                            </span>
                          </div>

                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-4 font-mono font-bold text-[#645D54] uppercase">
                              BATCH
                            </span>
                            <span className="col-span-1 text-[#9F8566] font-bold">—</span>
                            <span className="col-span-7 font-semibold text-[#1C1814] truncate">
                              {displayBatch}
                            </span>
                          </div>

                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-4 font-mono font-bold text-[#645D54] uppercase">
                              {isSchoolStudent ? 'SCHOOL' : 'COLLEGE'}
                            </span>
                            <span className="col-span-1 text-[#9F8566] font-bold">—</span>
                            <span className="col-span-7 font-semibold text-[#1C1814] truncate">
                              {displayInstitution}
                            </span>
                          </div>
                        </div>

                        {/* Bottom Scannable Barcode & Mini QR Strip */}
                        <div className="p-2 rounded-xl border-2 border-[#9F8566]/70 bg-white flex items-center justify-between gap-2">
                          <div className="flex-1 flex flex-col items-start pl-1 overflow-hidden">
                            {/* Crisp SVG Barcode Aesthetic */}
                            <div className="flex items-end gap-[2px] h-8 w-full overflow-hidden">
                              {Array.from({ length: 28 }).map((_, idx) => {
                                const code = aceId.charCodeAt(idx % aceId.length);
                                const thick = (idx * 3 + code) % 3 === 0;
                                return (
                                  <span
                                    key={idx}
                                    className="bg-[#171310] inline-block h-full"
                                    style={{ width: thick ? '3px' : '1.5px' }}
                                  />
                                );
                              })}
                            </div>
                            <span className="text-[9px] font-mono font-bold text-[#645D54] tracking-widest mt-1">
                              ACE-{aceId}
                            </span>
                          </div>

                          {qrDataUrl && (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowQrModal(true);
                              }}
                              title="Click to enlarge scannable QR"
                              className="p-1 rounded-lg bg-[#FAF7F2] border border-[#E6DFD3] shrink-0 hover:border-[#FF6B00] transition-colors"
                            >
                              <img
                                src={qrDataUrl}
                                alt="Mini Scannable Profile QR"
                                className="w-12 h-12 object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ─── BACK SIDE OF ID CARD (Matching Reference Back Card) ─── */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute inset-0 rounded-[24px] p-2 bg-[#E8E0D5] shadow-[0_24px_55px_-12px_rgba(0,0,0,0.75)] border border-white/60"
                  >
                    <div className="rounded-[18px] bg-white text-[#1C1814] h-full flex flex-col justify-between overflow-hidden relative">
                      <div className="px-6 pt-8 space-y-3.5 text-center">
                        <div>
                          <span className="text-[11px] font-mono font-extrabold tracking-widest uppercase text-[#8C6C4C] block">
                            TERMS &amp; VERIFICATION
                          </span>
                          <div className="w-12 h-0.5 bg-[#D8B692] mx-auto mt-1.5" />
                        </div>

                        <ul className="text-[10px] text-[#5C564F] text-left space-y-1.5 leading-relaxed list-disc pl-4">
                          <li>Official student identity credential verified on ACE Atlas Ledger.</li>
                          <li>Scan the QR pass below to open live verified profile &amp; badges.</li>
                          <li>Valid for academic records, coding milestones &amp; ACE Store perks.</li>
                        </ul>

                        <div className="border-y border-[#E6DFD3] py-2.5 text-[10px] font-mono space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#645D54] font-bold">JOIN DATE</span>
                            <span className="font-bold text-[#1C1814]">{joinDateFormatted}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#645D54] font-bold">ACE ID</span>
                            <span className="font-black text-[#FF6B00]">{aceId}</span>
                          </div>
                        </div>

                        {/* Centered Large Scannable QR on Back */}
                        <div className="flex flex-col items-center pt-1">
                          {qrDataUrl && (
                            <div className="p-2 rounded-2xl border-2 border-[#D8B692] bg-white shadow-sm">
                              <img
                                src={qrDataUrl}
                                alt="Back QR Pass"
                                className="w-28 h-28 object-contain"
                              />
                            </div>
                          )}
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[#645D54] mt-2">
                            <Globe className="w-3 h-3 text-[#8C6C4C]" />
                            /u/{username}
                          </span>
                        </div>
                      </div>

                      {/* Bottom Diagonal Espresso Brown Wave (Matching Reference Back) */}
                      <div className="relative h-24 overflow-hidden mt-2">
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(135deg, #9F8566 0%, #3E2A1C 45%, #171310 100%)',
                            clipPath: 'polygon(0 8%, 100% 55%, 100% 100%, 0 100%)',
                          }}
                        />
                        <div className="relative z-10 h-full flex items-end justify-between px-5 pb-3">
                          <BrandLogo variant="horizontal" theme="dark" size="sm" />
                          <span className="text-[9px] font-mono text-[#57C76F] font-bold">
                            Lvl {user?.level || 1}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              {/* Soft Ground Shadow beneath Hanging Card */}
              <motion.div
                animate={{
                  scaleX: isShaking ? [1, 0.92, 1.05, 0.96, 1] : 1,
                }}
                transition={{ duration: 0.9 }}
                className="w-48 h-3 rounded-full bg-black/50 blur-md mt-3"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => triggerPendulumShake(1.15)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-semibold text-[#E1B683] transition-colors"
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Touch / Shake Card</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-semibold text-[#F7F4EE] transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#57C76F]" />
                <span>{isFlipped ? 'Show Front' : 'Flip Back Side'}</span>
              </button>
            </div>
          </div>

          {/* RIGHT: Scannable QR Pass, Identity Summary & Downloads (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#D8B692]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D8B692]">
                    Scannable QR Profile Pass
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#57C76F]/15 border border-[#57C76F]/30 text-[#57C76F] text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  Live
                </span>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
                <div className="bg-white p-2.5 rounded-2xl shadow-lg border-2 border-[#D8B692]/70 relative shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code for ${displayName}`}
                      className="w-28 h-28 object-contain"
                    />
                  ) : (
                    <div className="w-28 h-28 flex items-center justify-center bg-gray-100 rounded-xl">
                      <QrCode className="w-8 h-8 text-gray-400 animate-pulse" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    title="Enlarge QR Code"
                    className="absolute bottom-1.5 right-1.5 p-1 rounded-lg bg-[#171310]/85 text-white hover:bg-[#FF6B00] transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 text-center sm:text-left lg:text-center xl:text-left">
                  <h4 className="font-serif text-lg font-semibold text-white">
                    Scan to Open Profile
                  </h4>
                  <p className="text-xs text-[#C4BCB2] leading-relaxed">
                    Share or scan this QR code on mobile to instantly view{' '}
                    <strong className="text-white">{displayName}&apos;s</strong> verified dossier.
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyProfileLink}
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#FFA116] hover:underline"
                  >
                    <Copy className="w-3 h-3" />
                    <span>/u/{username}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Credential Highlights */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#9E9488] font-mono">UNIQUE ACE ID</span>
                <span className="font-mono font-black text-[#FFA116]">{aceId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9E9488] font-mono">PROFILE</span>
                <span className="font-semibold text-white">{displayProfileType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9E9488] font-mono">BATCH</span>
                <span className="font-semibold text-[#57C76F]">{displayBatch}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9E9488] font-mono shrink-0">
                  {isSchoolStudent ? 'SCHOOL' : 'COLLEGE'}
                </span>
                <span className="font-semibold text-white truncate">{displayInstitution}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-xs font-bold text-[#F7F4EE] transition-colors"
              >
                <QrCode className="w-4 h-4 text-[#57C76F]" />
                <span>Download QR</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadIdCard}
                disabled={downloadingCard}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D8B692] hover:bg-[#e5c7a7] text-[#14100D] text-xs font-bold shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingCard ? 'Generating...' : 'Download ID Card'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Enlarged Scannable QR Modal */}
      <Modal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        title="Scannable Student Profile QR"
        maxWidth="max-w-sm"
      >
        <div className="text-center space-y-4">
          <div className="inline-block p-4 rounded-3xl bg-[#FAF7F2] border border-[#E6DFD3] shadow-sm">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="Large Student Profile QR"
                className="w-56 h-56 mx-auto rounded-xl"
              />
            )}
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-[#1C1814]">{displayName}</h4>
            <p className="text-xs font-mono font-bold text-[#FF6B00] mt-0.5">
              ACE ID: {aceId}
            </p>
            <p className="text-[11px] text-[#645D54] mt-1 break-all">{publicUrl}</p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyProfileLink}
              className="btn-secondary !py-2 !px-3.5 !text-xs flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Link
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              className="btn-primary !py-2 !px-4 !text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download QR
            </button>
            <a
              href={`/u/${username}`}
              target="_blank"
              rel="noreferrer"
              className="btn-dark !py-2 !px-3.5 !text-xs flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#FFA116]" />
              Open
            </a>
          </div>
        </div>
      </Modal>
    </>
  );
}
