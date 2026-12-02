import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getMyProfile, updateProfile } from '../../services/profileService';
import { getProjects } from '../../services/projectService';
import { getSkills } from '../../services/skillService';
import { getCertificates } from '../../services/certificateService';
import { getAchievements } from '../../services/achievementService';
import { getInternships } from '../../services/internshipService';
import { getCodingProfiles } from '../../services/codingService';
import { getStreak } from '../../services/streakService';
import GeneratedPortfolio from '../../components/portfolio/GeneratedPortfolio';
import {
  Globe,
  Copy,
  ExternalLink,
  Eye,
  Share2,
  Sliders,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function PortfolioPage() {
  const { user, loadUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileUser, setProfileUser] = useState(null);
  const [badges, setBadges] = useState([]);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [internships, setInternships] = useState([]);
  const [codingProfiles, setCodingProfiles] = useState([]);
  const [streak, setStreak] = useState(null);

  const [viewTab, setViewTab] = useState('preview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState({
    isPublic: true,
    showProjects: true,
    showCertificates: true,
    showAchievements: true,
    showCoding: true,
    showInternships: true,
    showResume: false,
  });

  const portfolioUrl = `${window.location.origin}/u/${user?.username || profileUser?.username || 'student'}`;

  useEffect(() => {
    fetchPortfolioBundle();
  }, []);

  const fetchPortfolioBundle = async () => {
    try {
      setLoading(true);
      const [
        profRes,
        projRes,
        skillRes,
        certRes,
        achRes,
        internRes,
        codeRes,
        streakRes,
      ] = await Promise.allSettled([
        getMyProfile(),
        getProjects({ limit: 50 }),
        getSkills(),
        getCertificates({ limit: 50 }),
        getAchievements({ limit: 50 }),
        getInternships({ limit: 50 }),
        getCodingProfiles(),
        getStreak(),
      ]);

      if (profRes.status === 'fulfilled' && profRes.value?.data) {
        const pData =
          profRes.value.data?.data?.profile ||
          profRes.value.data?.profile ||
          profRes.value.data?.data ||
          profRes.value.data;
        const uData = profRes.value.data?.data?.user || profRes.value.data?.user || user;
        const bList = profRes.value.data?.data?.badges || profRes.value.data?.badges || [];
        setProfileUser(uData);
        setBadges(Array.isArray(bList) ? bList : []);
        if (pData) {
          setProfile(pData);
          setSettings({
            isPublic: pData.isPublic !== undefined ? pData.isPublic : true,
            showProjects: pData.showProjects !== undefined ? pData.showProjects : true,
            showCertificates:
              pData.showCertificates !== undefined ? pData.showCertificates : true,
            showAchievements:
              pData.showAchievements !== undefined ? pData.showAchievements : true,
            showCoding: pData.showCoding !== undefined ? pData.showCoding : true,
            showInternships:
              pData.showInternships !== undefined ? pData.showInternships : true,
            showResume: pData.showResume !== undefined ? pData.showResume : false,
          });
        }
      }

      if (projRes.status === 'fulfilled') {
        setProjects(projRes.value?.data?.data || projRes.value?.data || []);
      }
      if (skillRes.status === 'fulfilled') {
        setSkills(skillRes.value?.data?.data || skillRes.value?.data || []);
      }
      if (certRes.status === 'fulfilled') {
        setCertificates(certRes.value?.data?.data || certRes.value?.data || []);
      }
      if (achRes.status === 'fulfilled') {
        setAchievements(achRes.value?.data?.data || achRes.value?.data || []);
      }
      if (internRes.status === 'fulfilled') {
        setInternships(internRes.value?.data?.data || internRes.value?.data || []);
      }
      if (codeRes.status === 'fulfilled') {
        setCodingProfiles(codeRes.value?.data?.data || codeRes.value?.data || []);
      }
      if (streakRes.status === 'fulfilled') {
        setStreak(streakRes.value?.data?.data || streakRes.value?.data || null);
      }
    } catch {
      toast.error('Failed to load portfolio data.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveSettings = async () => {
    try {
      setSaving(true);
      await updateProfile(settings);
      await loadUser();
      toast.success('Portfolio visibility settings updated!');
    } catch {
      toast.error('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(portfolioUrl);
    toast.success('Public portfolio link copied to clipboard! 📋');
  };

  const assembledData = {
    user: profileUser || user || {},
    profile: { ...(profile || {}), ...settings },
    streak,
    projects: settings.showProjects ? projects.filter((p) => p.isPublic !== false) : [],
    certificates: settings.showCertificates
      ? certificates.filter((c) => c.isPublic !== false)
      : [],
    achievements: settings.showAchievements
      ? achievements.filter((a) => a.isPublic !== false)
      : [],
    internships: settings.showInternships
      ? internships.filter((i) => i.isPublic !== false)
      : [],
    codingProfiles: settings.showCoding ? codingProfiles : [],
    skills,
    badges,
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="page-header">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF6B00] block mb-1">
            DYNAMIC AUTO-GENERATED PORTFOLIO
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1814] tracking-tight">
            Your Live Portfolio
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Automatically built from your uploaded skills, projects, certificates, coding stats, and profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-[#EFEAE2] p-1 rounded-xl border border-[#E6DFD3] text-xs">
            <button
              type="button"
              onClick={() => setViewTab('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                viewTab === 'preview'
                  ? 'bg-[#171310] text-white shadow-sm'
                  : 'text-[#645D54] hover:text-[#1C1814]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Live Portfolio
            </button>
            <button
              type="button"
              onClick={() => setViewTab('settings')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                viewTab === 'settings'
                  ? 'bg-[#171310] text-white shadow-sm'
                  : 'text-[#645D54] hover:text-[#1C1814]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Share &amp; Privacy
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="btn-secondary !py-2.5 !px-4 !text-xs flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4 text-[#FF6B00]" />
            Copy Link
          </button>

          <a
            href={`/u/${user?.username || profileUser?.username}`}
            target="_blank"
            rel="noreferrer"
            className="btn-primary !py-2.5 !px-5 !text-xs flex items-center gap-1.5 shadow-none"
          >
            <ExternalLink className="w-4 h-4" />
            Open Fullscreen
          </a>
        </div>
      </div>

      {viewTab === 'preview' ? (
        loading ? (
          <div className="card p-12 text-center text-sm text-[#645D54] animate-pulse">
            Generating your live portfolio from MongoDB Atlas...
          </div>
        ) : (
          <div className="rounded-3xl overflow-hidden border border-[#E6DFD3] shadow-studio">
            <GeneratedPortfolio
              data={assembledData}
              isOwner
              embedded
              onOpenSettings={() => setViewTab('settings')}
            />
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Share Link Banner */}
          <div className="bg-[#F3FBF3] border border-[#D4F0DA] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#57C76F] uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4" />
                Your Verified Public Portfolio URL
              </span>
              <h3 className="text-xl font-bold text-[#1C1814] font-mono break-all">{portfolioUrl}</h3>
              <p className="text-xs text-[#6B7280]">
                Anyone opening this link or scanning your Profile QR sees your live generated portfolio.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="btn-green !py-3 !px-6 !text-xs flex items-center gap-2 self-start md:self-auto flex-shrink-0"
            >
              <Share2 className="w-4 h-4" />
              Share URL
            </button>
          </div>

          {/* Privacy & Section Controls */}
          <div className="card p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6DFD3]">
              <div>
                <h3 className="text-lg font-bold text-[#1C1814]">Section Visibility Controls</h3>
                <p className="text-xs text-[#6B7280]">
                  Control exactly which parts of your academic &amp; coding journey appear publicly.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={saving}
                className="btn-primary !py-2 !px-5 !text-xs shadow-none"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>

            <div className="divide-y divide-[#E6DFD3]">
              {[
                {
                  key: 'isPublic',
                  title: 'Master Public Portfolio',
                  desc: 'Make your generated portfolio accessible via your URL and QR code.',
                },
                {
                  key: 'showProjects',
                  title: 'Projects Section',
                  desc: 'Showcase your public projects with tech stack and live demo links.',
                },
                {
                  key: 'showCertificates',
                  title: 'Certificates Vault',
                  desc: 'Display your verified certifications and credentials.',
                },
                {
                  key: 'showAchievements',
                  title: 'Achievements & Hackathons',
                  desc: 'Show awards, coding competitions, and honors timeline.',
                },
                {
                  key: 'showCoding',
                  title: 'Coding Platform Stats',
                  desc: 'Display problem counts across LeetCode, GitHub, Codeforces & GeeksforGeeks.',
                },
                {
                  key: 'showInternships',
                  title: 'Internship Experience',
                  desc: 'Show professional internships and company roles.',
                },
                {
                  key: 'showResume',
                  title: 'Downloadable Resume Button',
                  desc: 'Show quick resume CTA inside your generated portfolio.',
                },
              ].map((item) => (
                <div key={item.key} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-[#1C1814]">{item.title}</h4>
                    <p className="text-xs text-[#6B7280] mt-0.5">{item.desc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggle(item.key)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings[item.key] ? 'bg-[#57C76F]' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings[item.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
