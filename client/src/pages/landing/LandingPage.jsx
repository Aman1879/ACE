import React, { useEffect, useRef, useState } from 'react';
import Navbar from '../../components/layout/Navbar';
import ScrollProgressRail from '../../components/landing/ScrollProgressRail';
import { useAuth } from '../../context/AuthContext';
import HeroSection from './HeroSection';
import VirtualIdShowcaseSection from './VirtualIdShowcaseSection';
import DiscoverSection from './DiscoverSection';
import FeaturesSection from './FeaturesSection';
import CodingCareerSection from './CodingCareerSection';
import GamificationSection from './GamificationSection';
import StorePreviewSection from './StorePreviewSection';
import PortfolioShowcaseSection from './PortfolioShowcaseSection';
import MobileAppSection from './MobileAppSection';
import CTASection from './CTASection';
import Footer from '../../components/layout/Footer';

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const isSchoolUser = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');
  const manualOverrideRef = useRef(false);
  const [track, setTrack] = useState(() => (isSchoolUser ? 'school' : 'college'));

  useEffect(() => {
    if (!manualOverrideRef.current && isAuthenticated && user) {
      setTrack(isSchoolUser ? 'school' : 'college');
    }
  }, [isAuthenticated, user, isSchoolUser]);

  const handleSelectTrack = (nextTrack) => {
    if (nextTrack !== 'school' && nextTrack !== 'college') return;
    manualOverrideRef.current = true;
    setTrack(nextTrack);
  };

  return (
    <div className="min-h-screen bg-[#120F0D] flex flex-col overflow-x-hidden">
      <Navbar />
      <ScrollProgressRail />
      <main className="flex-1">
        <HeroSection track={track} onSelectTrack={handleSelectTrack} />
        <DiscoverSection track={track} />
        <VirtualIdShowcaseSection track={track} />
        <FeaturesSection track={track} />
        <CodingCareerSection track={track} />
        <GamificationSection track={track} />
        <StorePreviewSection track={track} />
        <PortfolioShowcaseSection track={track} />
        <MobileAppSection track={track} />
        <CTASection track={track} />
      </main>
      <Footer />
    </div>
  );
}
