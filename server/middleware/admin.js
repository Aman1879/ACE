const ADMIN_ROLES = ['admin', 'super_admin'];

exports.ADMIN_ROLES = ADMIN_ROLES;

/**
 * Helper to verify whether a role string represents any administrative tier.
 */
exports.isAdminRole = (role) => ADMIN_ROLES.includes(String(role || '').toLowerCase());

/**
 * adminOnly – must be used AFTER the protect middleware.
 * Checks that req.user.role is 'admin' or 'super_admin'.
 */
exports.adminOnly = (req, res, next) => {
  if (!req.user || !exports.isAdminRole(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied – admin privileges required',
    });
  }
  next();
};

/**
 * superAdminOnly – must be used AFTER the protect middleware.
 * Restricts privileged governance & destructive endpoints to 'super_admin' only.
 */
exports.superAdminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied – Super Admin privileges required',
    });
  }
  next();
};
