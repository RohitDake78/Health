// Audit Log Model — Track all data access events
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  // Who performed the action
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // What action was performed
  action: {
    type: String,
    enum: [
      'login',
      'view_record',
      'create_record',
      'update_record',
      'delete_record',
      'grant_consent',
      'revoke_consent',
      'request_access',
      'access_granted',
      'access_denied'
    ],
    required: true
  },

  // What resource was accessed
  resourceType: {
    type: String,
    enum: ['Patient', 'Observation', 'MedicationRequest', 'DocumentReference', 'Consent']
  },

  // ID of the resource accessed
  resourceId: {
    type: mongoose.Schema.Types.ObjectId
  },

  // Whose data was accessed (patient)
  targetPatientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Additional details
  details: { type: String },

  // Request metadata
  ipAddress: { type: String },
  userAgent: { type: String },

  // Timestamp (immutable)
  timestamp: {
    type: Date,
    default: Date.now,
    immutable: true
  }
});

// Index for efficient querying
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ targetPatientId: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
