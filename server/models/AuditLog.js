const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    adminEmail: {
      type: String,
      trim: true,
      default: '',
    },
    adminRole: {
      type: String,
      enum: ['admin', 'super_admin'],
      default: 'super_admin',
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    targetType: {
      type: String,
      enum: ['auth', 'user', 'curriculum', 'question', 'activity', 'reward', 'store', 'order', 'announcement', 'push', 'system'],
      required: true,
    },
    targetId: {
      type: String,
      trim: true,
      default: '',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    changes: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    ip: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, createdAt: -1 });

// Enforce immutability so audit entries cannot be altered or erased through application operations
const immutableError = function (next) {
  next(new Error('AuditLog records are immutable and cannot be modified or deleted.'));
};

auditLogSchema.pre('updateOne', immutableError);
auditLogSchema.pre('updateMany', immutableError);
auditLogSchema.pre('findOneAndUpdate', immutableError);
auditLogSchema.pre('findByIdAndUpdate', immutableError);
auditLogSchema.pre('deleteOne', immutableError);
auditLogSchema.pre('deleteMany', immutableError);
auditLogSchema.pre('findOneAndDelete', immutableError);
auditLogSchema.pre('findByIdAndDelete', immutableError);

module.exports = mongoose.model('AuditLog', auditLogSchema);
