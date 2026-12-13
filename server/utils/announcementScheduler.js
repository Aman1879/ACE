const mongoose = require('mongoose');
const Announcement = require('../models/Announcement');
const { dispatchAnnouncement } = require('./announcementDispatcher');

let intervalHandle = null;
let tickRunning = false;

async function processDueAnnouncements() {
  if (tickRunning || mongoose.connection.readyState !== 1) return;
  tickRunning = true;
  try {
    const dueList = await Announcement.find({
      status: 'scheduled',
      isArchived: { $ne: true },
      scheduledFor: { $lte: new Date() },
    })
      .select('_id')
      .limit(10)
      .lean();

    for (const item of dueList) {
      try {
        await dispatchAnnouncement(item._id);
      } catch (err) {
        console.error(`Scheduled announcement ${item._id} dispatch failed:`, err.message);
      }
    }
  } catch (err) {
    console.error('Announcement scheduler tick notice:', err.message);
  } finally {
    tickRunning = false;
  }
}

exports.startAnnouncementScheduler = () => {
  if (intervalHandle) return;
  processDueAnnouncements();
  intervalHandle = setInterval(processDueAnnouncements, 60 * 1000);
};

exports.stopAnnouncementScheduler = () => {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
};

exports.processDueAnnouncements = processDueAnnouncements;
