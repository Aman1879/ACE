import React from 'react';
import { motion } from 'framer-motion';
import { Coins, ArrowRight, Crown, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function StorePreviewSection({ track = 'college' }) {
  const { isAuthenticated } = useAuth();
  const { openRegister } = useAuthModal();
  const targetRoute = '/dashboard/store';
  const isSchool = track === 'school';

  const collegeProducts = [
    {
      name: 'ACE Official White T-Shirt',
      category: 'Apparel',
      price: 1000,
      image: '/store/ace-white-tshirt.webp',
      desc: '240 GSM organic chalk-white cotton tee with obsidian-gold "a" chest monogram.',
    },
    {
      name: 'ACE Black Studio Hoodie',
      category: 'Apparel',
      price: 1800,
      image: '/store/ace-black-hoodie.webp',
      desc: '420 GSM matte obsidian pullover hoodie with metallic champagne-gold chest embroidery.',
    },
    {
      name: 'ACE Insulated Studio Bottle',
      category: 'Desk Gear',
      price: 850,
      image: '/store/ace-bottle.webp',
      desc: '750ml matte dark-espresso steel vacuum flask with brushed bronze cap ring.',
    },
    {
      name: 'ACE Architect Diary',
      category: 'Stationery',
      price: 650,
      image: '/store/ace-diary.webp',
      desc: 'A5 pebble-grain espresso hardcover studio diary foil-stamped in antique gold.',
    },
  ];

  const schoolProducts = [
    {
      name: 'ACE Explorer Backpack',
      category: 'School Bag',
      price: 1200,
      image: '/store/ace-bag.jpg',
      desc: 'Structured espresso-black school bag with antique gold zipper pulls and ACE crest.',
    },
    {
      name: 'ACE Architect Cap',
      category: 'Apparel',
      price: 450,
      image: '/store/ace-cap.jpg',
      desc: 'Structured matte espresso-black cotton twill cap with champagne-gold ACE embroidery.',
    },
    {
      name: 'ACE Sticker Pack',
      category: 'Stickers',
      price: 150,
      image: '/store/ace-sticker-pack.jpg',
      desc: 'Pack of 8 waterproof die-cut vinyl ACE monogram, rocket, flame & coin stickers.',
    },
    {
      name: 'ACE Scholar Sticker Pack',
      category: 'Stickers',
      price: 180,
      image: '/store/ace-school-stickers.jpg',
      desc: 'School edition Maths, Science, Streak Flame & Trophy vinyl stickers for notebooks.',
    },
    {
      name: '30 Days ACE Premium',
      category: 'Premium',
      price: 250,
      visual: 'premium',
      desc: 'Unlock 30 days of Challenge Questions (#65–100), Mock Exams & Study Cheatsheets.',
    },
    {
      name: 'ACE Pro Badge',
      category: 'Badge',
      price: 200,
      visual: 'badge',
      desc: 'Exclusive 3D ACE Pro crest displayed next to your name on Profile & Leaderboard.',
    },
    {
      name: 'ACE Insulated Studio Bottle',
      category: 'Desk Gear',
      price: 850,
      image: '/store/ace-bottle.webp',
      desc: '750ml matte dark-espresso steel vacuum flask with brushed bronze cap ring.',
    },
    {
      name: 'ACE Architect Diary',
      category: 'Stationery',
      price: 650,
      image: '/store/ace-diary.webp',
      desc: 'A5 pebble-grain espresso hardcover study diary foil-stamped in antique gold.',
    },
  ];

  const products = isSchool ? schoolProducts : collegeProducts;

  return (
    <section id="store" className="py-24 sm:py-28 bg-[#FAF7F2] border-b border-[#E8E2D8] relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <FadeIn inView className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#9F8566] block mb-3">
              {isSchool ? '05 · ACE SCHOOL STORE' : '05 · ACE STORE'}
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-[#1C1814] tracking-tight leading-[1.14]">
              {isSchool ? 'Redeem Study Coins for School Gear.' : 'Redeem Milestones for Curated Gear.'}
            </h2>
            <p className="text-sm sm:text-base text-[#5C564F] mt-4 leading-relaxed">
              {isSchool
                ? 'Every +1/+2/+3 problem solve, Brain Game round, and daily streak earns ACE Coins redeemable for ACE Caps, Explorer Bags, Sticker Packs & 30 Days ACE Premium.'
                : 'Every LeetCode solve, daily streak, and published project mints ACE Coins redeemable for real desk essentials and bespoke studio apparel.'}
            </p>
          </div>
          {isAuthenticated ? (
            <Link
              to={targetRoute}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D8B692] hover:bg-[#e2c4a4] text-[#14110F] font-semibold text-xs sm:text-sm tracking-wide transition-all duration-300 shadow-sm self-start md:self-auto group shrink-0"
            >
              <span>Open ACE Store</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openRegister()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D8B692] hover:bg-[#e2c4a4] text-[#14110F] font-semibold text-xs sm:text-sm tracking-wide transition-all duration-300 shadow-sm self-start md:self-auto group shrink-0 cursor-pointer"
            >
              <span>Explore Store</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </FadeIn>

        <StaggerGrid
          key={`store-grid-${track}`}
          inView
          stagger={0.06}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {products.map((p) => (
            <StaggerItem key={`${track}-${p.name}`}>
              <motion.div
                whileHover={{ y: -4 }}
                className="h-full p-4 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#9F8566] shadow-card transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-square bg-[#F4EEE4] rounded-xl border border-[#EAE4DC] mb-4 relative overflow-hidden">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : p.visual === 'premium' ? (
                      <div className="w-full h-full bg-gradient-to-br from-[#FFF4D6] via-[#F7DC94] to-[#E6B85C] flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-[#171310] text-[#FFA116] flex items-center justify-center shadow-lg mb-2.5 transition-transform duration-500 group-hover:scale-110">
                          <Crown className="w-8 h-8" />
                        </div>
                        <span className="font-serif text-lg font-bold text-[#171310]">
                          30 Days Pass
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E563D] mt-0.5">
                          Cheatsheets &amp; Exams
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#171310] via-[#2C241D] to-[#463628] flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/20 border border-[#FFA116]/40 text-[#FFA116] flex items-center justify-center shadow-lg mb-2.5 transition-transform duration-500 group-hover:scale-110">
                          <Award className="w-8 h-8" />
                        </div>
                        <span className="font-serif text-lg font-bold text-[#FAF7F2]">
                          ACE PRO
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#D8B692] mt-0.5">
                          Profile &amp; Rank Crest
                        </span>
                      </div>
                    )}
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#171310]/85 backdrop-blur-sm border border-white/15 text-[10px] font-semibold text-[#E5DFD6] shadow-sm">
                      {p.category}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#1C1814] mb-1">{p.name}</h3>
                  <p className="text-xs text-[#645D54] leading-relaxed mb-4">{p.desc}</p>
                </div>

                <div className="pt-3.5 border-t border-[#EFEAE2] flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-black font-mono text-[#9F8566]">
                    <Coins className="w-4 h-4 text-[#FF6B00]" />
                    <span>{p.price.toLocaleString()} ACE Coins</span>
                  </div>
                  {isAuthenticated ? (
                    <Link
                      to={targetRoute}
                      className="text-xs font-bold text-[#3D9E52] hover:text-[#1C1814] transition-colors flex items-center gap-1"
                    >
                      <span>Redeem →</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openRegister()}
                      className="text-xs font-bold text-[#3D9E52] hover:text-[#1C1814] transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>Redeem →</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
