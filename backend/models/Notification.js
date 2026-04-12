// Notification Model — In-app notifications for consent events
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Recipient of the notification
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Notification message
  message: {
    type: String,
    required: true
  },

  // Notification type
  type: {
    type: String,
    enum: [
      'access_requested',    // A doctor/insurer requested access
      'access_granted',      // Patient granted access
      'access_revoked',      // Patient revoked access
      'record_shared',       // A record was shared
      'consent_expiring',    // Consent is about to expire
      'health_suggestion',   // AI-generated health tip
      'system'               // System notification
    ],
    required: true
  },

  // Read status
  read: {
    type: Boolean,
    default: false
  },

  // Related consent (if applicable)
  relatedConsent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Consent'
  },

  // Who triggered this notification
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient querying
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
