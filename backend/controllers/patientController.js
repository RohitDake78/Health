// Patient Controller — FHIR Patient profile & record management
const Patient = require('../models/Patient');
const Record = require('../models/Record');
const AuditLog = require('../models/AuditLog');

/**
 * GET /api/patients/profile
 * Get the authenticated patient's FHIR profile
 */
exports.getProfile = async (req, res) => {
  try {
    const patient = await Patient.findOne({ userId: req.user._id });
    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    // Return FHIR-formatted response
    res.json({
      ...patient.toFHIR(),
      bloodGroup: patient.bloodGroup,
      medicalHistory: patient.medicalHistory,
      emergencyContact: patient.emergencyContact
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * PUT /api/patients/profile
 * Update the authenticated patient's profile
 */
exports.updateProfile = async (req, res) => {
  try {
    const {
      name, gender, birthDate, bloodGroup,
      telecom, address, medicalHistory, emergencyContact
    } = req.body;

    const patient = await Patient.findOne({ userId: req.user._id });
    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    // Update fields if provided
    if (name) patient.name = name;
    if (gender) patient.gender = gender;
    if (birthDate) patient.birthDate = birthDate;
    if (bloodGroup) patient.bloodGroup = bloodGroup;
    if (telecom) patient.telecom = telecom;
    if (address) patient.address = address;
    if (medicalHistory) patient.medicalHistory = medicalHistory;
    if (emergencyContact) patient.emergencyContact = emergencyContact;

    await patient.save();

    res.json({
      message: 'Profile updated successfully',
      patient: patient.toFHIR()
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * POST /api/patients/records
 * Upload a new medical record (metadata only)
 */
exports.uploadRecord = async (req, res) => {
  try {
    const {
      category, description, fileName, fileSize,
      observations, medications
    } = req.body;

    const record = await Record.create({
      patientId: req.user._id,
      category,
      description,
      fileMetadata: {
        fileName: fileName || 'document.pdf',
        fileSize: fileSize || 0
      },
      observations: observations || [],
      medications: medications || [],
      createdBy: req.user._id
    });

    // Log the action
    await AuditLog.create({
      userId: req.user._id,
      action: 'create_record',
      resourceType: 'DocumentReference',
      resourceId: record._id,
      targetPatientId: req.user._id,
      details: `Uploaded record: ${description}`,
      ipAddress: req.ip
    });

    res.status(201).json({
      message: 'Record uploaded successfully',
      record: record.toFHIR()
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/patients/records
 * List all records for the authenticated patient
 */
exports.getRecords = async (req, res) => {
  try {
    const records = await Record.find({ patientId: req.user._id })
      .sort({ createdAt: -1 });

    res.json({
      count: records.length,
      records: records.map(r => r.toFHIR())
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/patients/health-suggestions
 * Mock AI-based health suggestions based on patient data
 */
exports.getHealthSuggestions = async (req, res) => {
  try {
    const patient = await Patient.findOne({ userId: req.user._id });
    const records = await Record.find({ patientId: req.user._id });

    // Mock AI suggestions based on available data
    const suggestions = [];

    // Check blood group and give generic advice
    if (patient && patient.bloodGroup) {
      suggestions.push({
        type: 'general',
        title: 'Blood Type Awareness',
        message: `As a ${patient.bloodGroup} blood type, consider keeping a blood donor card handy for emergencies.`,
        priority: 'low'
      });
    }

    // Check for active conditions
    if (patient && patient.medicalHistory) {
      const activeConditions = patient.medicalHistory.filter(h => h.status === 'active');
      if (activeConditions.length > 0) {
        suggestions.push({
          type: 'condition',
          title: 'Active Health Conditions',
          message: `You have ${activeConditions.length} active health condition(s). Regular follow-ups with your doctor are recommended.`,
          priority: 'medium'
        });
      }
    }

    // Check medication compliance
    const activeMeds = records.reduce((acc, r) => {
      return acc.concat(r.medications.filter(m => m.status === 'active'));
    }, []);

    if (activeMeds.length > 0) {
      suggestions.push({
        type: 'medication',
        title: 'Medication Reminder',
        message: `You have ${activeMeds.length} active medication(s). Ensure you follow your prescribed dosage schedule.`,
        priority: 'high'
      });
    }

    // General wellness suggestions
    suggestions.push({
      type: 'wellness',
      title: 'Wellness Tip',
      message: 'Stay hydrated! Aim for 8 glasses of water daily and maintain 30 minutes of physical activity.',
      priority: 'low'
    });

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
