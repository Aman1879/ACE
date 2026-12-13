import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import BrandLogo from '../common/BrandLogo';

export default function Footer() {
  const { isAuthenticated } = useAuth();
  const { openLogin, openRegister } = useAuthModal();

  return (
    <footer id="about" className="bg-[#110F0D] text-[#F7F4EE] pt-16 pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-block group">
              <BrandLogo
                variant="lockup"
                theme="dark"
                size="lg"
                className="transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </Link>
            <p className="text-sm text-[#A59D93] leading-relaxed">
              One unified student workspace uniting verified coding progress, campus projects, and career growth.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs text-[#D4CCC1]">
              <span className="w-2 h-2 rounded-full bg-[#57C76F] animate-pulse" />
              SDG 4, 8 &amp; 9 Aligned
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-[#D8B692] mb-4">
              Explore ACE
            </h4>
            <ul className="space-y-2.5 text-sm text-[#A59D93]">
              <li><a href="#discover" className="hover:text-[#FFA116] transition-colors">Discover ACE</a></li>
              <li><a href="#features" className="hover:text-[#FFA116] transition-colors">Student Toolkit</a></li>
              <li><a href="#how-it-works" className="hover:text-[#FFA116] transition-colors">Coding &amp; Career Growth</a></li>
              <li><a href="#gamification" className="hover:text-[#FFA116] transition-colors">Streaks &amp; Milestones</a></li>
              <li><a href="#store" className="hover:text-[#FFA116] transition-colors">ACE Coin Store</a></li>
              <li>
                <a
                  href="/downloads/ACE-Android.apk"
                  download="ACE-Android.apk"
                  className="hover:text-[#FFA116] transition-colors font-semibold text-[#D8B692]"
                >
                  Download Android APK
                </a>
              </li>
            </ul>
          </div>

          {/* Account & Portfolio */}
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-[#D8B692] mb-4">
              Account &amp; Portfolio
            </h4>
            <ul className="space-y-2.5 text-sm text-[#A59D93]">
              <li><a href="#portfolio" className="hover:text-[#57C76F] transition-colors">Public Portfolio Preview</a></li>
              <li>
                {isAuthenticated ? (
                  <Link to="/dashboard" className="hover:text-[#57C76F] transition-colors">
                    Student Dashboard
                  </Link>
                ) : (
                  <button type="button" onClick={() => openRegister()} className="hover:text-[#57C76F] transition-colors cursor-pointer">
                    Create Student Account
                  </button>
                )}
              </li>
              <li>
                {isAuthenticated ? (
                  <Link to="/dashboard/coding" className="hover:text-[#57C76F] transition-colors">
                    Live Coding Sync
                  </Link>
                ) : (
                  <button type="button" onClick={() => openLogin()} className="hover:text-[#57C76F] transition-colors cursor-pointer">
                    Student Sign In
                  </button>
                )}
              </li>
              <li>
                {isAuthenticated ? (
                  <Link to="/dashboard/store" className="hover:text-[#57C76F] transition-colors">
                    Redeem ACE Coin Store
                  </Link>
                ) : (
                  <button type="button" onClick={() => openRegister()} className="hover:text-[#57C76F] transition-colors cursor-pointer">
                    Redeem ACE Coin Store
                  </button>
                )}
              </li>
              <li><a href="#hero" className="hover:text-[#57C76F] transition-colors">Back to Top</a></li>
            </ul>
          </div>

          {/* Student Tracks */}
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-[#D8B692] mb-4">
              Student Tracks
            </h4>
            <ul className="space-y-2.5 text-sm text-[#A59D93]">
              <li><a href="#virtual-id" className="hover:text-[#FFA116] transition-colors">Official Virtual ACE ID</a></li>
              <li>
                <button type="button" onClick={() => (isAuthenticated ? null : openRegister())} className="hover:text-[#FFA116] transition-colors cursor-pointer">
                  College &amp; Engineering Pass
                </button>
              </li>
              <li>
                <button type="button" onClick={() => (isAuthenticated ? null : openRegister())} className="hover:text-[#FFA116] transition-colors cursor-pointer">
                  School Foundation Track
                </button>
              </li>
              <li><a href="#portfolio" className="hover:text-[#FFA116] transition-colors">Live Portfolio Builder</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7F786F]">
          <p>© {new Date().getFullYear()} ACE – Academic &amp; Career Engine. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            Engineered for students with <Heart className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00]" />
          </p>
        </div>
      </div>
    </footer>
  );
}
