// Patient Model — FHIR-compliant Patient resource
const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  // Link to the User account
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  // FHIR Resource metadata
  resourceType: {
    type: String,
    default: 'Patient',
    immutable: true
  },

  // FHIR-compliant name structure
  name: [{
    use: { type: String, default: 'official' },
    given: [{ type: String }],
    family: { type: String }
  }],

  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'unknown']
  },

  birthDate: {
    type: Date
  },

  // Extended clinical info
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },

  // FHIR-compliant contact info
  telecom: [{
    system: { type: String, enum: ['phone', 'email', 'fax'] },
    value: { type: String },
    use: { type: String, enum: ['home', 'work', 'mobile'] }
  }],

  // FHIR-compliant address
  address: [{
    use: { type: String, enum: ['home', 'work'] },
    line: [{ type: String }],
    city: { type: String },
    state: { type: String },
    postalCode: { type: String },
    country: { type: String }
  }],

  // Medical history as a simplified array
  medicalHistory: [{
    condition: { type: String },
    diagnosedDate: { type: Date },
    status: { type: String, enum: ['active', 'resolved', 'inactive'] },
    notes: { type: String }
  }],

  // Emergency contact
  emergencyContact: {
    name: { type: String },
    relationship: { type: String },
    phone: { type: String }
  },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update timestamp on save
patientSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Method: return FHIR-formatted JSON
patientSchema.methods.toFHIR = function () {
  return {
    resourceType: this.resourceType,
    id: this._id.toString(),
    name: this.name,
    gender: this.gender,
    birthDate: this.birthDate,
    telecom: this.telecom,
    address: this.address,
    meta: {
      lastUpdated: this.updatedAt
    }
  };
};

module.exports = mongoose.model('Patient', patientSchema);
