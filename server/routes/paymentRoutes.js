const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const {
  createRazorpayOrder,
  verifyRazorpayPayment,
  markRazorpayPaymentFailed,
  getPaymentHistory,
} = require('../controllers/paymentController');

const router = express.Router();

router.use(protect);

router.post(
  '/razorpay/order',
  [body('plan').trim().isIn(['monthly', 'yearly']).withMessage('Select either monthly or yearly plan.')],
  createRazorpayOrder
);

router.post(
  '/razorpay/verify',
  [
    body('razorpay_order_id').trim().notEmpty().withMessage('razorpay_order_id is required'),
    body('razorpay_payment_id').trim().notEmpty().withMessage('razorpay_payment_id is required'),
    body('razorpay_signature').trim().notEmpty().withMessage('razorpay_signature is required'),
  ],
  verifyRazorpayPayment
);

router.post('/razorpay/fail', markRazorpayPaymentFailed);
router.get('/history', getPaymentHistory);

module.exports = router;
