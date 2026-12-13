import React, { useCallback, useEffect, useState } from 'react';
import { Award, Coins, Edit2, Plus, Sliders, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  adjustStudentRewards,
  createAdminBadge,
  createAdminRewardRule,
  deleteAdminBadge,
  deleteAdminRewardRule,
  getAdminBadges,
  getAdminRewardRules,
  getRewardTransactions,
  searchStudentsLite,
  updateAdminBadge,
  updateAdminRewardRule,
} from '../../services/adminService';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

export default function AdminRewardRules() {
  const [tab, setTab] = useState('adjust'); // 'adjust' | 'rules' | 'badges'
  const [rules, setRules] = useState([]);
  const [badges, setBadges] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);

  // Manual adjustment state
  const [studentQuery, setStudentQuery] = useState('');
  const [studentMatches, setStudentMatches] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [coinDelta, setCoinDelta] = useState(50);
  const [xpDelta, setXpDelta] = useState(0);
  const [reason, setReason] = useState('');
  const [notifyStudent, setNotifyStudent] = useState(true);

  // Rule modal
  const [ruleModal, setRuleModal] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    activityType: '',
    description: '',
    xpAmount: 0,
    tokenAmount: 0,
    isActive: true,
  });

  // Badge modal
  const [badgeModal, setBadgeModal] = useState(null);
  const [badgeForm, setBadgeForm] = useState({
    name: '',
    slug: '',
    description: '',
    icon: '🏅',
    category: 'special',
    rarity: 'Common',
    tokenReward: 10,
    xpReward: 25,
    isActive: true,
  });

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [rulesRes, badgesRes, ledgerRes] = await Promise.all([
        getAdminRewardRules(),
        getAdminBadges(),
        getRewardTransactions({ limit: 25 }),
      ]);
      setRules(rulesRes.data?.data || []);
      setBadges(badgesRes.data?.data || []);
      setLedger(ledgerRes.data?.data || []);
    } catch {
      toast.error('Failed to load rewards data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!studentQuery.trim()) {
      setStudentMatches([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchStudentsLite(studentQuery.trim());
        setStudentMatches(res.data?.data || []);
      } catch {
        // ignore autocomplete glitch
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [studentQuery]);

  const handleManualAdjust = async (e) => {
    e.preventDefault();
    if (!selectedStudent?._id) {
      toast.error('Select a student from search results first.');
      return;
    }
    try {
      setBusy(true);
      await adjustStudentRewards({
        userId: selectedStudent._id,
        coinDelta: Number(coinDelta),
        xpDelta: Number(xpDelta),
        reason,
        notifyStudent,
      });
      toast.success(`Adjusted balance for ${selectedStudent.name}`);
      setReason('');
      setCoinDelta(0);
      setXpDelta(0);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to adjust balance');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      if (ruleModal === 'new') {
        await createAdminRewardRule(ruleForm);
        toast.success('Reward rule created');
      } else {
        await updateAdminRewardRule(ruleModal._id, ruleForm);
        toast.success('Reward rule updated');
      }
      setRuleModal(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save rule');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBadge = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      if (badgeModal === 'new') {
        await createAdminBadge(badgeForm);
        toast.success('Badge created');
      } else {
        await updateAdminBadge(badgeModal._id, badgeForm);
        toast.success('Badge updated');
      }
      setBadgeModal(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save badge');
    } finally {
      setBusy(false);
    }
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    try {
      setBusy(true);
      if (confirmDelete.type === 'rule') await deleteAdminRewardRule(confirmDelete.id);
      else if (confirmDelete.type === 'badge') await deleteAdminBadge(confirmDelete.id);
      toast.success('Deleted');
      setConfirmDelete(null);
      loadData();
    } catch {
      toast.error('Delete failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B1B1B]">
          ACE Rewards, Coins &amp; Badges
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
          Issue audited manual ACE Coin/XP adjustments, configure XP/streak reward rules, and manage achievement badges.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E6DFD3] pb-3">
        {[
          { id: 'adjust', label: 'Manual Coin Adjust & Ledger', icon: Coins },
          { id: 'rules', label: 'XP & Coin Reward Rules', icon: Sliders },
          { id: 'badges', label: 'Badges & Milestones', icon: Award },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 ${
                tab === t.id
                  ? 'bg-[#FF6B00] text-white'
                  : 'bg-white border border-[#E6DFD3] text-[#1B1B1B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: MANUAL ADJUSTMENT & AUDIT LEDGER ──────────────────────────── */}
      {tab === 'adjust' && (
        <div className="space-y-5">
          <form
            onSubmit={handleManualAdjust}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4 shadow-sm"
          >
            <h3 className="text-sm font-bold text-[#1B1B1B]">
              Issue Audited Coin / XP Adjustment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <label className="label text-xs">Find Student (Name, Email, or ACE ID)</label>
                <input
                  type="text"
                  value={selectedStudent ? `${selectedStudent.name} (${selectedStudent.email})` : studentQuery}
                  onChange={(e) => {
                    setSelectedStudent(null);
                    setStudentQuery(e.target.value);
                  }}
                  placeholder="Type name, email, or ACE ID..."
                  className="input-field"
                />
                {studentMatches.length > 0 && !selectedStudent && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#E6DFD3] rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {studentMatches.map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => {
                          setSelectedStudent(m);
                          setStudentMatches([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FFFDF8] border-b border-[#EFEAE2] last:border-b-0"
                      >
                        <span className="font-bold text-[#1B1B1B]">{m.name}</span>{' '}
                        <span className="text-[#6B7280]">({m.email})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="label text-xs">Mandatory Audit Reason</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Weekly Quiz Top 3 Winner"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label text-xs">Coin Delta (+ Credit / - Debit)</label>
                <input
                  type="number"
                  value={coinDelta}
                  onChange={(e) => setCoinDelta(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label text-xs">XP Delta (+ / -)</label>
                <input
                  type="number"
                  value={xpDelta}
                  onChange={(e) => setXpDelta(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={notifyStudent}
                  onChange={(e) => setNotifyStudent(e.target.checked)}
                />
                Send notification to student inbox
              </label>
              <button
                type="submit"
                disabled={busy || !selectedStudent}
                className="px-5 py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold disabled:opacity-50"
              >
                {busy ? 'Applying...' : 'Record & Apply Adjustment'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-[#EFEAE2]">
              <h3 className="text-sm font-bold text-[#1B1B1B]">Recent Coin Ledger</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
                  <tr>
                    <th className="p-3.5">Student</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Reason &amp; Admin</th>
                    <th className="p-3.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {ledger.map((tx) => (
                    <tr key={tx._id}>
                      <td className="p-3.5">
                        <div className="font-bold text-[#1B1B1B]">{tx.user?.name || 'Student'}</div>
                        <div className="text-[10px] text-[#6B7280]">{tx.user?.email}</div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            tx.type === 'admin_credit' || tx.type === 'earned'
                              ? 'bg-[#EEFBF1] text-[#2E8F43]'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-[#FF6B00]">
                        {tx.type === 'spent' || tx.type === 'admin_debit' ? '-' : '+'}
                        {tx.amount}
                      </td>
                      <td className="p-3.5">
                        <div className="text-[#1B1B1B] font-medium">{tx.reason}</div>
                        {tx.adminId?.email && (
                          <div className="text-[10px] text-[#6B7280]">By: {tx.adminId.email}</div>
                        )}
                      </td>
                      <td className="p-3.5 text-[#6B7280]">{formatDate(tx.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: REWARD RULES ──────────────────────────────────────────────── */}
      {tab === 'rules' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setRuleModal('new');
                setRuleForm({ activityType: '', description: '', xpAmount: 20, tokenAmount: 5, isActive: true });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              Add Reward Rule
            </button>
          </div>

          <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FFFDF8] border-b border-[#E6DFD3] text-[#6B7280] uppercase font-bold">
                  <tr>
                    <th className="p-3.5">Activity Key</th>
                    <th className="p-3.5">Description</th>
                    <th className="p-3.5">XP</th>
                    <th className="p-3.5">Coins</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {loading ? (
                    <tr><td colSpan={6} className="p-8 text-center">Loading rules...</td></tr>
                  ) : (
                    rules.map((r) => (
                      <tr key={r._id}>
                        <td className="p-3.5 font-mono font-bold text-[#1B1B1B]">{r.activityType}</td>
                        <td className="p-3.5 text-[#5F584F]">{r.description}</td>
                        <td className="p-3.5 font-bold text-[#57C76F]">+{r.xpAmount}</td>
                        <td className="p-3.5 font-bold text-[#FF6B00]">+{r.tokenAmount}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.isActive ? 'bg-[#EEFBF1] text-[#2E8F43]' : 'bg-gray-100 text-gray-500'}`}>
                            {r.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRuleModal(r);
                              setRuleForm({
                                activityType: r.activityType,
                                description: r.description || '',
                                xpAmount: r.xpAmount || 0,
                                tokenAmount: r.tokenAmount || 0,
                                isActive: r.isActive !== false,
                              });
                            }}
                            className="p-1.5 rounded-lg border border-[#E6DFD3]"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ type: 'rule', id: r._id, label: r.activityType })}
                            className="p-1.5 rounded-lg border border-[#E6DFD3] text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: BADGES ────────────────────────────────────────────────────── */}
      {tab === 'badges' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setBadgeModal('new');
                setBadgeForm({
                  name: '',
                  slug: '',
                  description: '',
                  icon: '🏅',
                  category: 'special',
                  rarity: 'Common',
                  tokenReward: 10,
                  xpReward: 25,
                  isActive: true,
                });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              Create Badge
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {badges.map((b) => (
              <div key={b._id} className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{b.icon || '🏅'}</span>
                    <div>
                      <h4 className="text-sm font-bold text-[#1B1B1B]">{b.name}</h4>
                      <span className="text-[10px] font-bold uppercase text-[#6B7280]">
                        {b.rarity} · {b.category}
                      </span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.isActive ? 'bg-[#EEFBF1] text-[#2E8F43]' : 'bg-gray-100 text-gray-500'}`}>
                    {b.isActive ? 'Active' : 'Off'}
                  </span>
                </div>
                <p className="text-xs text-[#5F584F]">{b.description}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#EFEAE2] text-xs font-bold">
                  <span className="text-[#FF6B00]">+{b.tokenReward} Coins · +{b.xpReward} XP</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setBadgeModal(b);
                        setBadgeForm({
                          name: b.name,
                          slug: b.slug,
                          description: b.description || '',
                          icon: b.icon || '🏅',
                          category: b.category || 'special',
                          rarity: b.rarity || 'Common',
                          tokenReward: b.tokenReward || 0,
                          xpReward: b.xpReward || 0,
                          isActive: b.isActive !== false,
                        });
                      }}
                      className="p-1.5 rounded-lg border border-[#E6DFD3]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: 'badge', id: b._id, label: b.name })}
                      className="p-1.5 rounded-lg border border-[#E6DFD3] text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal
        isOpen={!!ruleModal}
        onClose={() => setRuleModal(null)}
        title={ruleModal === 'new' ? 'Create Reward Rule' : 'Configure Reward Rule'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRule} className="space-y-3">
          <div>
            <label className="label text-xs">Activity Key</label>
            <input
              type="text"
              required
              disabled={ruleModal !== 'new'}
              value={ruleForm.activityType}
              onChange={(e) => setRuleForm({ ...ruleForm, activityType: e.target.value })}
              className="input-field font-mono text-xs"
            />
          </div>
          <div>
            <label className="label text-xs">Description</label>
            <input
              type="text"
              required
              value={ruleForm.description}
              onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">XP Amount</label>
              <input
                type="number"
                min={0}
                value={ruleForm.xpAmount}
                onChange={(e) => setRuleForm({ ...ruleForm, xpAmount: Number(e.target.value) })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label text-xs">Coin Amount</label>
              <input
                type="number"
                min={0}
                value={ruleForm.tokenAmount}
                onChange={(e) => setRuleForm({ ...ruleForm, tokenAmount: Number(e.target.value) })}
                className="input-field"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={ruleForm.isActive}
              onChange={(e) => setRuleForm({ ...ruleForm, isActive: e.target.checked })}
            />
            Rule Active
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRuleModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">Save Rule</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!badgeModal}
        onClose={() => setBadgeModal(null)}
        title={badgeModal === 'new' ? 'Create Badge' : 'Edit Badge'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveBadge} className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="label text-xs">Badge Name</label>
              <input type="text" required value={badgeForm.name} onChange={(e) => setBadgeForm({ ...badgeForm, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label text-xs">Icon Emoji</label>
              <input type="text" value={badgeForm.icon} onChange={(e) => setBadgeForm({ ...badgeForm, icon: e.target.value })} className="input-field text-center" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Category</label>
              <select className="input-field" value={badgeForm.category} onChange={(e) => setBadgeForm({ ...badgeForm, category: e.target.value })}>
                <option value="streak">Streak</option>
                <option value="projects">Projects</option>
                <option value="certificates">Certificates</option>
                <option value="achievements">Achievements</option>
                <option value="goals">Goals</option>
                <option value="special">Special</option>
                <option value="platform">Platform</option>
              </select>
            </div>
            <div>
              <label className="label text-xs">Rarity</label>
              <select className="input-field" value={badgeForm.rarity} onChange={(e) => setBadgeForm({ ...badgeForm, rarity: e.target.value })}>
                <option value="Common">Common</option>
                <option value="Rare">Rare</option>
                <option value="Epic">Epic</option>
                <option value="Legendary">Legendary</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label text-xs">Description</label>
            <textarea rows={2} value={badgeForm.description} onChange={(e) => setBadgeForm({ ...badgeForm, description: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Coin Bonus</label>
              <input type="number" min={0} value={badgeForm.tokenReward} onChange={(e) => setBadgeForm({ ...badgeForm, tokenReward: Number(e.target.value) })} className="input-field" />
            </div>
            <div>
              <label className="label text-xs">XP Bonus</label>
              <input type="number" min={0} value={badgeForm.xpReward} onChange={(e) => setBadgeForm({ ...badgeForm, xpReward: Number(e.target.value) })} className="input-field" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={badgeForm.isActive} onChange={(e) => setBadgeForm({ ...badgeForm, isActive: e.target.checked })} />
            Badge Active
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBadgeModal(null)} className="btn-secondary !py-2 !px-4 !text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold">Save Badge</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={executeDelete}
        title="Confirm Deletion"
        message={`Delete "${confirmDelete?.label || ''}"?`}
        confirmText="Delete"
        loading={busy}
      />
    </div>
  );
}
