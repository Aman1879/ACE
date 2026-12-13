import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import BrandLogo from '../common/BrandLogo';

const NAV_EASE = [0.22, 1, 0.36, 1];

import { getAuthenticatedHomePath, isSuperAdmin } from '../../utils/adminAuth';

export default function Navbar() {
  const { isAuthenticated, user } = useAuth();
  const superAdmin = isSuperAdmin(user);
  const dashboardHome = getAuthenticatedHomePath(user);
  const { openLogin, openRegister } = useAuthModal();
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Home', href: '#hero' },
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Gamification', href: '#gamification' },
    { label: 'ACE Store', href: '#store' },
    { label: 'Android App', href: '#mobile-app' },
  ];

  const handleNavClick = (e, href) => {
    setMobileMenuOpen(false);
    if (href.startsWith('#')) {
      e.preventDefault();
      if (href === '#hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? 'bg-[#171310]/90 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.35)]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-20 flex items-center justify-between">
        {/* Left: Minimal Architectural Brand Logo visible from frame 0 */}
        <motion.div
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: NAV_EASE }}
        >
          <Link to="/" className="flex items-center group">
            <BrandLogo
              variant="horizontal"
              theme="dark"
              size="sm"
              className="transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </motion.div>

        {/* Center/Right: Staggered Left-to-Right Sequential Link Reveal matching reference video */}
        <div className="hidden md:flex items-center gap-8 lg:gap-10">
          <nav className="flex items-center gap-7 lg:gap-9">
            {navLinks.map((link, idx) => (
              <motion.a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.16 + idx * 0.13, ease: NAV_EASE }}
                className="relative text-[13px] font-medium tracking-wide text-[#E5DFD6] hover:text-white transition-colors py-1 group"
              >
                <span>{link.label}</span>
                <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C8AD8B] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </motion.a>
            ))}
          </nav>

          {/* Right Auth Action matching minimal lightweight navbar typography */}
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.85, ease: NAV_EASE }}
            className="flex items-center gap-5 pl-2 border-l border-white/15"
          >
            {isAuthenticated ? (
              <button
                onClick={() => navigate(dashboardHome)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[#9F8566] hover:bg-[#B19676] text-[#FBF9F5] text-xs font-semibold tracking-wide transition-all duration-300"
              >
                <span>{superAdmin ? 'Admin Centre' : 'Go to Dashboard'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openLogin()}
                  className="text-[13px] font-medium text-[#E5DFD6] hover:text-white transition-colors py-1 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openRegister()}
                  className="inline-flex items-center px-4 py-1.5 rounded-[6px] border border-[#D5CEC4]/65 hover:border-white hover:bg-white/[0.08] text-[#F7F4EE] text-xs font-semibold tracking-wide transition-all duration-300 cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </motion.div>
        </div>

        {/* Mobile Hamburger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-xl bg-white/10 border border-white/15 text-[#F6F3ED] hover:bg-white/15 transition-colors"
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: NAV_EASE }}
            className="md:hidden bg-[#171310]/95 backdrop-blur-2xl border-b border-white/10 px-5 overflow-hidden shadow-2xl"
          >
            <nav className="flex flex-col gap-1 py-4">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-sm font-medium text-[#E5E0D8] py-2.5 px-3 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="flex flex-col gap-2.5 pb-6 pt-3 border-t border-white/10">
              {isAuthenticated ? (
                <Link
                  to={dashboardHome}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 rounded-[6px] bg-[#9F8566] text-[#FBF9F5] text-center text-xs font-semibold"
                >
                  {superAdmin ? 'Admin Centre' : 'Go to Dashboard'}
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openLogin();
                    }}
                    className="w-full py-3 rounded-[6px] border border-white/25 text-white text-center text-xs font-semibold cursor-pointer"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openRegister();
                    }}
                    className="w-full py-3 rounded-[6px] bg-[#9F8566] text-[#FBF9F5] text-center text-xs font-semibold cursor-pointer"
                  >
                    Get Started Free
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
