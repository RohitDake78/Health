// Consent Model — Consent management with blockchain-style immutable log
const mongoose = require('mongoose');
const CryptoJS = require('crypto-js');

// Immutable consent log entry (blockchain-style simulation)
const consentLogEntrySchema = new mongoose.Schema({
  action: {
    type: String,
    enum: ['granted', 'revoked', 'modified', 'accessed'],
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    immutable: true
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  details: { type: String },
  // Hash of the previous log entry (blockchain-style chaining)
  previousHash: { type: String },
  // Hash of this entry (computed from action + timestamp + previousHash)
  hash: { type: String }
}, { _id: false });

const consentSchema = new mongoose.Schema({
  // The patient granting consent
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // The doctor or insurance provider receiving access
  grantedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // What FHIR data types are shared
  dataTypes: [{
    type: String,
    enum: ['Patient', 'Observation', 'MedicationRequest', 'DocumentReference', 'All'],
    required: true
  }],

  // Purpose of data sharing
  purpose: {
    type: String,
    required: [true, 'Purpose of consent is required'],
    enum: ['treatment', 'payment', 'insurance-claim', 'research', 'emergency', 'other']
  },

  // Consent validity period
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    required: [true, 'Consent end date is required']
  },

  // Current status
  status: {
    type: String,
    enum: ['active', 'revoked', 'expired'],
    default: 'active'
  },

  // Blockchain-style immutable consent log
  consentLog: [consentLogEntrySchema],

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

/**
 * Add a new entry to the immutable consent log.
 * Each entry is hashed and chained to the previous one (blockchain-style).
 */
consentSchema.methods.addLogEntry = function (action, performedBy, details) {
  const previousHash = this.consentLog.length > 0
    ? this.consentLog[this.consentLog.length - 1].hash
    : '0'; // Genesis hash

  const timestamp = new Date();
  const dataToHash = `${action}-${timestamp.toISOString()}-${previousHash}-${performedBy}`;
  const hash = CryptoJS.SHA256(dataToHash).toString();

  this.consentLog.push({
    action,
    timestamp,
    performedBy,
    details,
    previousHash,
    hash
  });

  this.updatedAt = Date.now();
};

/**
 * Verify the integrity of the consent log chain.
 * Returns true if all hashes are valid.
 */
consentSchema.methods.verifyLogIntegrity = function () {
  for (let i = 0; i < this.consentLog.length; i++) {
    const entry = this.consentLog[i];
    const expectedPrevHash = i > 0 ? this.consentLog[i - 1].hash : '0';

    if (entry.previousHash !== expectedPrevHash) {
      return false;
    }

    const dataToHash = `${entry.action}-${entry.timestamp.toISOString()}-${entry.previousHash}-${entry.performedBy}`;
    const expectedHash = CryptoJS.SHA256(dataToHash).toString();

    if (entry.hash !== expectedHash) {
      return false;
    }
  }
  return true;
};

// Check if consent is currently valid
consentSchema.methods.isValid = function () {
  const now = new Date();
  return this.status === 'active' && now >= this.startDate && now <= this.endDate;
};

module.exports = mongoose.model('Consent', consentSchema);
