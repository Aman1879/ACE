const User = require('../models/User');
const Profile = require('../models/Profile');
const Streak = require('../models/Streak');
const { ensureUserAceId } = require('./aceIdGenerator');
const { generateSlug } = require('./slugGenerator');

/**
 * Bootstrap exactly one initial Super Admin from environment variables.
 * Never embeds hardcoded passwords in source code.
 */
exports.seedSuperAdmin = async () => {
  const email = String(process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.SUPER_ADMIN_PASSWORD || '');
  const name = String(process.env.SUPER_ADMIN_NAME || 'ACE Super Admin').trim() || 'ACE Super Admin';

  const existingSuperAdmin = await User.findOne({ role: 'super_admin' });
  if (existingSuperAdmin) {
    return existingSuperAdmin;
  }

  if (!email || !password) {
    console.warn(
      'ℹ️  Super Admin bootstrap skipped: set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in environment variables to create the initial Super Admin account.'
    );
    return null;
  }

  if (password.length < 8) {
    console.error('❌ Super Admin bootstrap failed: SUPER_ADMIN_PASSWORD must be at least 8 characters long.');
    return null;
  }

  const existingByEmail = await User.findOne({ email }).select('+password');
  if (existingByEmail) {
    if (existingByEmail.role === 'student') {
      console.error(
        `❌ Super Admin bootstrap refused: email (${email}) belongs to an existing student account. Use a dedicated Super Admin email.`
      );
      return null;
    }
    const matchesConfiguredPassword = await existingByEmail.comparePassword(password);
    if (!matchesConfiguredPassword) {
      console.error(
        `❌ Super Admin bootstrap refused: existing account (${email}) does not match SUPER_ADMIN_PASSWORD.`
      );
      return null;
    }
    existingByEmail.role = 'super_admin';
    existingByEmail.isActive = true;
    existingByEmail.isBlocked = false;
    existingByEmail.isDeleted = false;
    existingByEmail.emailVerified = true;
    await existingByEmail.save({ validateBeforeSave: false });
    console.log(`   ✅ Promoted existing verified admin account (${email}) as Super Admin`);
    return existingByEmail;
  }

  const username = (await generateSlug(name, User)) || `ace-super-admin-${Date.now().toString(36)}`;

  const superAdmin = await User.create({
    name,
    email,
    password,
    role: 'super_admin',
    studentType: 'college',
    username,
    emailVerified: true,
    isActive: true,
    isBlocked: false,
    isDeleted: false,
    profileCompleted: true,
    profileCompletionPercent: 100,
  });

  await Profile.findOneAndUpdate(
    { user: superAdmin._id },
    { user: superAdmin._id, studentType: 'college', isPublic: false },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await Streak.findOneAndUpdate(
    { user: superAdmin._id },
    { user: superAdmin._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await ensureUserAceId(superAdmin);

  console.log(`   ✅ Initial Super Admin account bootstrapped for ${email}`);
  return superAdmin;
};
