import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart2,
  BookOpen,
  Briefcase,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Crown,
  FileText,
  Flame,
  FolderOpen,
  Globe,
  ListChecks,
  MessageSquare,
  ScrollText,
  Search,
  ShoppingBag,
  Sparkles,
  StickyNote,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function MobileExplorePage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const isSchoolStudent = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');

  const schoolGrade = user?.profile?.grade || user?.grade || '3';
  const cleanGrade = String(schoolGrade).toLowerCase().includes('class')
    ? schoolGrade
    : `Class ${schoolGrade}`;

  const sections = useMemo(() => {
    if (isSchoolStudent) {
      return [
        {
          category: 'Learning',
          items: [
            {
              title: `${cleanGrade} Chapters & Syllabus`,
              desc: 'Topic-wise NCERT & board chapters',
              to: '/dashboard/school-practice?mode=curriculum',
              icon: BookOpen,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
            {
              title: 'Daily Practice Problems',
              desc: '100 curated problems for your class',
              to: '/dashboard/school-practice?mode=problems',
              icon: Code2,
              tone: 'bg-[#1B1B1B] text-white',
            },
            {
              title: 'Brain Learning Games',
              desc: 'Maths rush, word builder & science match',
              to: '/dashboard/school-practice?mode=games',
              icon: Sparkles,
              tone: 'bg-[#EEFBF1] text-[#2E8F43]',
            },
            {
              title: 'Mock Tests & Quizzes',
              desc: 'Timed chapter tests with score breakdown',
              to: '/dashboard/assessment',
              icon: ClipboardCheck,
              tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
            },
            {
              title: 'Study Plans',
              desc: 'Structured daily learning schedules',
              to: '/dashboard/study-plan',
              icon: Target,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
            {
              title: 'Subject Cheatsheets',
              desc: 'Quick formulas & key revision sheets',
              to: '/dashboard/cheatsheets',
              icon: ScrollText,
              tone: 'bg-[#EEFBF1] text-[#2E8F43]',
            },
          ],
        },
        {
          category: 'Community',
          items: [
            {
              title: 'Student Discuss Forum',
              desc: 'Ask doubts and read explanations',
              to: '/dashboard/discuss',
              icon: MessageSquare,
              tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
            },
            {
              title: 'Question Lists',
              desc: 'Favorites & custom practice sets',
              to: '/dashboard/lists',
              icon: ListChecks,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
            {
              title: 'Analytics & Progress',
              desc: 'Subject accuracy and weak areas',
              to: '/dashboard/school-practice?mode=progress',
              icon: TrendingUp,
              tone: 'bg-[#EEFBF1] text-[#2E8F43]',
            },
            {
              title: 'School Leaderboard',
              desc: 'Check rankings by XP and streaks',
              to: '/dashboard/leaderboard',
              icon: BarChart2,
              tone: 'bg-[#1B1B1B] text-white',
            },
          ],
        },
        {
          category: 'Portfolio & Rewards',
          items: [
            {
              title: 'School Projects',
              desc: 'Showcase science & coding projects',
              to: '/dashboard/projects',
              icon: FolderOpen,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
            {
              title: 'Certificates Vault',
              desc: 'Upload & organize school certificates',
              to: '/dashboard/certificates',
              icon: Award,
              tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
            },
            {
              title: 'Achievements & Medals',
              desc: 'Unlocked badges and milestones',
              to: '/dashboard/achievements',
              icon: Trophy,
              tone: 'bg-[#EEFBF1] text-[#2E8F43]',
            },
            {
              title: 'Daily Study Goals',
              desc: 'Track daily tasks and earn coins',
              to: '/dashboard/goals',
              icon: Target,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
            {
              title: 'Subject Notes',
              desc: 'Quick study notes by chapter',
              to: '/dashboard/notes',
              icon: StickyNote,
              tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
            },
            {
              title: 'ACE Store & Premium',
              desc: 'Redeem ACE Coins for rewards & plans',
              to: '/dashboard/store',
              icon: ShoppingBag,
              tone: 'bg-[#1B1B1B] text-white',
            },
            {
              title: 'ACE Premium Pass',
              desc: 'Unlock cheatsheets & advanced tests',
              to: '/dashboard/premium',
              icon: Crown,
              tone: 'bg-[#FFF1E6] text-[#FF6B00]',
            },
          ],
        },
      ];
    }

    return [
      {
        category: 'Engineering & Coding',
        items: [
          {
            title: 'Coding Telemetry',
            desc: 'LeetCode, GFG, Codeforces & GitHub sync',
            to: '/dashboard/coding',
            icon: Code2,
            tone: 'bg-[#1B1B1B] text-white',
          },
          {
            title: 'Projects Showcase',
            desc: 'Manage builds, tech stack & live URLs',
            to: '/dashboard/projects',
            icon: FolderOpen,
            tone: 'bg-[#FFF1E6] text-[#FF6B00]',
          },
          {
            title: 'Skills Matrix',
            desc: 'Track technical proficiency & endorsements',
            to: '/dashboard/skills',
            icon: Sparkles,
            tone: 'bg-[#EEFBF1] text-[#2E8F43]',
          },
          {
            title: 'Certificates Vault',
            desc: 'Store verified course & cloud credentials',
            to: '/dashboard/certificates',
            icon: Award,
            tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
          },
          {
            title: 'Achievements',
            desc: 'Hackathons, honors & competition wins',
            to: '/dashboard/achievements',
            icon: Trophy,
            tone: 'bg-[#FFF1E6] text-[#FF6B00]',
          },
        ],
      },
      {
        category: 'Career & Placements',
        items: [
          {
            title: 'ATS Resume Builder',
            desc: 'Generate parser-ready resumes & LaTeX',
            to: '/dashboard/resume',
            icon: FileText,
            tone: 'bg-[#1B1B1B] text-white',
          },
          {
            title: 'Public Portfolio',
            desc: 'Shareable student showcase link',
            to: '/dashboard/portfolio',
            icon: Globe,
            tone: 'bg-[#EEFBF1] text-[#2E8F43]',
          },
          {
            title: 'Internships Tracker',
            desc: 'Log applications & offer letters',
            to: '/dashboard/internships',
            icon: Briefcase,
            tone: 'bg-[#FFF1E6] text-[#FF6B00]',
          },
          {
            title: 'Placement Prep',
            desc: 'Company drives & readiness pipeline',
            to: '/dashboard/placements',
            icon: TrendingUp,
            tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
          },
        ],
      },
      {
        category: 'Productivity & Rewards',
        items: [
          {
            title: 'Daily Goals',
            desc: 'Sprint tasks and XP rewards',
            to: '/dashboard/goals',
            icon: Target,
            tone: 'bg-[#FFF1E6] text-[#FF6B00]',
          },
          {
            title: 'Study Notes',
            desc: 'Revision notes and quick snippets',
            to: '/dashboard/notes',
            icon: StickyNote,
            tone: 'bg-[#FAF3E8] text-[#8A6E4E]',
          },
          {
            title: 'Streak & Badges',
            desc: 'Attendance consistency & XP milestones',
            to: '/dashboard/streak',
            icon: Flame,
            tone: 'bg-[#FFF1E6] text-[#FF6B00]',
          },
          {
            title: 'ACE Coin Store',
            desc: 'Redeem coins for gear & goodies',
            to: '/dashboard/store',
            icon: ShoppingBag,
            tone: 'bg-[#1B1B1B] text-white',
          },
          {
            title: 'Leaderboard',
            desc: 'Top ACE students across campuses',
            to: '/dashboard/leaderboard',
            icon: BarChart2,
            tone: 'bg-[#EEFBF1] text-[#2E8F43]',
          },
        ],
      },
    ];
  }, [isSchoolStudent, cleanGrade]);

  const categories = useMemo(
    () => ['All', ...sections.map((s) => s.category)],
    [sections]
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections
      .filter((sec) => selectedCategory === 'All' || sec.category === selectedCategory)
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            !q ||
            item.title.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, selectedCategory, query]);

  return (
    <div className="space-y-4 pb-2">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1B1B1B]">
          Explore <span className="text-[#9F8566]">ACE</span>
        </h1>
        <p className="text-xs text-[#6B7280] mt-0.5">
          {isSchoolStudent
            ? `${cleanGrade} curriculum, practice sets & tools`
            : 'Academic progress, coding telemetry & career tools'}
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8C8377] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search modules, tests, resume, store..."
          className="w-full h-11 pl-10 pr-10 rounded-2xl bg-white border border-[#E6DFD3] text-sm text-[#1B1B1B] placeholder-[#9B9388] focus:outline-none focus:border-[#FF6B00]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B7280]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-0.5">
        {categories.map((cat) => {
          const active = cat === selectedCategory;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold shrink-0 border transition-colors ${
                active
                  ? 'bg-[#1B1B1B] text-white border-[#1B1B1B]'
                  : 'bg-white text-[#5F584F] border-[#E6DFD3]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Directory List */}
      {filteredSections.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EAE2D6] p-8 text-center">
          <p className="text-sm font-bold text-[#1B1B1B]">No matching tools</p>
          <p className="text-xs text-[#6B7280] mt-1">
            Try searching for practice, projects, or store.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredSections.map((sec) => (
            <section key={sec.category} className="space-y-2.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#8B8175] px-0.5">
                {sec.category}
              </h2>
              <div className="space-y-2">
                {sec.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-[#EAE2D6] shadow-[0_2px_8px_rgba(27,27,27,0.03)] active:scale-[0.99] transition-transform"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#1B1B1B] truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#6B7280] truncate">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#9B9388] shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
