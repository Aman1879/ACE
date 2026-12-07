import React from 'react';
import { motion } from 'framer-motion';
import {
  Github,
  Code,
  Award,
  FileSpreadsheet,
  FolderKanban,
  Layers,
  ArrowRight,
  BookOpen,
  Calendar,
  ShieldCheck,
  MessageSquare,
  Bookmark,
  Trophy,
} from 'lucide-react';
import { FadeIn, StaggerGrid, StaggerItem } from '../../components/common/MotionPrimitives';

export default function DiscoverSection({ track = 'college' }) {
  const isSchool = track === 'school';

  const collegeScattered = [
    { icon: Github, title: 'Repositories on GitHub', desc: 'Code commits without recruiter metrics or architectural context.' },
    { icon: Code, title: 'Ratings on LeetCode & CF', desc: 'Problem solving progress split across separate competitive sites.' },
    { icon: Award, title: 'Certificates in Cloud Drives', desc: 'Verified credentials hidden in unorganized folders.' },
    { icon: FileSpreadsheet, title: 'Applications in Spreadsheets', desc: 'Manual tables tracking OAs, stipends, and interview stages.' },
    { icon: FolderKanban, title: 'Resumes Rebuilt Repeatedly', desc: 'Static documents re-formatted for every new role.' },
    { icon: Layers, title: 'No Single Student Identity', desc: 'Missing one unified link demonstrating real growth.' },
  ];

  const schoolScattered = [
    { icon: BookOpen, title: '100 NCERT Problems per Class', desc: 'Curated Maths, Science, English, SST & Computer problems strictly matching Classes 3–10.' },
    { icon: Calendar, title: 'Structured Daily Study Plans', desc: 'Step-by-step syllabus topic plans so students never feel lost before unit tests or finals.' },
    { icon: ShieldCheck, title: 'Camera-Proctored Assessments', desc: 'Fullscreen timed school mock exams with webcam integrity mode for real exam discipline.' },
    { icon: MessageSquare, title: 'Class Discuss & Thought Sharing', desc: 'Discuss problem approaches, tricks, and conceptual doubts openly with classmates.' },
    { icon: Bookmark, title: 'My Lists & Study Cheatsheets', desc: 'Organize Favorite and Best Questions in personal lists and unlock revision cheatsheets.' },
    { icon: Trophy, title: 'Class & All-ACE Leaderboards', desc: 'Compare ranks inside your own class, across all schools, or against everyone on ACE.' },
  ];

  const scattered = isSchool ? schoolScattered : collegeScattered;

  return (
    <section id="discover" className="pt-24 sm:pt-28 pb-0 bg-[#FAF7F2] relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <FadeIn inView className="max-w-3xl mx-auto text-center mb-16">
          <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#FF6B00] block mb-3">
            {isSchool ? '01 · DISCOVER ACE SCHOOL' : '01 · DISCOVER ACE'}
          </span>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-[#1B1B1B] tracking-tight leading-[1.14]">
            {isSchool
              ? 'A Calm Studio for Focused School Mastery.'
              : 'A Calm Studio for Scattered Student Ambition.'}
          </h2>
          <p className="text-sm sm:text-base text-[#5C564F] mt-4 leading-relaxed max-w-2xl mx-auto">
            {isSchool
              ? 'Instead of bouncing between random worksheets, tuition PDFs, and mock apps, ACE organizes syllabus problems, study plans, assessments, and streaks in one focused space.'
              : 'Instead of juggling six disconnected tabs, ACE brings every project, commit, problem solve, and certificate into one architectural career engine.'}
          </p>
        </FadeIn>

        <StaggerGrid
          key={`discover-grid-${track}`}
          inView
          stagger={0.06}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {scattered.map((item, idx) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={`${track}-${idx}`}>
                <motion.div
                  whileHover={{ y: -3 }}
                  className="h-full p-6 rounded-2xl bg-white border border-[#E8E2D8] hover:border-[#FF6B00]/45 shadow-card transition-all duration-300"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[#1B1B1B] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#1B1B1B] mb-1.5">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#6B645C] leading-relaxed">{item.desc}</p>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        {/* Refined Flow Callout */}
        <FadeIn inView delay={0.1} className="mt-14 relative z-20">
          <div className="relative p-8 sm:p-10 rounded-2xl bg-[#161310] text-[#F7F4EE] border border-white/10 shadow-studio max-w-4xl mx-auto text-center">
            <h3 className="font-serif text-xl sm:text-2xl font-semibold mb-3">
              {isSchool
                ? 'From Daily School Practice to Exam Readiness'
                : 'From Classroom Effort to Verifiable Proof'}
            </h3>
            <p className="text-xs sm:text-sm text-[#B8B0A6] mb-6 max-w-xl mx-auto leading-relaxed">
              {isSchool
                ? 'Every solved syllabus problem (+1/+2/+3 Coins), daily attendance check-in, and mock exam builds real academic mastery.'
                : 'Every milestone automatically feeds your mastery rank, daily streak ledger, and public portfolio.'}
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-[11px] font-mono font-semibold tracking-wider text-[#E2B87D] bg-white/[0.04] border border-white/10 px-6 py-2.5 rounded-full">
              {(isSchool
                ? ['LEARN', 'PRACTICE', 'ASSESS', 'DISCUSS', 'GROW']
                : ['MANAGE', 'TRACK', 'IMPROVE', 'SHOWCASE', 'GROW']
              ).map((step, i, arr) => (
                <React.Fragment key={step}>
                  <span className={i === arr.length - 1 ? 'text-[#57C76F]' : ''}>{step}</span>
                  {i < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-[#57C76F]" />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
