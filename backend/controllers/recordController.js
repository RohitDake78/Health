// Records Controller — Access request, consent-gated data retrieval, audit logs
const Record = require('../models/Record');
const Consent = require('../models/Consent');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * POST /api/records/request-access
 * Doctor or insurer requests access to a patient's records
 */
exports.requestAccess = async (req, res) => {
  try {
    const { patientEmail, dataTypes, purpose } = req.body;

    // Find the patient
    const patient = await User.findOne({ email: patientEmail, role: 'patient' });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Check if consent already exists
    const existingConsent = await Consent.findOne({
      patientId: patient._id,
      grantedTo: req.user._id,
      status: 'active'
    });

    if (existingConsent && existingConsent.isValid()) {
      return res.status(400).json({
        message: 'You already have active consent from this patient',
        consentId: existingConsent._id
      });
    }

    // Notify the patient about the access request
    await Notification.create({
      userId: patient._id,
      message: `${req.user.role === 'doctor' ? 'Dr. ' : ''}${req.user.name} (${req.user.role}) has requested access to your ${dataTypes ? dataTypes.join(', ') : 'medical'} data for ${purpose || 'review'}.`,
      type: 'access_requested',
      fromUser: req.user._id
    });

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'request_access',
      resourceType: 'Patient',
      targetPatientId: patient._id,
      details: `Requested access to patient ${patient.email} for ${purpose}`,
      ipAddress: req.ip
    });

    res.json({
      message: 'Access request sent to the patient. They will be notified.',
      patientName: patient.name
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/records/patient/:patientId
 * View patient records (consent-checked)
 */
exports.getPatientRecords = async (req, res) => {
  try {
    const patientId = req.params.patientId;

    // Verify consent exists and is valid
    const consent = await Consent.findOne({
      patientId: patientId,
      grantedTo: req.user._id,
      status: 'active'
    });

    if (!consent || !consent.isValid()) {
      // Log the denied access attempt
      await AuditLog.create({
        userId: req.user._id,
        action: 'access_denied',
        resourceType: 'Patient',
        targetPatientId: patientId,
        details: 'Access denied — no valid consent',
        ipAddress: req.ip
      });

      return res.status(403).json({
        message: 'Access denied. No valid consent exists for this patient\'s data.'
      });
    }

    // Get patient profile
    const patient = await Patient.findOne({ userId: patientId });
    const patientUser = await User.findById(patientId).select('name email');

    // Get records, filtered by consented data types
    let query = { patientId };
    const records = await Record.find(query).sort({ createdAt: -1 });

    // Filter records based on consented data types
    let filteredRecords = records;
    if (!consent.dataTypes.includes('All')) {
      filteredRecords = records.filter(r =>
        consent.dataTypes.includes(r.resourceType) ||
        consent.dataTypes.includes('DocumentReference')
      );
    }

    // Log the access in consent chain
    consent.addLogEntry('accessed', req.user._id, `Accessed patient records`);
    await consent.save();

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'view_record',
      resourceType: 'Patient',
      targetPatientId: patientId,
      details: `Viewed ${filteredRecords.length} records`,
      ipAddress: req.ip
    });

    res.json({
      patient: {
        name: patientUser?.name,
        email: patientUser?.email,
        profile: patient ? patient.toFHIR() : null,
        bloodGroup: patient?.bloodGroup,
        medicalHistory: patient?.medicalHistory
      },
      records: filteredRecords.map(r => r.toFHIR()),
      consent: {
        dataTypes: consent.dataTypes,
        purpose: consent.purpose,
        expiresAt: consent.endDate
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/records/audit-log
 * View audit trail (patients see their own, doctors/insurers see theirs)
 */
exports.getAuditLog = async (req, res) => {
  try {
    let query;
    if (req.user.role === 'patient') {
      // Patients see who accessed their data
      query = { targetPatientId: req.user._id };
    } else {
      // Doctors/insurers see their own access history
      query = { userId: req.user._id };
    }

    const logs = await AuditLog.find(query)
      .populate('userId', 'name email role')
      .populate('targetPatientId', 'name email')
      .sort({ timestamp: -1 })
      .limit(100);

    res.json({
      count: logs.length,
      auditLog: logs
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/records/search-patients
 * Search for patients by name or email (for doctors/insurers)
 */
exports.searchPatients = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({ message: 'Search query must be at least 2 characters' });
    }

    const patients = await User.find({
      role: 'patient',
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    }).select('name email').limit(20);

    res.json({ patients });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
