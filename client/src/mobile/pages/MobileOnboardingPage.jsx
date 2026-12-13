import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import {
  BuildFutureVisual,
  ProgressCelebrateVisual,
  SlideOneWatermark,
  StudyResourcesVisual,
} from '../components/OnboardingIllustrations';

export const ONBOARDING_SLIDES = [
  {
    id: 'journey',
    kind: 'editorial',
    line1: 'Empower',
    line2Start: 'Your ',
    highlight: 'Learning',
    line3: 'Journey',
    description: 'Build skills, ace exams, and achieve your goals with ACE.',
  },
  {
    id: 'resources',
    kind: 'orbital',
    line1: 'Smart Study',
    highlight: 'Resources',
    description: 'Access NCERT, PYQs, notes and mind maps – all in one place.',
    Visual: StudyResourcesVisual,
  },
  {
    id: 'progress',
    kind: 'orbital',
    line1: 'Track Your',
    highlight: 'Progress',
    description: 'Set goals, take mock tests, and celebrate your achievements.',
    Visual: ProgressCelebrateVisual,
  },
  {
    id: 'future',
    kind: 'orbital',
    line1: 'Build Your',
    highlight: 'Future',
    description:
      'Build daily streaks, earn ACE Coins, showcase projects and unlock career opportunities.',
    Visual: BuildFutureVisual,
  },
];

export default function MobileOnboardingPage({
  slideIndex = 0,
  onSlideChange,
  onComplete,
}) {
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef(null);

  const safeIdx = Math.max(0, Math.min(slideIndex, ONBOARDING_SLIDES.length - 1));
  const activeSlide = ONBOARDING_SLIDES[safeIdx];
  const isFirstSlide = safeIdx === 0;
  const isLastSlide = safeIdx === ONBOARDING_SLIDES.length - 1;
  const SlideVisual = activeSlide.Visual;

  const goToSlide = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= ONBOARDING_SLIDES.length || nextIdx === safeIdx) return;
    setDirection(nextIdx > safeIdx ? 1 : -1);
    onSlideChange?.(nextIdx);
  };

  const handleNext = () => {
    if (isLastSlide) {
      onComplete?.();
    } else {
      goToSlide(safeIdx + 1);
    }
  };

  const handleBack = () => {
    if (safeIdx > 0) {
      goToSlide(safeIdx - 1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta < -42 && !isLastSlide) {
      goToSlide(safeIdx + 1);
    } else if (delta > 42 && safeIdx > 0) {
      goToSlide(safeIdx - 1);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] bg-[#FFFDF8] text-[#1B1B1B] flex flex-col justify-between overflow-hidden px-6 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+22px)] select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Subtle watermark on Slide 1 */}
      {isFirstSlide && <SlideOneWatermark />}

      {/* Top Bar with Exact Official ACE Logo Lockup */}
      <header className="relative z-10 flex items-center justify-between min-h-[44px]">
        <BrandLogo variant="horizontal" size="md" />
        <span className="text-[11px] font-mono font-bold text-[#9F8566] px-2.5 py-1 rounded-full bg-[#FAF3E8] border border-[#EADBC8]">
          {safeIdx + 1} / {ONBOARDING_SLIDES.length}
        </span>
      </header>

      {/* Main Content Stage */}
      <main className="relative z-10 flex-1 flex flex-col justify-center py-4 min-h-0">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeSlide.id}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -24 : 24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm mx-auto flex flex-col"
          >
            {activeSlide.kind === 'editorial' ? (
              <div className="my-auto py-6 space-y-5">
                <h1 className="font-serif text-[38px] min-[375px]:text-[42px] leading-[1.08] font-bold tracking-tight text-[#1B1B1B]">
                  <span className="block">{activeSlide.line1}</span>
                  <span className="block">
                    {activeSlide.line2Start}
                    <span className="text-[#9F8566]">{activeSlide.highlight}</span>
                  </span>
                  <span className="block">{activeSlide.line3}</span>
                </h1>

                <p className="text-[15px] leading-relaxed text-[#5F584F] max-w-[290px]">
                  {activeSlide.description}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next"
                    className="w-14 h-14 rounded-full bg-[#FF6B00] hover:bg-[#E86100] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(255,107,0,0.34)] active:scale-95 transition-transform"
                  >
                    <ArrowRight className="w-5 h-5 stroke-[2.4]" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-4 my-auto">
                {/* Orbital Card Collage */}
                <div className="w-full flex items-center justify-center py-1">
                  {SlideVisual ? <SlideVisual /> : null}
                </div>

                {/* Editorial Serif Headline + Subtitle */}
                <div className="space-y-2.5 pt-1 text-left">
                  <h1 className="font-serif text-[31px] min-[375px]:text-[34px] leading-[1.1] font-bold tracking-tight text-[#1B1B1B]">
                    <span className="block">{activeSlide.line1}</span>
                    <span className="block text-[#9F8566]">{activeSlide.highlight}</span>
                  </h1>

                  <p className="text-[14px] min-[375px]:text-[15px] leading-relaxed text-[#5F584F] max-w-[310px]">
                    {activeSlide.description}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Bar: Skip (Slide 1) / Back (Slides 2-4) · 4 Dots · Next / Get Started */}
      <footer className="relative z-10 w-full max-w-sm mx-auto pt-2">
        <div className="flex items-center justify-between gap-3 min-h-[52px]">
          {/* Left slot: Skip on Slide 1, Back on Slides 2-4 */}
          <div className="min-w-[84px] flex justify-start">
            {isFirstSlide ? (
              <button
                type="button"
                onClick={() => onComplete?.()}
                className="min-h-[44px] px-2 -ml-2 text-sm font-semibold text-[#5F584F] hover:text-[#1B1B1B] active:opacity-70 transition-opacity"
              >
                Skip
              </button>
            ) : (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[44px] px-2 -ml-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5F584F] hover:text-[#1B1B1B] active:opacity-70 transition-opacity"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}
          </div>

          {/* Center slot: Four pagination indicators */}
          <div
            className="flex items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Onboarding steps"
          >
            {ONBOARDING_SLIDES.map((slide, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  aria-selected={active}
                  onClick={() => goToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    active ? 'w-6 bg-[#FF6B00]' : 'w-2 bg-[#DFD6C9]'
                  }`}
                />
              );
            })}
          </div>

          {/* Right slot: Circular Next on Slides 2-3, Get Started pill on Slide 4 */}
          <div className="min-w-[84px] flex justify-end">
            {isFirstSlide ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-3 text-sm font-bold text-[#1B1B1B] hover:text-[#FF6B00] transition-colors"
              >
                Next
              </button>
            ) : isLastSlide ? (
              <button
                type="button"
                onClick={() => onComplete?.()}
                className="h-12 px-5 rounded-full bg-[#1B1B1B] text-white text-sm font-bold inline-flex items-center gap-2 shadow-[0_10px_24px_rgba(27,27,27,0.22)] active:scale-95 transition-transform whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next"
                className="w-12 h-12 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(255,107,0,0.32)] active:scale-95 transition-transform"
              >
                <ArrowRight className="w-5 h-5 stroke-[2.3]" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
