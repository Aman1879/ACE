import React, { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import Modal from './Modal';

function getAccentColors(badge = {}, index = 0) {
  const rarity = String(badge.rarity || '').toLowerCase();
  const slug = String(badge.slug || badge.name || '').toLowerCase();

  if (rarity === 'legendary' || slug.includes('mythic') || slug.includes('200') || slug.includes('400')) {
    return { primary: '#FF8A00', secondary: '#FFD166', label: 'ACE' };
  }
  if (rarity === 'epic' || slug.includes('100') || slug.includes('gold')) {
    return { primary: '#38BDF8', secondary: '#0284C7', label: '100' };
  }
  if (rarity === 'rare' || slug.includes('50') || slug.includes('bronze') || slug.includes('silver')) {
    return { primary: '#6EE737', secondary: '#2E9D1C', label: '50' };
  }
  if (slug.includes('coding') || slug.includes('code') || slug.includes('leet')) {
    return { primary: '#FF6B00', secondary: '#C84B00', label: 'CODE' };
  }
  if (slug.includes('project')) {
    return { primary: '#A855F7', secondary: '#6D28D9', label: 'PRJ' };
  }

  const fallbackPalette = [
    { primary: '#78DC3B', secondary: '#35A81F', label: 'ACE' },
    { primary: '#3DB4F2', secondary: '#0E7BC4', label: '100' },
    { primary: '#A3E635', secondary: '#65A30D', label: 'DAYS' },
  ];
  return fallbackPalette[index % fallbackPalette.length];
}

function getBadgeShortMetric(badge = {}) {
  const name = String(badge.name || '').trim();
  const numMatch = name.match(/\b(\d+)\b/);
  if (numMatch) {
    return { top: numMatch[1], sub: /day/i.test(name) ? 'DAYS' : 'PTS' };
  }
  if (/first/i.test(name)) return { top: '01', sub: 'STEP' };
  if (/coding|pioneer/i.test(name)) return { top: '<>', sub: 'CODE' };
  if (/project|architect/i.test(name)) return { top: 'PRJ', sub: 'BUILD' };
  return { top: 'ACE', sub: 'HONOR' };
}

/**
 * Reusable 3D beveled metallic silver hexagonal badge medallion modeled cleanly
 * after the uploaded LeetCode badge showcase reference.
 */
export function HexBadgeMedallion({
  badge = {},
  size = 'md', // 'sm' | 'md' | 'lg'
  locked = false,
  index = 0,
  onClick,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const accent = useMemo(() => getAccentColors(badge, index), [badge, index]);
  const metric = useMemo(() => getBadgeShortMetric(badge), [badge]);

  const sizeClass =
    size === 'lg'
      ? 'w-[104px] h-[116px] sm:w-[116px] sm:h-[130px]'
      : size === 'sm'
      ? 'w-[76px] h-[86px] sm:w-[86px] sm:h-[96px]'
      : 'w-[90px] h-[100px] sm:w-[98px] sm:h-[110px]';

  const outerBevelId = `hexOuter-${uid}`;
  const innerRimId = `hexInner-${uid}`;
  const sphereGradId = `hexSphere-${uid}`;
  const faceGradId = `hexFace-${uid}`;
  const clipId = `hexClip-${uid}`;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={onClick || !locked ? { y: -4, scale: 1.03 } : { scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      title={badge?.name || 'Badge'}
      className={`relative inline-flex items-center justify-center focus:outline-none ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      } ${locked ? 'opacity-45 grayscale-[65%]' : ''} ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 120 134"
        className="w-full h-full drop-shadow-[0_10px_18px_rgba(17,17,19,0.22)]"
      >
        <defs>
          <linearGradient id={outerBevelId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F3F4F6" />
            <stop offset="28%" stopColor="#9CA3AF" />
            <stop offset="56%" stopColor="#E5E7EB" />
            <stop offset="82%" stopColor="#6B7280" />
            <stop offset="100%" stopColor="#D1D5DB" />
          </linearGradient>
          <linearGradient id={innerRimId} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#6B7280" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#E5E7EB" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id={faceGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2A2B2F" />
            <stop offset="60%" stopColor="#1A1B1E" />
            <stop offset="100%" stopColor="#0E0F12" />
          </linearGradient>
          <radialGradient id={sphereGradId} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor={locked ? '#9CA3AF' : accent.primary} stopOpacity="1" />
            <stop offset="100%" stopColor={locked ? '#4B5563' : accent.secondary} stopOpacity="0.95" />
          </radialGradient>
          <clipPath id={clipId}>
            <polygon points="60,12 103,37 103,97 60,122 17,97 17,37" />
          </clipPath>
        </defs>

        {/* Outer metallic bevel hexagon */}
        <polygon
          points="60,4 111,33.5 111,100.5 60,130 9,100.5 9,33.5"
          fill={`url(#${outerBevelId})`}
          stroke="#4B5563"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Secondary crisp inner chrome bevel */}
        <polygon
          points="60,8.5 106.5,35.5 106.5,98.5 60,125.5 13.5,98.5 13.5,35.5"
          fill={`url(#${innerRimId})`}
          strokeLinejoin="round"
        />

        {/* Dark obsidian inner hexagon face */}
        <polygon
          points="60,12 103,37 103,97 60,122 17,97 17,37"
          fill={`url(#${faceGradId})`}
          stroke="#111113"
          strokeWidth="1"
        />

        {/* Clipped geometric graphic curves & glowing colored accent */}
        <g clipPath={`url(#${clipId})`}>
          {/* Vertical subtle ribbed grid sheen like reference badge */}
          <path
            d="M25,14 V120 M33,14 V120 M41,14 V120 M49,14 V120 M57,14 V120 M65,14 V120 M73,14 V120 M81,14 V120 M89,14 V120 M97,14 V120"
            stroke="#FFFFFF"
            strokeOpacity="0.045"
            strokeWidth="1"
          />

          {/* Vibrant curved orbital accent circle (matching reference green/blue lens) */}
          <circle
            cx="81"
            cy="72"
            r="34"
            fill={`url(#${sphereGradId})`}
          />

          {/* Intersecting silver metallic orbital contour rings */}
          <circle
            cx="47"
            cy="64"
            r="32"
            fill="none"
            stroke="#9CA3AF"
            strokeOpacity="0.72"
            strokeWidth="2.2"
          />
          <circle
            cx="81"
            cy="72"
            r="34"
            fill="none"
            stroke="#E5E7EB"
            strokeOpacity="0.65"
            strokeWidth="2"
          />

          {/* Diagonal top glass reflection highlight */}
          <polygon
            points="12,34 72,6 108,24 22,74"
            fill="#FFFFFF"
            fillOpacity="0.09"
          />
        </g>

        {/* Crisp typography inside hexagon */}
        {locked ? (
          <g transform="translate(49, 55)">
            <circle cx="11" cy="12" r="14" fill="#111113" fillOpacity="0.65" />
          </g>
        ) : (
          <g>
            <text
              x="44"
              y="70"
              textAnchor="middle"
              fill="#F3F4F6"
              fontSize={metric.top.length > 2 ? '19' : '27'}
              fontWeight="800"
              fontFamily="system-ui, -apple-system, sans-serif"
              letterSpacing="-0.5"
              style={{ textShadow: '0 2px 4px rgba(0,0,0,0.65)' }}
            >
              {metric.top}
            </text>
            <text
              x="43"
              y="84"
              textAnchor="middle"
              fill="#D1D5DB"
              fontSize="8.5"
              fontWeight="800"
              fontFamily="system-ui, -apple-system, sans-serif"
              letterSpacing="1.6"
            >
              {metric.sub}
            </text>
          </g>
        )}
      </svg>

      {locked && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Lock className="w-5 h-5 text-white/80 drop-shadow" />
        </span>
      )}
    </motion.button>
  );
}

/**
 * Clean LeetCode-style Badges Showcase Card displaying total badge count,
 * 3 beveled metallic hexagonal medallions in a centerpiece podium, and Most Recent Badge footer.
 */
export default function HexBadgeShowcaseCard({
  badges = [],
  allBadges = [],
  viewAllPath = '/dashboard/achievements',
  emptyHint = '',
  dark = false,
}) {
  const [inspectBadge, setInspectBadge] = useState(null);
  const [showAllModal, setShowAllModal] = useState(false);

  // Ordered newest first so the most recent badge sits as centerpiece
  const sortedEarned = useMemo(() => {
    const list = [...(badges || [])];
    return list.sort((a, b) => {
      const da = a.earnedAt ? new Date(a.earnedAt).getTime() : 0;
      const db = b.earnedAt ? new Date(b.earnedAt).getTime() : 0;
      return db - da;
    });
  }, [badges]);

  const upcomingLocked = useMemo(() => {
    const earnedIds = new Set(sortedEarned.map((b) => b.slug || b._id || b.name));
    return (allBadges || []).filter(
      (b) => !b.isUnlocked && !earnedIds.has(b.slug || b._id || b.name)
    );
  }, [allBadges, sortedEarned]);

  // Construct 3-slot podium matching reference: [left (2nd), CENTER FEATURED (most recent), right (3rd)]
  const podiumSlots = useMemo(() => {
    const featured = sortedEarned[0]
      ? { badge: sortedEarned[0], locked: false, idx: 0 }
      : upcomingLocked[0]
      ? { badge: upcomingLocked[0], locked: true, idx: 0 }
      : { badge: { name: 'First Step', description: 'Complete your Day 1 sign-in' }, locked: true, idx: 0 };

    const leftSlot = sortedEarned[1]
      ? { badge: sortedEarned[1], locked: false, idx: 1 }
      : upcomingLocked[sortedEarned[0] ? 0 : 1]
      ? { badge: upcomingLocked[sortedEarned[0] ? 0 : 1], locked: true, idx: 1 }
      : { badge: { name: '100 Days', description: 'Build a long-term streak' }, locked: true, idx: 1 };

    const rightSlot = sortedEarned[2]
      ? { badge: sortedEarned[2], locked: false, idx: 2 }
      : upcomingLocked[sortedEarned[0] ? 1 : 2]
      ? { badge: upcomingLocked[sortedEarned[0] ? 1 : 2], locked: true, idx: 2 }
      : { badge: { name: '50 Days', description: 'Stay consistent for 50 days' }, locked: true, idx: 2 };

    return [
      { ...leftSlot, size: 'sm' },
      { ...featured, size: 'lg' },
      { ...rightSlot, size: 'sm' },
    ];
  }, [sortedEarned, upcomingLocked]);

  const mostRecent = sortedEarned[0] || null;
  const fullVaultList = allBadges.length > 0 ? allBadges : sortedEarned;

  return (
    <>
      <div
        className={`rounded-2xl border p-6 shadow-card flex flex-col justify-between transition-colors ${
          dark
            ? 'bg-[#171310] border-white/10 text-[#F7F4EE]'
            : 'bg-white border-[#E6DFD3] text-[#1C1814]'
        }`}
      >
        {/* Header Row: Badges + Count on Left, Arrow on Right */}
        <div className="flex items-start justify-between">
          <div>
            <span
              className={`text-xs font-medium block ${
                dark ? 'text-[#A89E92]' : 'text-[#6B7280]'
              }`}
            >
              Badges
            </span>
            <div className="text-3xl font-bold tracking-tight mt-0.5 leading-none">
              {sortedEarned.length}
            </div>
          </div>

          {viewAllPath ? (
            <Link
              to={viewAllPath}
              title="View all badges"
              className={`p-1.5 rounded-lg transition-colors ${
                dark
                  ? 'text-[#A89E92] hover:text-white hover:bg-white/10'
                  : 'text-[#8E857B] hover:text-[#171310] hover:bg-[#FAF7F2]'
              }`}
            >
              <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setShowAllModal(true)}
              title="View all badges"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                dark
                  ? 'text-[#A89E92] hover:text-white hover:bg-white/10'
                  : 'text-[#8E857B] hover:text-[#171310] hover:bg-[#FAF7F2]'
              }`}
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Centerpiece: Three Beveled Metallic Hexagonal Badges */}
        <div className="flex items-center justify-center gap-3 sm:gap-5 py-6">
          {podiumSlots.map((slot, i) => (
            <div key={`${slot.badge?.name || 'slot'}-${i}`} className="flex flex-col items-center">
              <HexBadgeMedallion
                badge={slot.badge}
                size={slot.size}
                locked={slot.locked}
                index={slot.idx}
                onClick={() => setInspectBadge({ ...slot.badge, locked: slot.locked })}
              />
            </div>
          ))}
        </div>

        {/* Footer Row: Most Recent Badge */}
        <div className="pt-1 flex items-end justify-between gap-3">
          <div>
            <span
              className={`text-xs font-medium block ${
                dark ? 'text-[#A89E92]' : 'text-[#6B7280]'
              }`}
            >
              {mostRecent ? 'Most Recent Badge' : 'Next Milestone'}
            </span>
            <div className="text-lg sm:text-xl font-bold tracking-tight mt-0.5 leading-snug">
              {mostRecent
                ? `${mostRecent.name}${
                    mostRecent.earnedAt
                      ? ` ${new Date(mostRecent.earnedAt).getFullYear()}`
                      : ''
                  }`
                : emptyHint || 'First Step'}
            </div>
          </div>

          {fullVaultList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllModal(true)}
              className="text-xs font-bold text-[#FF6B00] hover:underline shrink-0 cursor-pointer"
            >
              View All ({sortedEarned.length})
            </button>
          )}
        </div>
      </div>

      {/* Inspect Single Badge Modal */}
      <Modal
        isOpen={Boolean(inspectBadge)}
        onClose={() => setInspectBadge(null)}
        title={inspectBadge?.name || 'Badge Details'}
        maxWidth="max-w-sm"
      >
        {inspectBadge && (
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <HexBadgeMedallion
              badge={inspectBadge}
              size="lg"
              locked={inspectBadge.locked}
            />
            <div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-2 ${
                  inspectBadge.locked
                    ? 'bg-gray-100 text-gray-600'
                    : 'bg-[#F3FBF3] text-[#2F8A43] border border-[#57C76F]/35'
                }`}
              >
                {inspectBadge.locked ? (
                  <>
                    <Lock className="w-3 h-3" />
                    Locked Milestone
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3 h-3" />
                    {inspectBadge.rarity || 'Earned'}
                  </>
                )}
              </span>
              <h4 className="text-base font-bold text-[#171310]">
                {inspectBadge.name}
              </h4>
              {inspectBadge.description && (
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  {inspectBadge.description}
                </p>
              )}
              {!inspectBadge.locked && inspectBadge.earnedAt && (
                <p className="text-[11px] font-mono text-[#9F8566] mt-2">
                  Unlocked {new Date(inspectBadge.earnedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Full Badge Vault Modal */}
      <Modal
        isOpen={showAllModal}
        onClose={() => setShowAllModal(false)}
        title={`Earned Badges (${sortedEarned.length})`}
        maxWidth="max-w-2xl"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-2">
          {fullVaultList.map((b, idx) => {
            const isLocked = b.isUnlocked === false;
            return (
              <div
                key={b._id || b.slug || b.name || idx}
                className={`p-4 rounded-2xl border text-center flex flex-col items-center ${
                  isLocked
                    ? 'bg-gray-50 border-gray-200'
                    : 'bg-[#FAF7F2] border-[#E6DFD3]'
                }`}
              >
                <HexBadgeMedallion
                  badge={b}
                  size="sm"
                  locked={isLocked}
                  index={idx}
                  onClick={() => {
                    setShowAllModal(false);
                    setInspectBadge({ ...b, locked: isLocked });
                  }}
                />
                <div className="text-xs font-bold text-[#171310] mt-2">
                  {b.name}
                </div>
                {b.description && (
                  <p className="text-[10px] text-[#6B7280] line-clamp-2 mt-1">
                    {b.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
