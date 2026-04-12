// Consent Controller — Grant, revoke, and manage consent
const Consent = require('../models/Consent');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

/**
 * POST /api/consent/grant
 * Patient grants consent to a doctor or insurance provider
 */
exports.grantConsent = async (req, res) => {
  try {
    const { grantedToEmail, grantedToId, dataTypes, purpose, endDate } = req.body;

    // Find the recipient user by ID or email
    let grantedToUser;
    if (grantedToId) {
      grantedToUser = await User.findById(grantedToId);
    } else if (grantedToEmail) {
      grantedToUser = await User.findOne({ email: grantedToEmail });
    }
    if (!grantedToUser) {
      return res.status(404).json({ message: 'Recipient user not found' });
    }

    // Ensure recipient is a doctor or insurance provider
    if (!['doctor', 'insurance'].includes(grantedToUser.role)) {
      return res.status(400).json({ message: 'Consent can only be granted to doctors or insurance providers' });
    }

    // Check for existing active consent
    const existingConsent = await Consent.findOne({
      patientId: req.user._id,
      grantedTo: grantedToUser._id,
      status: 'active'
    });

    if (existingConsent) {
      return res.status(400).json({ message: 'Active consent already exists for this recipient' });
    }

    // Create consent
    const consent = new Consent({
      patientId: req.user._id,
      grantedTo: grantedToUser._id,
      dataTypes: dataTypes || ['All'],
      purpose,
      endDate: new Date(endDate)
    });

    // Add blockchain-style log entry
    consent.addLogEntry('granted', req.user._id, `Consent granted to ${grantedToUser.name} for ${purpose}`);

    await consent.save();

    // Notify the recipient
    await Notification.create({
      userId: grantedToUser._id,
      message: `Patient ${req.user.name} has granted you access to their ${dataTypes.join(', ')} data for ${purpose}.`,
      type: 'access_granted',
      relatedConsent: consent._id,
      fromUser: req.user._id
    });

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'grant_consent',
      resourceType: 'Consent',
      resourceId: consent._id,
      targetPatientId: req.user._id,
      details: `Granted consent to ${grantedToUser.email} for ${purpose}`,
      ipAddress: req.ip
    });

    res.status(201).json({
      message: 'Consent granted successfully',
      consent: {
        id: consent._id,
        grantedTo: grantedToUser.name,
        dataTypes: consent.dataTypes,
        purpose: consent.purpose,
        startDate: consent.startDate,
        endDate: consent.endDate,
        status: consent.status,
        logIntegrity: consent.verifyLogIntegrity()
      }
    });
  } catch (error) {
    console.error('Grant consent error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * PUT /api/consent/revoke/:id
 * Patient revokes an existing consent
 */
exports.revokeConsent = async (req, res) => {
  try {
    const consent = await Consent.findById(req.params.id).populate('grantedTo', 'name email');

    if (!consent) {
      return res.status(404).json({ message: 'Consent not found' });
    }

    // Only the patient who granted it can revoke
    if (consent.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only revoke your own consents' });
    }

    if (consent.status === 'revoked') {
      return res.status(400).json({ message: 'Consent is already revoked' });
    }

    // Revoke the consent
    consent.status = 'revoked';
    consent.addLogEntry('revoked', req.user._id, `Consent revoked by patient`);
    await consent.save();

    // Notify the recipient
    await Notification.create({
      userId: consent.grantedTo._id,
      message: `Patient ${req.user.name} has revoked your access to their medical data.`,
      type: 'access_revoked',
      relatedConsent: consent._id,
      fromUser: req.user._id
    });

    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'revoke_consent',
      resourceType: 'Consent',
      resourceId: consent._id,
      targetPatientId: req.user._id,
      details: `Revoked consent from ${consent.grantedTo.email}`,
      ipAddress: req.ip
    });

    res.json({
      message: 'Consent revoked successfully',
      consent: {
        id: consent._id,
        status: consent.status,
        logIntegrity: consent.verifyLogIntegrity()
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/consent/my-consents
 * Patient views all their consents (granted by them)
 */
exports.getMyConsents = async (req, res) => {
  try {
    const consents = await Consent.find({ patientId: req.user._id })
      .populate('grantedTo', 'name email role')
      .sort({ createdAt: -1 });

    res.json({
      count: consents.length,
      consents: consents.map(c => ({
        id: c._id,
        grantedTo: c.grantedTo,
        dataTypes: c.dataTypes,
        purpose: c.purpose,
        startDate: c.startDate,
        endDate: c.endDate,
        status: c.status,
        isValid: c.isValid(),
        logEntries: c.consentLog.length,
        logIntegrity: c.verifyLogIntegrity(),
        createdAt: c.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/**
 * GET /api/consent/received
 * Doctor/Insurance views consents granted to them
 */
exports.getReceivedConsents = async (req, res) => {
  try {
    const consents = await Consent.find({ grantedTo: req.user._id })
      .populate('patientId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      count: consents.length,
      consents: consents.map(c => ({
        id: c._id,
        patient: c.patientId,
        dataTypes: c.dataTypes,
        purpose: c.purpose,
        startDate: c.startDate,
        endDate: c.endDate,
        status: c.status,
        isValid: c.isValid(),
        createdAt: c.createdAt
      }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
