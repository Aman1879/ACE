const mongoose = require('mongoose');

const paymentOrderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: String,
      enum: ['monthly', 'yearly'],
      required: true,
    },
    gateway: {
      type: String,
      enum: ['razorpay'],
      default: 'razorpay',
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: null,
    },
    razorpaySignature: {
      type: String,
      select: false,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 100,
    },
    amountInr: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['created', 'paid', 'failed'],
      default: 'created',
    },
    receipt: {
      type: String,
      trim: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

paymentOrderSchema.index({ user: 1, createdAt: -1 });
paymentOrderSchema.index({ razorpayPaymentId: 1 }, { sparse: true });

module.exports = mongoose.model('PaymentOrder', paymentOrderSchema);
