// Record Model — FHIR DocumentReference with Observations & Medications
const mongoose = require('mongoose');
const CryptoJS = require('crypto-js');

// FHIR Observation sub-document
const observationSchema = new mongoose.Schema({
  resourceType: { type: String, default: 'Observation' },
  code: {
    text: { type: String }, // e.g., "Blood Pressure"
    coding: [{
      system: { type: String },
      code: { type: String },
      display: { type: String }
    }]
  },
  valueQuantity: {
    value: { type: Number },
    unit: { type: String },
    system: { type: String, default: 'http://unitsofmeasure.org' }
  },
  valueString: { type: String },
  effectiveDateTime: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['registered', 'preliminary', 'final', 'amended'],
    default: 'final'
  }
});

// FHIR MedicationRequest sub-document
const medicationSchema = new mongoose.Schema({
  resourceType: { type: String, default: 'MedicationRequest' },
  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled', 'stopped'],
    default: 'active'
  },
  medicationCodeableConcept: {
    text: { type: String }, // e.g., "Amoxicillin 500mg"
    coding: [{
      system: { type: String },
      code: { type: String },
      display: { type: String }
    }]
  },
  dosageInstruction: [{
    text: { type: String }, // e.g., "Take 1 tablet 3 times daily"
    timing: { type: String },
    route: { type: String }
  }],
  authoredOn: { type: Date, default: Date.now },
  requester: { type: String } // Doctor name
});

// Main Record schema (FHIR DocumentReference)
const recordSchema = new mongoose.Schema({
  // Link to patient
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // FHIR resource type
  resourceType: {
    type: String,
    default: 'DocumentReference'
  },

  // Document category
  category: {
    type: String,
    enum: ['lab-report', 'prescription', 'imaging', 'discharge-summary', 'clinical-note', 'insurance-claim', 'other'],
    required: true
  },

  // Human-readable description
  description: {
    type: String,
    required: [true, 'Record description is required']
  },

  // File metadata (PDF info stored, not the actual file)
  fileMetadata: {
    fileName: { type: String },
    fileType: { type: String, default: 'application/pdf' },
    fileSize: { type: Number }, // in bytes
    uploadDate: { type: Date, default: Date.now }
  },

  // Embedded FHIR Observations
  observations: [observationSchema],

  // Embedded FHIR Medications
  medications: [medicationSchema],

  // Who created this record
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Encryption flag
  isEncrypted: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Method: return FHIR-formatted JSON
recordSchema.methods.toFHIR = function () {
  return {
    resourceType: this.resourceType,
    id: this._id.toString(),
    status: 'current',
    type: { text: this.category },
    description: this.description,
    subject: { reference: `Patient/${this.patientId}` },
    content: [{
      attachment: {
        contentType: this.fileMetadata.fileType,
        title: this.fileMetadata.fileName,
        size: this.fileMetadata.fileSize
      }
    }],
    date: this.createdAt
  };
};

module.exports = mongoose.model('Record', recordSchema);
