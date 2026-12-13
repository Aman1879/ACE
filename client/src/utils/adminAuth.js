export const ADMIN_ROLES = ['admin', 'super_admin'];

export function isAdminRole(role) {
  return ADMIN_ROLES.includes(String(role || '').toLowerCase());
}

export function isSuperAdmin(user) {
  return String(user?.role || '').toLowerCase() === 'super_admin';
}

export function getAuthenticatedHomePath(user, { justRegistered = false } = {}) {
  if (isSuperAdmin(user)) {
    return '/admin';
  }
  const isSchoolUser = String(user?.studentType || user?.profile?.studentType || '')
    .toLowerCase()
    .includes('school');
  if (isSchoolUser) {
    return '/dashboard/school-practice?mode=problems';
  }
  if (justRegistered) {
    return '/onboarding';
  }
  return '/dashboard';
}
