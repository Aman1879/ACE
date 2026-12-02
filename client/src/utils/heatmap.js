const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const toUtcDate = (input) => {
  if (!input) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    const [y, m, d] = input.slice(0, 10).split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const toDateKey = (utcDate) => utcDate.toISOString().split('T')[0];

const matchesTab = (activities, tab) => {
  if (!activities || activities.length === 0) return [];
  if (tab === 'All') return activities;

  const key = tab.toLowerCase();
  if (key === 'commits' || key === 'github') {
    return activities.filter((a) =>
      ['project', 'commit', 'github', 'pr'].some((token) => a.toLowerCase().includes(token))
    );
  }
  if (key === 'code' || key === 'leetcode' || key === 'cf contests') {
    return activities.filter((a) =>
      ['coding', 'solve', 'code', 'leetcode', 'codeforces', 'cf'].some((token) =>
        a.toLowerCase().includes(token)
      )
    );
  }
  if (key === 'study goals' || key === 'study') {
    return activities.filter((a) =>
      ['goal', 'study', 'note', 'project', 'coding'].some((token) => a.toLowerCase().includes(token))
    );
  }
  if (key === 'achievements' || key === 'marks') {
    return activities.filter((a) =>
      ['achievement', 'certificate', 'mark', 'badge'].some((token) =>
        a.toLowerCase().includes(token)
      )
    );
  }
  return activities;
};

/**
 * Builds a real-time contribution grid backed strictly by MongoDB Streak activityLog.
 * New accounts start in their login/creation month so only genuine active days appear green.
 */
export function buildActivityHeatmap({
  activityLog = [],
  createdAt = null,
  currentStreak = 0,
  tab = 'All',
  weeks = 48,
} = {}) {
  const todayUtc = toUtcDate();
  const todayKey = toDateKey(todayUtc);

  const activityMap = new Map();
  (Array.isArray(activityLog) ? activityLog : []).forEach((entry) => {
    if (!entry?.date) return;
    const dateKey = String(entry.date).slice(0, 10);
    const prev = activityMap.get(dateKey) || [];
    const next = Array.isArray(entry.activities) ? entry.activities : ['active'];
    activityMap.set(dateKey, Array.from(new Set([...prev, ...next])));
  });

  // Ensure an active logged-in Day 1 user never renders a blank today square if streak >= 1
  if (activityMap.size === 0 && currentStreak >= 1) {
    activityMap.set(todayKey, ['daily_login']);
  }

  // Anchor start month: use earliest recorded activity or account creation when within 12 months
  const sortedLogDates = Array.from(activityMap.keys()).sort();
  const anchorSource = createdAt || sortedLogDates[0] || todayUtc;
  const joinUtc = toUtcDate(anchorSource);
  const effectiveJoin = joinUtc > todayUtc ? todayUtc : joinUtc;

  const monthsElapsed =
    (todayUtc.getUTCFullYear() - effectiveJoin.getUTCFullYear()) * 12 +
    (todayUtc.getUTCMonth() - effectiveJoin.getUTCMonth());

  let startSunday;
  let monthHeaders;

  if (monthsElapsed >= 0 && monthsElapsed < 11) {
    // Start cleanly from the student's joining/first-login month (e.g., Dec -> Jan ... -> Nov)
    const joinMonthStart = new Date(
      Date.UTC(effectiveJoin.getUTCFullYear(), effectiveJoin.getUTCMonth(), 1)
    );
    startSunday = new Date(joinMonthStart);
    startSunday.setUTCDate(joinMonthStart.getUTCDate() - joinMonthStart.getUTCDay());

    monthHeaders = Array.from({ length: 12 }, (_, idx) => {
      const m = (joinMonthStart.getUTCMonth() + idx) % 12;
      return MONTH_NAMES[m];
    });
  } else {
    // Trailing 12 months ending on today's month
    const endSaturday = new Date(todayUtc);
    endSaturday.setUTCDate(todayUtc.getUTCDate() + (6 - todayUtc.getUTCDay()));
    startSunday = new Date(endSaturday);
    startSunday.setUTCDate(endSaturday.getUTCDate() - (weeks * 7 - 1));

    const startMonthIdx = (todayUtc.getUTCMonth() + 1) % 12;
    monthHeaders = Array.from({ length: 12 }, (_, idx) => MONTH_NAMES[(startMonthIdx + idx) % 12]);
  }

  const cells = [];
  let activeDaysInTab = 0;

  for (let i = 0; i < weeks * 7; i++) {
    const cellDate = new Date(startSunday);
    cellDate.setUTCDate(startSunday.getUTCDate() + i);
    const dateKey = toDateKey(cellDate);
    const isFuture = cellDate > todayUtc;

    const rawActivities = activityMap.get(dateKey) || [];
    const filtered = isFuture ? [] : matchesTab(rawActivities, tab);

    let intensity = 0;
    if (filtered.length === 1) intensity = 2; // Crisp Day-1 green highlight
    else if (filtered.length === 2) intensity = 3;
    else if (filtered.length >= 3) intensity = 4;

    if (intensity > 0) activeDaysInTab += 1;

    const activityText =
      filtered.length > 0
        ? filtered.map((a) => a.replace(/_/g, ' ')).join(', ')
        : isFuture
        ? 'Upcoming date'
        : 'No recorded activity';

    cells.push({
      date: dateKey,
      isToday: dateKey === todayKey,
      isFuture,
      intensity,
      count: filtered.length,
      title: `${dateKey}${dateKey === todayKey ? ' (Today)' : ''} · ${activityText}`,
    });
  }

  return {
    monthHeaders,
    cells,
    activeDaysInTab,
    todayKey,
  };
}
