// ============================================
// Sample FHIR Data Seeder
// Run: npm run seed
// ============================================

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Record = require('../models/Record');
const Consent = require('../models/Consent');
const Notification = require('../models/Notification');

const connectDB = require('../config/db');

// Sample FHIR-compliant data
const sampleUsers = [
  {
    name: 'Rohit Dake',
    email: 'rohit@patient.com',
    password: 'password123',
    role: 'patient'
  },
  {
    name: 'Priya Sharma',
    email: 'priya@patient.com',
    password: 'password123',
    role: 'patient'
  },
  {
    name: 'Dr. Ankit Mehta',
    email: 'ankit@doctor.com',
    password: 'password123',
    role: 'doctor',
    specialization: 'Cardiology',
    licenseNumber: 'MED-2024-001'
  },
  {
    name: 'Dr. Sneha Patel',
    email: 'sneha@doctor.com',
    password: 'password123',
    role: 'doctor',
    specialization: 'General Medicine',
    licenseNumber: 'MED-2024-002'
  },
  {
    name: 'SecureLife Insurance',
    email: 'claims@securelife.com',
    password: 'password123',
    role: 'insurance',
    organizationName: 'SecureLife Health Insurance',
    licenseNumber: 'INS-2024-001'
  }
];

async function seedDatabase() {
  try {
    await connectDB();

    console.log('🗑  Clearing existing data...');
    await User.deleteMany({});
    await Patient.deleteMany({});
    await Record.deleteMany({});
    await Consent.deleteMany({});
    await Notification.deleteMany({});

    console.log('👥 Creating users...');
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const user = await User.create(userData);
      createdUsers.push(user);
      console.log(`   ✅ Created ${user.role}: ${user.email}`);
    }

    const [rohit, priya, drAnkit, drSneha, insurance] = createdUsers;

    // ============================================
    // Create FHIR Patient Profiles
    // ============================================

    console.log('🏥 Creating FHIR Patient profiles...');

    const rohitPatient = await Patient.create({
      userId: rohit._id,
      name: [{
        use: 'official',
        given: ['Rohit'],
        family: 'Dake'
      }],
      gender: 'male',
      birthDate: new Date('1998-05-15'),
      bloodGroup: 'B+',
      telecom: [{
        system: 'phone',
        value: '+91-9876543210',
        use: 'mobile'
      }, {
        system: 'email',
        value: 'rohit@patient.com',
        use: 'home'
      }],
      address: [{
        use: 'home',
        line: ['123 MG Road'],
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        country: 'India'
      }],
      medicalHistory: [
        {
          condition: 'Hypertension',
          diagnosedDate: new Date('2023-01-10'),
          status: 'active',
          notes: 'Stage 1, managed with medication'
        },
        {
          condition: 'Seasonal Allergies',
          diagnosedDate: new Date('2019-06-01'),
          status: 'active',
          notes: 'Pollen allergy, takes antihistamines'
        }
      ],
      emergencyContact: {
        name: 'Amit Dake',
        relationship: 'Brother',
        phone: '+91-9876543211'
      }
    });

    const priyaPatient = await Patient.create({
      userId: priya._id,
      name: [{
        use: 'official',
        given: ['Priya'],
        family: 'Sharma'
      }],
      gender: 'female',
      birthDate: new Date('1995-08-22'),
      bloodGroup: 'O+',
      telecom: [{
        system: 'phone',
        value: '+91-9988776655',
        use: 'mobile'
      }],
      address: [{
        use: 'home',
        line: ['456 FC Road'],
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India'
      }],
      medicalHistory: [
        {
          condition: 'Type 2 Diabetes',
          diagnosedDate: new Date('2022-03-15'),
          status: 'active',
          notes: 'Controlled with metformin'
        }
      ]
    });

    console.log('   ✅ Created FHIR profiles for Rohit & Priya');

    // ============================================
    // Create Sample Medical Records
    // ============================================

    console.log('📁 Creating sample medical records...');

    // Rohit's Records
    await Record.create({
      patientId: rohit._id,
      category: 'lab-report',
      description: 'Complete Blood Count (CBC) — Annual checkup',
      fileMetadata: {
        fileName: 'CBC_Report_2024.pdf',
        fileSize: 245000
      },
      observations: [
        {
          code: { text: 'Hemoglobin', coding: [{ system: 'http://loinc.org', code: '718-7', display: 'Hemoglobin' }] },
          valueQuantity: { value: 14.5, unit: 'g/dL' },
          status: 'final'
        },
        {
          code: { text: 'White Blood Cells', coding: [{ system: 'http://loinc.org', code: '6690-2', display: 'WBC' }] },
          valueQuantity: { value: 7200, unit: '/uL' },
          status: 'final'
        }
      ],
      createdBy: rohit._id
    });

    await Record.create({
      patientId: rohit._id,
      category: 'prescription',
      description: 'Blood Pressure Management Prescription',
      fileMetadata: {
        fileName: 'BP_Prescription.pdf',
        fileSize: 120000
      },
      medications: [
        {
          status: 'active',
          medicationCodeableConcept: {
            text: 'Amlodipine 5mg',
            coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code: '197361', display: 'Amlodipine 5mg' }]
          },
          dosageInstruction: [{ text: 'Take 1 tablet daily in the morning', timing: 'Once daily', route: 'Oral' }],
          requester: 'Dr. Ankit Mehta'
        }
      ],
      createdBy: drAnkit._id
    });

    await Record.create({
      patientId: rohit._id,
      category: 'clinical-note',
      description: 'Cardiology Consultation Note',
      fileMetadata: {
        fileName: 'Cardio_Consultation_2024.pdf',
        fileSize: 78000
      },
      observations: [
        {
          code: { text: 'Blood Pressure', coding: [{ system: 'http://loinc.org', code: '85354-9', display: 'Blood Pressure' }] },
          valueString: '130/85 mmHg',
          status: 'final'
        },
        {
          code: { text: 'Heart Rate', coding: [{ system: 'http://loinc.org', code: '8867-4', display: 'Heart Rate' }] },
          valueQuantity: { value: 72, unit: 'bpm' },
          status: 'final'
        }
      ],
      createdBy: drAnkit._id
    });

    // Priya's Records
    await Record.create({
      patientId: priya._id,
      category: 'lab-report',
      description: 'HbA1c Test — Diabetes Monitoring',
      fileMetadata: {
        fileName: 'HbA1c_Report_2024.pdf',
        fileSize: 198000
      },
      observations: [
        {
          code: { text: 'HbA1c', coding: [{ system: 'http://loinc.org', code: '4548-4', display: 'HbA1c' }] },
          valueQuantity: { value: 6.8, unit: '%' },
          status: 'final'
        }
      ],
      createdBy: priya._id
    });

    await Record.create({
      patientId: priya._id,
      category: 'prescription',
      description: 'Diabetes Management Prescription',
      fileMetadata: {
        fileName: 'Diabetes_Rx.pdf',
        fileSize: 95000
      },
      medications: [
        {
          status: 'active',
          medicationCodeableConcept: { text: 'Metformin 500mg' },
          dosageInstruction: [{ text: 'Take 1 tablet twice daily with meals', timing: 'Twice daily', route: 'Oral' }],
          requester: 'Dr. Sneha Patel'
        }
      ],
      createdBy: drSneha._id
    });

    console.log('   ✅ Created sample records for Rohit (3) & Priya (2)');

    // ============================================
    // Create Sample Consents
    // ============================================

    console.log('🔐 Creating sample consents...');

    // Rohit grants consent to Dr. Ankit
    const consent1 = new Consent({
      patientId: rohit._id,
      grantedTo: drAnkit._id,
      dataTypes: ['Patient', 'Observation', 'MedicationRequest', 'DocumentReference'],
      purpose: 'treatment',
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days from now
    });
    consent1.addLogEntry('granted', rohit._id, 'Consent granted to Dr. Ankit Mehta for treatment');
    await consent1.save();

    // Rohit grants consent to SecureLife Insurance
    const consent2 = new Consent({
      patientId: rohit._id,
      grantedTo: insurance._id,
      dataTypes: ['All'],
      purpose: 'insurance-claim',
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    });
    consent2.addLogEntry('granted', rohit._id, 'Consent granted to SecureLife Insurance for claim verification');
    await consent2.save();

    console.log('   ✅ Created consents: Rohit → Dr. Ankit, Rohit → SecureLife');

    // ============================================
    // Create Sample Notifications
    // ============================================

    console.log('🔔 Creating sample notifications...');

    await Notification.create([
      {
        userId: drAnkit._id,
        message: 'Patient Rohit Dake has granted you access to their medical data for treatment.',
        type: 'access_granted',
        relatedConsent: consent1._id,
        fromUser: rohit._id
      },
      {
        userId: insurance._id,
        message: 'Patient Rohit Dake has granted you access to their medical data for insurance claim verification.',
        type: 'access_granted',
        relatedConsent: consent2._id,
        fromUser: rohit._id
      },
      {
        userId: rohit._id,
        message: 'Your consent to Dr. Ankit Mehta has been created. They can now access your medical data.',
        type: 'system',
        fromUser: drAnkit._id
      }
    ]);

    console.log('   ✅ Created sample notifications');

    // ============================================
    // Print summary
    // ============================================

    console.log(`
╔══════════════════════════════════════════════════╗
║   ✅ Database seeded successfully!               ║
╠══════════════════════════════════════════════════╣
║                                                  ║
║   Test Accounts (password: password123):         ║
║                                                  ║
║   👤 Patient:    rohit@patient.com               ║
║   👤 Patient:    priya@patient.com               ║
║   🩺 Doctor:     ankit@doctor.com                ║
║   🩺 Doctor:     sneha@doctor.com                ║
║   🏢 Insurance:  claims@securelife.com           ║
║                                                  ║
║   Sample FHIR data includes:                     ║
║   - 2 Patient profiles                           ║
║   - 5 Medical records (lab, Rx, notes)           ║
║   - 2 Active consents (with blockchain log)      ║
║   - 3 Notifications                              ║
║                                                  ║
╚══════════════════════════════════════════════════╝
    `);

    // Print sample FHIR JSON
    console.log('\n📋 Sample FHIR Patient JSON:');
    console.log(JSON.stringify(rohitPatient.toFHIR(), null, 2));

    console.log('\n📋 Sample FHIR Observation:');
    console.log(JSON.stringify({
      resourceType: 'Observation',
      id: 'obs-001',
      status: 'final',
      code: {
        text: 'Blood Pressure',
        coding: [{ system: 'http://loinc.org', code: '85354-9', display: 'Blood Pressure' }]
      },
      subject: { reference: `Patient/${rohit._id}` },
      valueString: '130/85 mmHg',
      effectiveDateTime: new Date().toISOString()
    }, null, 2));

    console.log('\n📋 Sample FHIR MedicationRequest:');
    console.log(JSON.stringify({
      resourceType: 'MedicationRequest',
      id: 'med-001',
      status: 'active',
      intent: 'order',
      medicationCodeableConcept: {
        text: 'Amlodipine 5mg',
        coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code: '197361', display: 'Amlodipine 5mg' }]
      },
      subject: { reference: `Patient/${rohit._id}` },
      dosageInstruction: [{ text: 'Take 1 tablet daily in the morning' }],
      authoredOn: new Date().toISOString()
    }, null, 2));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seedDatabase();
