import React from 'react';
import { motion } from 'framer-motion';
import { Coins, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function StorePreviewSection() {
  const { isAuthenticated } = useAuth();
  const { openRegister } = useAuthModal();
  const targetRoute = '/dashboard/store';

  const products = [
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

  return (
    <section id="store" className="py-24 sm:py-28 bg-[#FAF7F2] border-b border-[#E8E2D8] relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <FadeIn inView className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#9F8566] block mb-3">
              05 · ACE STORE
            </span>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-[#1C1814] tracking-tight leading-[1.14]">
              Redeem Milestones for Curated Gear.
            </h2>
            <p className="text-sm sm:text-base text-[#5C564F] mt-4 leading-relaxed">
              Every LeetCode solve, daily streak, and published project mints ACE Coins redeemable for real desk essentials and bespoke studio apparel.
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

        <StaggerGrid inView stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <StaggerItem key={p.name}>
              <motion.div
                whileHover={{ y: -4 }}
                className="h-full p-4 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#9F8566] shadow-card transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-square bg-[#F4EEE4] rounded-xl border border-[#EAE4DC] mb-4 relative overflow-hidden">
                    <img
                      src={p.image}
                      alt={p.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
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
