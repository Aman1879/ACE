import React from 'react';
import { motion } from 'framer-motion';
import { Layers, FileSpreadsheet, Github, Code, Award, FolderKanban, ArrowRight } from 'lucide-react';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function ProblemSection() {
  const problems = [
    {
      icon: Github,
      title: 'Projects Buried on GitHub',
      desc: 'Repositories without recruiter context, live architecture demos, or verified impact metrics.',
      color: 'text-gray-900',
      bg: 'bg-gray-100',
    },
    {
      icon: Code,
      title: 'Split LeetCode & CF Ratings',
      desc: 'Contest ratings, streaks, and problem counts scattered across 4+ competitive websites.',
      color: 'text-[#FF6B00]',
      bg: 'bg-[#FFF1E6]',
    },
    {
      icon: Award,
      title: 'Certificates in Cloud Drives',
      desc: 'PDFs sitting forgotten in folders with zero verification links or skill tagging.',
      color: 'text-[#57C76F]',
      bg: 'bg-[#F3FBF3]',
    },
    {
      icon: FileSpreadsheet,
      title: 'Internships in Spreadsheets',
      desc: 'Manual Excel tables to track applications, OAs, and interview callbacks.',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      icon: FolderKanban,
      title: 'Static Outdated Resumes',
      desc: 'Re-formatting Word/Canva templates every time you finish a hackathon or solve a streak.',
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      icon: Layers,
      title: 'No Single Verified Identity',
      desc: 'No single link showing recruiters your full coding velocity and engineering depth.',
      color: 'text-red-500',
      bg: 'bg-red-50',
    },
  ];

  return (
    <section className="py-24 bg-white border-y border-[#EAEAEA] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn inView className="text-center max-w-3xl mx-auto mb-16">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FFF1E6] border border-[#FFD9B3] text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
            The Student Dilemma
          </span>
          <h2 className="section-title mt-3">
            Why Is Student Career Proof Scattered Everywhere?
          </h2>
          <p className="section-subtitle">
            Engineering students currently juggle 6 to 8 disconnected tools, losing verified proof of daily consistency and technical growth.
          </p>
        </FadeIn>

        <StaggerGrid inView stagger={0.07} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {problems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={idx}>
                <motion.div
                  whileHover={{ y: -4 }}
                  className="h-full p-6 rounded-2xl border border-[#EAEAEA] bg-[#FFFDF8] hover:border-[#FF6B00]/40 hover:shadow-card-hover transition-all duration-300"
                >
                  <div
                    className={`w-12 h-12 rounded-xl ${item.bg} ${item.color} flex items-center justify-center mb-4 shadow-2xs`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#1B1B1B] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#6B7280] leading-relaxed">{item.desc}</p>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        {/* Central Obsidian ACE Bridge Callout */}
        <FadeIn inView delay={0.15} className="mt-14">
          <div className="p-8 sm:p-10 rounded-3xl bg-[#141519] text-white border border-white/10 shadow-studio text-center max-w-4xl mx-auto relative overflow-hidden">
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-40 bg-[#FF6B00]/15 blur-3xl pointer-events-none" />
            <h4 className="text-xl sm:text-2xl font-extrabold mb-2.5 relative z-10">
              ACE Connects Every Signal into a Single Verified Identity
            </h4>
            <p className="text-sm text-gray-400 mb-6 max-w-2xl mx-auto relative z-10">
              Sync live LeetCode solves, GitHub commits, projects, and certifications into a career flywheel designed for instant recruiter trust.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-mono font-bold text-[#FFA116] bg-white/5 border border-white/10 px-5 py-2.5 rounded-full relative z-10">
              <span>MANAGE</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#57C76F]" />
              <span>TRACK</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#57C76F]" />
              <span>IMPROVE</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#57C76F]" />
              <span>SHOWCASE</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#57C76F]" />
              <span className="text-[#57C76F]">GROW</span>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
