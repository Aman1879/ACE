import React from 'react';
import Navbar from '../../components/layout/Navbar';
import ScrollProgressRail from '../../components/landing/ScrollProgressRail';
import HeroSection from './HeroSection';
import VirtualIdShowcaseSection from './VirtualIdShowcaseSection';
import DiscoverSection from './DiscoverSection';
import FeaturesSection from './FeaturesSection';
import CodingCareerSection from './CodingCareerSection';
import GamificationSection from './GamificationSection';
import StorePreviewSection from './StorePreviewSection';
import PortfolioShowcaseSection from './PortfolioShowcaseSection';
import CTASection from './CTASection';
import Footer from '../../components/layout/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#120F0D] flex flex-col overflow-x-hidden">
      <Navbar />
      <ScrollProgressRail />
      <main className="flex-1">
        <HeroSection />
        <DiscoverSection />
        <VirtualIdShowcaseSection />
        <FeaturesSection />
        <CodingCareerSection />
        <GamificationSection />
        <StorePreviewSection />
        <PortfolioShowcaseSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
