import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Copy,
  FileText,
  FolderOpen,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getResume, updateResume } from '../../services/resumeService';
import { getMyProfile } from '../../services/profileService';
import { getProjects } from '../../services/projectService';
import { getSkills } from '../../services/skillService';
import { getCertificates } from '../../services/certificateService';
import { getInternships } from '../../services/internshipService';
import {
  MobileErrorState,
  MobilePullToRefresh,
  MobileSkeletonCard,
} from '../components/MobileUI';

export default function MobileResumePage() {
  const { user, loadUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('edit'); // 'edit' | 'preview'

  const [personalInfo, setPersonalInfo] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
  });
  const [objective, setObjective] = useState('');
  const [technicalSkills, setTechnicalSkills] = useState('');
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [internships, setInternships] = useState([]);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      setError('');
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [resResult, profResult, projResult, skillResult, certResult, internResult] =
        await Promise.allSettled([
          getResume(),
          getMyProfile(),
          getProjects({ limit: 6 }),
          getSkills(),
          getCertificates({ limit: 6 }),
          getInternships({ limit: 6 }),
        ]);

      const resumeDoc =
        resResult.status === 'fulfilled'
          ? resResult.value?.data?.data || resResult.value?.data || {}
          : {};
      const profDoc =
        profResult.status === 'fulfilled'
          ? profResult.value?.data?.data?.profile ||
            profResult.value?.data?.profile ||
            profResult.value?.data?.data ||
            {}
          : {};

      const projList =
        projResult.status === 'fulfilled'
          ? projResult.value?.data?.data || projResult.value?.data || []
          : [];
      const skillList =
        skillResult.status === 'fulfilled'
          ? skillResult.value?.data?.data || skillResult.value?.data || []
          : [];
      const certList =
        certResult.status === 'fulfilled'
          ? certResult.value?.data?.data || certResult.value?.data || []
          : [];
      const internList =
        internResult.status === 'fulfilled'
          ? internResult.value?.data?.data || internResult.value?.data || []
          : [];

      const pi = resumeDoc.personalInfo || {};
      setPersonalInfo({
        name: pi.name || user?.name || '',
        email: pi.email || user?.email || '',
        phone: pi.phone || profDoc?.phone || '',
        location:
          pi.location ||
          profDoc?.location ||
          [profDoc?.city, profDoc?.state].filter(Boolean).join(', '),
        linkedin: pi.linkedin || profDoc?.socialLinks?.linkedin || '',
        github: pi.github || profDoc?.socialLinks?.github || '',
        portfolio: pi.portfolio || (user?.username ? `/u/${user.username}` : ''),
      });
      setObjective(resumeDoc.objective || profDoc?.bio || '');

      const docTech = Array.isArray(resumeDoc.skills?.technical)
        ? resumeDoc.skills.technical
        : [];
      const fallbackSkills = Array.isArray(skillList)
        ? skillList.map((s) => s.name || s.skillName).filter(Boolean)
        : [];
      setTechnicalSkills((docTech.length ? docTech : fallbackSkills).join(', '));

      setProjects(Array.isArray(projList) ? projList : []);
      setCertificates(Array.isArray(certList) ? certList : []);
      setInternships(Array.isArray(internList) ? internList : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load resume data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const techArr = technicalSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await updateResume({
        personalInfo,
        objective: objective.trim(),
        skills: { technical: techArr },
        projects: projects.slice(0, 4).map((p) => ({
          title: p.title,
          description: p.description,
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
          link: p.liveUrl || p.githubUrl || '',
        })),
        experience: internships.slice(0, 4).map((i) => ({
          company: i.company,
          role: i.role || i.position,
          duration: [i.startDate, i.endDate || 'Present'].filter(Boolean).join(' – '),
          description: i.description ? [i.description] : [],
        })),
        certifications: certificates.slice(0, 4).map((c) => ({
          name: c.title || c.name,
          issuer: c.issuer || c.organization,
          year: c.issueDate ? new Date(c.issueDate).getFullYear() : undefined,
        })),
      });
      toast.success('Resume synced to ACE!');
      await loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLatex = async () => {
    const safeName = personalInfo.name || user?.name || 'ACE Student';
    const safeEmail = personalInfo.email || user?.email || '';
    const tex = `\\documentclass[10pt,a4paper]{article}
\\usepackage[margin=0.6in]{geometry}
\\begin{document}
\\begin{center}
  {\\Huge \\textbf{${safeName}}} \\\\
  ${[personalInfo.location, safeEmail, personalInfo.phone].filter(Boolean).join(' $|$ ')}
\\end{center}
${objective ? `\\section*{Summary}\n${objective}\n` : ''}
${technicalSkills ? `\\section*{Technical Skills}\n${technicalSkills}\n` : ''}
\\end{document}`;
    try {
      await navigator.clipboard.writeText(tex);
      toast.success('LaTeX source copied!');
    } catch {
      toast.error('Clipboard permission unavailable.');
    }
  };

  return (
    <MobilePullToRefresh refreshing={refreshing} onRefresh={() => loadData(true)}>
      <div className="space-y-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#1B1B1B]">
              ATS Resume
            </h1>
            <p className="text-xs text-[#6B7280]">
              Synced from your ACE projects, skills &amp; credentials
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadData(true)}
            aria-label="Refresh resume"
            className="w-9 h-9 rounded-full bg-white border border-[#E6DFD3] flex items-center justify-center text-[#1B1B1B]"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white border border-[#EAE2D6]">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`h-10 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'edit' ? 'bg-[#1B1B1B] text-white' : 'text-[#5F584F]'
            }`}
          >
            Edit Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`h-10 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'preview' ? 'bg-[#FF6B00] text-white' : 'text-[#5F584F]'
            }`}
          >
            Resume Preview
          </button>
        </div>

        {error && <MobileErrorState message={error} onRetry={() => loadData(false)} />}

        {loading ? (
          <div className="space-y-3">
            <MobileSkeletonCard lines={4} />
            <MobileSkeletonCard lines={3} />
          </div>
        ) : activeTab === 'edit' ? (
          <form onSubmit={handleSave} className="space-y-4">
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8B8175]">
                Contact &amp; Links
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={personalInfo.name}
                    onChange={(e) => setPersonalInfo((p) => ({ ...p, name: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">Email</label>
                    <input
                      type="email"
                      value={personalInfo.email}
                      onChange={(e) => setPersonalInfo((p) => ({ ...p, email: e.target.value }))}
                      className="w-full h-11 px-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">Phone</label>
                    <input
                      type="tel"
                      value={personalInfo.phone}
                      onChange={(e) => setPersonalInfo((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91..."
                      className="w-full h-11 px-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A433B] mb-1">Location</label>
                  <input
                    type="text"
                    value={personalInfo.location}
                    onChange={(e) => setPersonalInfo((p) => ({ ...p, location: e.target.value }))}
                    placeholder="City, State"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">GitHub URL</label>
                    <input
                      type="text"
                      value={personalInfo.github}
                      onChange={(e) => setPersonalInfo((p) => ({ ...p, github: e.target.value }))}
                      placeholder="github.com/..."
                      className="w-full h-11 px-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A433B] mb-1">LinkedIn URL</label>
                    <input
                      type="text"
                      value={personalInfo.linkedin}
                      onChange={(e) => setPersonalInfo((p) => ({ ...p, linkedin: e.target.value }))}
                      placeholder="linkedin.com/in/..."
                      className="w-full h-11 px-3 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-3 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8B8175]">
                Summary &amp; Skills
              </h2>
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1">
                  Career Objective / Summary
                </label>
                <textarea
                  rows={3}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Write a concise 2–3 line objective highlighting your strengths..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A433B] mb-1">
                  Technical Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={technicalSkills}
                  onChange={(e) => setTechnicalSkills(e.target.value)}
                  placeholder="JavaScript, React, Node.js, MongoDB..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF8] border border-[#DFD6C9] text-sm"
                />
              </div>
            </section>

            {/* Synced Items Summary */}
            <section className="rounded-3xl bg-white border border-[#EAE2D6] p-4 space-y-2 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8B8175]">
                Auto-Linked Portfolio Records
              </h2>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5">
                  <FolderOpen className="w-4 h-4 text-[#FF6B00] mx-auto mb-1" />
                  <p className="text-sm font-extrabold">{projects.length}</p>
                  <p className="text-[10px] text-[#6B7280]">Projects</p>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5">
                  <Briefcase className="w-4 h-4 text-[#2E8F43] mx-auto mb-1" />
                  <p className="text-sm font-extrabold">{internships.length}</p>
                  <p className="text-[10px] text-[#6B7280]">Internships</p>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border border-[#EFEAE2] p-2.5">
                  <Award className="w-4 h-4 text-[#9F8566] mx-auto mb-1" />
                  <p className="text-sm font-extrabold">{certificates.length}</p>
                  <p className="text-[10px] text-[#6B7280]">Certs</p>
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 rounded-full bg-[#FF6B00] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Resume...' : 'Save & Sync Resume'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Live Document Preview */}
            <article className="rounded-3xl bg-white border border-[#DFD6C9] p-5 space-y-4 shadow-sm">
              <header className="border-b border-[#EFEAE2] pb-3 text-center">
                <h2 className="font-serif text-xl font-bold text-[#1B1B1B]">
                  {personalInfo.name || user?.name || 'ACE Student'}
                </h2>
                <p className="text-[11px] text-[#5F584F] mt-1 break-words">
                  {[personalInfo.email, personalInfo.phone, personalInfo.location]
                    .filter(Boolean)
                    .join(' · ') || 'Complete contact fields in Edit Details'}
                </p>
              </header>

              {objective && (
                <section>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566] mb-1">
                    Summary
                  </h3>
                  <p className="text-xs text-[#3A3530] leading-relaxed">{objective}</p>
                </section>
              )}

              {technicalSkills && (
                <section>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566] mb-1.5">
                    Technical Skills
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {technicalSkills
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                      .map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-0.5 rounded-full bg-[#FFFDF8] border border-[#E6DFD3] text-[11px] font-semibold text-[#1B1B1B]"
                        >
                          {skill}
                        </span>
                      ))}
                  </div>
                </section>
              )}

              {internships.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                    Experience &amp; Internships
                  </h3>
                  {internships.slice(0, 3).map((item) => (
                    <div key={item._id} className="text-xs">
                      <p className="font-bold text-[#1B1B1B]">
                        {item.role || item.position} — {item.company}
                      </p>
                      {item.description && (
                        <p className="text-[#5F584F] text-[11px] leading-snug mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {projects.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                    Projects
                  </h3>
                  {projects.slice(0, 3).map((p) => (
                    <div key={p._id} className="text-xs">
                      <p className="font-bold text-[#1B1B1B]">{p.title}</p>
                      {p.description && (
                        <p className="text-[#5F584F] text-[11px] leading-snug mt-0.5">
                          {p.description}
                        </p>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {certificates.length > 0 && (
                <section className="space-y-1">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
                    Certifications
                  </h3>
                  {certificates.slice(0, 4).map((c) => (
                    <p key={c._id} className="text-xs text-[#1B1B1B] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#57C76F] shrink-0" />
                      <span>
                        {c.title || c.name}
                        {c.issuer ? ` · ${c.issuer}` : ''}
                      </span>
                    </p>
                  ))}
                </section>
              )}
            </article>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyLatex}
                className="h-12 rounded-full bg-white border border-[#E6DFD3] text-[#1B1B1B] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                Copy LaTeX
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-12 rounded-full bg-[#1B1B1B] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </MobilePullToRefresh>
  );
}
