import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Crown,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getSchoolCheatsheets } from '../../services/schoolService';
import { normalizeClassNumber } from '../../data/schoolQuestionBank';
import { useAuth } from '../../context/AuthContext';

export default function SchoolCheatsheetsPage() {
  const { user } = useAuth();
  const [classNumber, setClassNumber] = useState(() =>
    normalizeClassNumber(user?.profile?.grade || user?.grade || '3')
  );
  const [isLocked, setIsLocked] = useState(true);
  const [subscription, setSubscription] = useState({ plan: 'free', isPremium: false });
  const [previewTitles, setPreviewTitles] = useState([]);
  const [cheatsheets, setCheatsheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    getSchoolCheatsheets()
      .then((res) => {
        const d = res?.data?.data || {};
        if (d.classNumber) setClassNumber(d.classNumber);
        setIsLocked(Boolean(d.isLocked));
        setSubscription(d.subscription || { plan: 'free', isPremium: false });
        setPreviewTitles(d.previewTitles || []);
        setCheatsheets(d.cheatsheets || []);
      })
      .catch(() => toast.error('Could not load cheatsheets'))
      .finally(() => setLoading(false));
  }, []);

  const handleCopySheet = (sheet) => {
    const text = sheet.items
      .map((it) => `${it.label}: ${it.formula}\nTip: ${it.tip}`)
      .join('\n\n');
    navigator.clipboard.writeText(`${sheet.title}\n\n${text}`);
    setCopiedId(sheet.id);
    toast.success('Cheatsheet copied to clipboard!');
    setTimeout(() => setCopiedId(''), 1800);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-16 text-center text-xs text-[#8E857B]">
        Loading Class {classNumber} Study Cheatsheets...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9F8566]">
            ACE Premium Study Vault · Class {classNumber}
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#171310] mt-0.5">
            Class {classNumber} Revision Cheatsheets
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655B] mt-1">
            Last-minute formulas, definitions, grammar tables &amp; NCERT concepts tailored for
            Class {classNumber}.
          </p>
        </div>

        {!isLocked && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3FBF3] border border-[#57C76F]/40 text-xs font-bold text-[#2E8F43]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Unlocked ({subscription.plan?.toUpperCase()})</span>
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#171310] text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        )}
      </div>

      {isLocked ? (
        <div className="bg-white rounded-3xl border border-[#E6DFD3] p-8 shadow-card text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#FFF1E6] border border-[#FFD9B3] text-[#FF6B00] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div className="max-w-lg mx-auto space-y-2">
            <h2 className="font-serif text-2xl font-bold text-[#171310]">
              Unlock Class {classNumber} Cheatsheets with ACE Premium
            </h2>
            <p className="text-xs sm:text-sm text-[#6E655B]">
              Subscribe to Monthly or Yearly ACE Premium to immediately access all formula sheets,
              science laws, and exam revision cards for Class {classNumber}.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
            {previewTitles.map((title) => (
              <div
                key={title}
                className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center justify-between gap-2 opacity-75"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#9F8566] shrink-0" />
                  <span className="text-xs font-bold text-[#171310] truncate">{title}</span>
                </div>
                <Lock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              </div>
            ))}
          </div>

          <Link
            to="/dashboard/premium"
            className="btn-primary inline-flex items-center gap-2 !py-3 !px-7 text-xs shadow-orange"
          >
            <Crown className="w-4 h-4" />
            <span>Subscribe to ACE Premium</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {cheatsheets.map((sheet) => (
            <div
              key={sheet.id}
              className="bg-white rounded-3xl border border-[#E6DFD3] p-6 shadow-card space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EFE9DF]">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                    {sheet.subject}
                  </span>
                  <h2 className="font-serif text-xl font-bold text-[#171310]">{sheet.title}</h2>
                  <p className="text-xs text-[#6E655B] mt-0.5">{sheet.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopySheet(sheet)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#E6DFD3] text-xs font-bold text-[#171310] cursor-pointer"
                >
                  {copiedId === sheet.id ? (
                    <Check className="w-3.5 h-3.5 text-[#57C76F]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#9F8566]" />
                  )}
                  <span>{copiedId === sheet.id ? 'Copied' : 'Copy Notes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {sheet.items.map((item) => (
                  <div
                    key={item.label}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] space-y-1.5"
                  >
                    <p className="text-xs font-extrabold text-[#8A6E4E] uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>{item.label}</span>
                    </p>
                    <p className="text-sm font-mono font-bold text-[#171310] bg-white px-3 py-2 rounded-xl border border-[#E6DFD3]">
                      {item.formula}
                    </p>
                    <p className="text-xs text-[#5C544B] leading-relaxed">{item.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
