const mongoose = require('mongoose');

const tokenTransactionSchema = new mongoose.Schema(
  {
    user: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      'User',
      required: true,
    },
    type: {
      type:     String,
      enum:     ['earned', 'spent', 'refunded', 'admin_credit', 'admin_debit'],
      required: true,
    },
    amount: {
      type:     Number,
      required: true,
    },
    reason: {
      type:     String,
      required: true,
    },
    activityType:  { type: String },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'StoreOrder',
    },
    balanceBefore: { type: Number },
    balanceAfter:  { type: Number },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  'User',
      default: null,
    },
    auditNote:     { type: String, trim: true, default: '' },
    idempotencyKey:{ type: String, sparse: true, unique: true },
  },
  { timestamps: true }
);

tokenTransactionSchema.index({ user: 1, createdAt: -1 });
tokenTransactionSchema.index({ user: 1, activityType: 1, createdAt: -1 });

module.exports = mongoose.model('TokenTransaction', tokenTransactionSchema);
