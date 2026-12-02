import React from 'react';
import { motion } from 'framer-motion';
import { UserCheck, FileEdit, Award, LineChart, Gift, FileCode, Share2 } from 'lucide-react';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      icon: UserCheck,
      title: 'Register & Claim Kit',
      desc: 'Create your free student identity, receive +100 XP & 50 ACE Coins, and sign in to start Day 1.',
    },
    {
      num: '02',
      icon: FileEdit,
      title: 'Craft Career Profile',
      desc: 'Select your engineering track, technical stack, and reserve your public handle.',
    },
    {
      num: '03',
      icon: Award,
      title: 'Connect Platforms & Proof',
      desc: 'Link real LeetCode, GitHub & Codeforces accounts plus projects and certificates.',
    },
    {
      num: '04',
      icon: LineChart,
      title: 'Track Daily Consistency',
      desc: 'Complete daily sprint tasks and keep your dynamic streak alive across every calendar week.',
    },
    {
      num: '05',
      icon: Gift,
      title: 'Earn XP, Badges & Tokens',
      desc: 'Level up through 20 ranks and unlock Common to Legendary honors automatically.',
    },
    {
      num: '06',
      icon: FileCode,
      title: 'Generate ATS Resume',
      desc: 'Compile live verified metrics into crisp recruiter-approved resumes in one click.',
    },
    {
      num: '07',
      icon: Share2,
      title: 'Showcase Worldwide',
      desc: 'Share your tamper-proof ACE public portfolio URL directly with hiring teams.',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-white border-y border-[#EAEAEA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn inView className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
            The Journey
          </span>
          <h2 className="section-title mt-3">How ACE Powers Your Engineering Career</h2>
          <p className="section-subtitle">
            A structured 7-stage pipeline turning daily effort into permanent, verifiable career leverage.
          </p>
        </FadeIn>

        <StaggerGrid inView stagger={0.06} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={idx}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="h-full relative p-6 rounded-2xl bg-[#FFFDF8] border border-[#EAEAEA] hover:border-[#57C76F] hover:shadow-card-hover transition-all duration-300 group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#F3FBF3] text-[#57C76F] flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono font-extrabold text-[#FF6B00] bg-[#FFF1E6] border border-[#FFD9B3] px-2.5 py-1 rounded-full">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#1B1B1B] mb-2">{step.title}</h3>
                  <p className="text-xs text-[#6B7280] leading-relaxed">{step.desc}</p>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
