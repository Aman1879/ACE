require('dotenv').config();
const mongoose    = require('mongoose');
const bcrypt      = require('bcryptjs');
const connectDB   = require('../config/db');

const User          = require('../models/User');
const Profile       = require('../models/Profile');
const Streak        = require('../models/Streak');
const RewardRule    = require('../models/RewardRule');
const Badge         = require('../models/Badge');
const StoreProduct  = require('../models/StoreProduct');

// ─── Default Reward Rules ────────────────────────────────────────────────────
const defaultRewardRules = [
  { activityType: 'welcome',             description: 'Welcome bonus for joining ACE',          xpAmount: 50,  tokenAmount: 20 },
  { activityType: 'add_project',         description: 'Added a new project',                    xpAmount: 30,  tokenAmount: 10 },
  { activityType: 'add_certificate',     description: 'Added a new certificate',                xpAmount: 25,  tokenAmount: 8  },
  { activityType: 'add_achievement',     description: 'Added a new achievement',                xpAmount: 20,  tokenAmount: 5  },
  { activityType: 'add_coding_profile',  description: 'Linked a coding platform profile',       xpAmount: 15,  tokenAmount: 5  },
  { activityType: 'complete_goal',       description: 'Completed a goal',                       xpAmount: 40,  tokenAmount: 15 },
  { activityType: 'complete_profile',    description: 'Completed your profile (first time)',    xpAmount: 100, tokenAmount: 50 },
  { activityType: 'add_internship',      description: 'Added an internship experience',         xpAmount: 20,  tokenAmount: 5  },
  { activityType: 'daily_streak',        description: 'Daily activity streak bonus',            xpAmount: 10,  tokenAmount: 2  },
  { activityType: 'streak_7',            description: '7-day streak milestone',                 xpAmount: 50,  tokenAmount: 20 },
  { activityType: 'streak_30',           description: '30-day streak milestone',                xpAmount: 200, tokenAmount: 80 },
  { activityType: 'update_resume',       description: 'Updated resume',                        xpAmount: 10,  tokenAmount: 3  },
  { activityType: 'badge_unlock',        description: 'Badge unlocked',                        xpAmount: 0,   tokenAmount: 0  },
];

// ─── Default Badges ──────────────────────────────────────────────────────────
const defaultBadges = [
  {
    slug: 'first-step',   name: 'First Step',    description: 'Welcome to ACE Genesis Kit!',
    icon: '👣', category: 'special',  condition: { type: 'xp_threshold', value: 1 },
    rarity: 'Common', tokenReward: 5, xpReward: 10,
  },
  {
    slug: 'coding-pioneer', name: 'Coding Pioneer', description: 'Connected official LeetCode or GitHub account',
    icon: '💻', category: 'special', condition: { type: 'coding_profile_count', value: 1 },
    rarity: 'Common', tokenReward: 15, xpReward: 30,
  },
  {
    slug: 'algorithm-ace', name: 'Algorithm Ace', description: 'Solved 25+ verified coding problems',
    icon: '⚡', category: 'special', condition: { type: 'coding_solves', value: 25 },
    rarity: 'Rare', tokenReward: 30, xpReward: 60,
  },
  {
    slug: 'project-starter', name: 'Project Starter', description: 'Added your first project',
    icon: '🚀', category: 'projects', condition: { type: 'project_count', value: 1 },
    rarity: 'Common', tokenReward: 10, xpReward: 20,
  },
  {
    slug: 'project-builder', name: 'Project Builder', description: 'Added 5 projects',
    icon: '🏗️', category: 'projects', condition: { type: 'project_count', value: 5 },
    rarity: 'Rare', tokenReward: 25, xpReward: 50,
  },
  {
    slug: 'certified', name: 'Certified', description: 'Earned your first certificate',
    icon: '📜', category: 'certificates', condition: { type: 'certificate_count', value: 1 },
    rarity: 'Common', tokenReward: 10, xpReward: 20,
  },
  {
    slug: '3-day-streak', name: '3-Day Streak', description: 'Maintained a 3-day streak',
    icon: '🔥', category: 'streak', condition: { type: 'streak_days', value: 3 },
    rarity: 'Common', tokenReward: 5, xpReward: 15,
  },
  {
    slug: '7-day-champion', name: '7-Day Champion', description: 'Maintained a 7-day streak',
    icon: '⚡', category: 'streak', condition: { type: 'streak_days', value: 7 },
    rarity: 'Rare', tokenReward: 20, xpReward: 50,
  },
  {
    slug: '30-day-champion', name: '30-Day Champion', description: 'Maintained a 30-day streak',
    icon: '🏆', category: 'streak', condition: { type: 'streak_days', value: 30 },
    rarity: 'Epic', tokenReward: 80, xpReward: 200,
  },
  {
    slug: '100-day-legend', name: '100-Day Legend', description: 'Maintained a 100-day streak',
    icon: '👑', category: 'streak', condition: { type: 'streak_days', value: 100 },
    rarity: 'Legendary', tokenReward: 300, xpReward: 500,
  },
  {
    slug: 'goal-getter', name: 'Goal Getter', description: 'Completed your first goal',
    icon: '✅', category: 'goals', condition: { type: 'goal_count', value: 1 },
    rarity: 'Common', tokenReward: 10, xpReward: 20,
  },
  {
    slug: 'level-5', name: 'Explorer', description: 'Reached Level 5',
    icon: '🌟', category: 'platform', condition: { type: 'level_reached', value: 5 },
    rarity: 'Rare', tokenReward: 30, xpReward: 0,
  },
  {
    slug: 'ace-pro-member', name: 'ACE Pro', description: 'Exclusive ACE Pro badge redeemed with ACE Coins',
    icon: '👑', category: 'special', condition: { type: 'store_pro_badge', value: 1 },
    rarity: 'Epic', tokenReward: 0, xpReward: 50,
  },
];

// ─── Default Store Products ──────────────────────────────────────────────────
const defaultProducts = [
  {
    name:        'ACE Official White T-Shirt',
    description: '240 GSM organic chalk-white cotton crewneck featuring the signature obsidian-gold ACE chest emblem.',
    category:    'Physical',
    image:       '/store/ace-white-tshirt.webp',
    tokenPrice:  1000,
    stock:       75,
    details:     'Heavyweight combed cotton tee with reinforced collar ribbing and woven hem tag. Ships to your saved address.',
    tags:        ['tshirt', 'apparel', 'physical', 'merch'],
    isFeatured:  true,
  },
  {
    name:        'ACE Black Studio Hoodie',
    description: '420 GSM matte obsidian fleece hoodie with brushed champagne-gold ACE monogram embroidery.',
    category:    'Physical',
    image:       '/store/ace-black-hoodie.webp',
    tokenPrice:  1800,
    stock:       50,
    details:     'Heavyweight double-lined hood, bronze drawstring aglets, and structured silhouette.',
    tags:        ['hoodie', 'apparel', 'physical', 'merch'],
    isFeatured:  true,
  },
  {
    name:        'ACE Insulated Studio Bottle',
    description: '750ml matte dark-espresso steel vacuum flask with brushed bronze cap ring and etched ACE seal.',
    category:    'Physical',
    image:       '/store/ace-bottle.webp',
    tokenPrice:  850,
    stock:       60,
    details:     'Double-wall copper-lined stainless steel keeps drinks cold 24h or hot 12h.',
    tags:        ['bottle', 'flask', 'physical', 'desk'],
    isFeatured:  true,
  },
  {
    name:        'ACE Architect Diary',
    description: 'A5 espresso pebble-grain leather hardcover studio diary foil-stamped in warm antique gold.',
    category:    'Physical',
    image:       '/store/ace-diary.webp',
    tokenPrice:  650,
    stock:       80,
    details:     '192 cream fountain-pen friendly pages, satin bookmark ribbon, and bronze elastic band.',
    tags:        ['diary', 'notebook', 'stationery', 'physical'],
    isFeatured:  true,
  },
  {
    name:        'ACE Architect Cap',
    description: 'Structured matte espresso-black cotton twill cap with brushed champagne-gold ACE embroidery.',
    category:    'Physical',
    image:       '/store/ace-cap.jpg',
    tokenPrice:  450,
    stock:       100,
    details:     'Adjustable strap-back cotton twill cap with high-density antique-gold ACE crest monogram.',
    tags:        ['cap', 'apparel', 'physical', 'merch'],
    isFeatured:  true,
  },
  {
    name:        'ACE Explorer Backpack',
    description: 'Obsidian-espresso structured school & laptop bag with antique gold zipper pulls and ACE crest.',
    category:    'Physical',
    image:       '/store/ace-bag.jpg',
    tokenPrice:  1200,
    stock:       60,
    details:     'Water-resistant padded compartments fit books, notebooks & laptops comfortably for school.',
    tags:        ['bag', 'backpack', 'school', 'physical', 'merch'],
    isFeatured:  true,
  },
  {
    name:        'ACE Sticker Pack',
    description: 'Curated pack of 8 die-cut vinyl ACE monogram, rocket, flame & coin stickers.',
    category:    'Physical',
    image:       '/store/ace-sticker-pack.jpg',
    tokenPrice:  150,
    stock:       150,
    details:     'Waterproof matte die-cut vinyl stickers in espresso, antique gold, warm orange, and emerald.',
    tags:        ['stickers', 'sticker-pack', 'physical', 'school'],
    isFeatured:  true,
  },
  {
    name:        'ACE Scholar Sticker Pack',
    description: 'School edition pack of 8 crisp Maths, Science, Streak Flame & Trophy vinyl stickers.',
    category:    'Physical',
    image:       '/store/ace-school-stickers.jpg',
    tokenPrice:  180,
    stock:       150,
    details:     'Made for school notebooks, geometry boxes, water bottles, and study folders.',
    tags:        ['stickers', 'sticker-pack', 'school', 'study'],
    isFeatured:  true,
  },
  {
    name:        '30 Days ACE Premium',
    description: 'Unlock 30 days of Premium Questions (#65–100), Scholar Assessments & Study Cheatsheets.',
    category:    'Premium',
    tokenPrice:  250,
    stock:       -1,
    details:     'Activates 30 days of ACE Premium directly with your ACE Coins — no card required.',
    tags:        ['premium', 'premium-pass', 'cheatsheets', 'school'],
    isFeatured:  true,
  },
  {
    name:        'ACE Pro Badge',
    description: 'Exclusive 3D ACE Pro badge unlocked immediately on your Student Profile & Leaderboard.',
    category:    'Badge',
    tokenPrice:  200,
    stock:       -1,
    details:     'Lifetime ACE Pro crest displayed next to your name on Profile & Class Leaderboard.',
    tags:        ['badge', 'profile', 'pro', 'exclusive'],
    isFeatured:  true,
  },
  {
    name:        'Dark Theme',
    description: 'Unlock the sleek dark architectural theme for your ACE dashboard.',
    category:    'Theme',
    tokenPrice:  150,
    stock:       -1,
    details:     'A high-contrast warm dark mode theme for your ACE workspace.',
    tags:        ['theme', 'ui', 'dark'],
    isFeatured:  false,
  },
];

// ─── Main Seed ───────────────────────────────────────────────────────────────
const seedInitialData = async () => {
  console.log('\n🌱 Initializing ACE MongoDB collections...');

  // 1. Reward Rules
  for (const rule of defaultRewardRules) {
    await RewardRule.findOneAndUpdate(
      { activityType: rule.activityType },
      rule,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // 2. Badges
  for (const badge of defaultBadges) {
    await Badge.findOneAndUpdate(
      { slug: badge.slug },
      badge,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // 3. Optional Dev-only Demo Admin (never auto-created with hardcoded password in production)
  if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_ADMIN === 'true') {
    const existingAdmin = await User.findOne({ email: 'admin@ace.dev' });
    if (!existingAdmin) {
      const demoPass = process.env.DEMO_ADMIN_PASSWORD;
      if (demoPass) {
        const admin = await User.create({
          name:     'ACE Admin',
          email:    'admin@ace.dev',
          password: demoPass,
          role:     'admin',
          username: 'ace-admin',
        });
        await Profile.create({ user: admin._id });
        await Streak.create({ user: admin._id });
        console.log('   ✅ Dev admin user ready: admin@ace.dev');
      }
    }
  }

  // 4. Demo Student Showcase User (Aman Kumar)
  const existingStudent = await User.findOne({ email: 'aman.kumar@iitd.ac.in' });
  if (!existingStudent) {
    const student = await User.create({
      name:         'Aman Kumar',
      email:        'aman.kumar@iitd.ac.in',
      password:     'Password123!',
      role:         'student',
      username:     'aman-kumar',
      xp:           4820,
      level:        14,
      levelName:    'Pro Learner',
      tokenBalance: 1450,
      totalTokensEarned: 2400,
      profileCompleted: true,
      profileCompletionPercent: 85,
    });
    await Profile.create({
      user:           student._id,
      headline:       'IIT Delhi • CS \'26 | Distributed Systems & High-Throughput Microservices',
      bio:            'Building high-performance distributed systems, low-latency key-value stores, and algorithmic infrastructure.',
      college:        'Indian Institute of Technology (IIT) Delhi',
      degree:         'Bachelor of Technology',
      branch:         'Computer Science and Engineering',
      graduationYear: 2026,
      cgpa:           9.24,
      location:       'New Delhi, India',
      phone:          '+91 98765 43210',
      github:         'https://github.com/aman-k',
      linkedin:       'https://linkedin.com/in/aman-dev',
      portfolio:      'https://ace.app/u/aman-kumar',
      careerTrack:    'Backend & Distributed Systems',
    });
    await Streak.create({
      user:          student._id,
      currentStreak: 27,
      longestStreak: 35,
      lastActivityDate: new Date(),
    });
    console.log('   ✅ Demo student ready: aman.kumar@iitd.ac.in / Password123!');
  }

  // 5. Store Products (sync catalog cleanly & remove deprecated Resume template)
  await StoreProduct.deleteMany({ name: 'Resume Premium Template' });
  for (const product of defaultProducts) {
    await StoreProduct.findOneAndUpdate(
      { name: product.name },
      product,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // 6. Ensure all existing student accounts have a sequential 7-digit ACE ID (e.g. 1260001)
  const { backfillMissingAceIds } = require('./aceIdGenerator');
  await backfillMissingAceIds();

  console.log('🎉 ACE collections seeded successfully!\n');
};

exports.seedInitialData = seedInitialData;

// Run standalone if invoked directly
if (require.main === module) {
  connectDB()
    .then(() => seedInitialData())
    .then(() => mongoose.connection.close())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seed failed:', err);
      process.exit(1);
    });
}
