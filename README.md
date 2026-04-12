# HealthBridge — Healthcare Interoperability Platform

A secure, consent-based system for sharing patient medical records between patients, doctors, and insurance providers using **FHIR-compliant JSON** structures.

![FHIR](https://img.shields.io/badge/FHIR-R4-blue) ![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![MongoDB](https://img.shields.io/badge/MongoDB-7.0-success) ![JWT](https://img.shields.io/badge/Auth-JWT-orange)

---

## 🏗 Architecture

```
healthcare-interop/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js     # Signup, Login, Profile
│   │   ├── patientController.js  # FHIR Patient CRUD
│   │   ├── consentController.js  # Consent management
│   │   ├── recordController.js   # Record access (consent-gated)
│   │   └── notificationController.js
│   ├── middleware/
│   │   └── auth.js               # JWT + RBAC middleware
│   ├── models/
│   │   ├── User.js               # User auth model
│   │   ├── Patient.js            # FHIR Patient resource
│   │   ├── Consent.js            # Consent with blockchain log
│   │   ├── Record.js             # FHIR DocumentReference
│   │   ├── AuditLog.js           # Access audit trail
│   │   └── Notification.js       # In-app notifications
│   ├── routes/
│   │   ├── auth.js
│   │   ├── patient.js
│   │   ├── consent.js
│   │   ├── records.js
│   │   └── notifications.js
│   ├── seed/
│   │   └── sampleData.js         # Database seeder
│   ├── server.js                 # Express entry point
│   ├── .env                      # Environment variables
│   └── package.json
├── frontend/
│   ├── css/
│   │   └── style.css             # Design system
│   ├── js/
│   │   ├── api.js                # Fetch wrapper + JWT
│   │   ├── auth.js               # Login/Signup logic
│   │   ├── patient.js            # Patient dashboard
│   │   ├── doctor.js             # Doctor dashboard
│   │   └── insurance.js          # Insurance dashboard
│   ├── index.html                # Login/Signup page
│   ├── patient-dashboard.html
│   ├── doctor-dashboard.html
│   └── insurance-dashboard.html
├── CLAUDE.md
└── README.md
```

---

## 🚀 Setup Instructions

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** (local install or MongoDB Atlas)

### Step 1: Configure Environment

Edit `backend/.env` and set your MongoDB connection string:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/healthcare-interop?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
ENCRYPTION_KEY=your_32_char_encryption_key_here
```

> **For local MongoDB**: Use `MONGO_URI=mongodb://localhost:27017/healthcare-interop`

### Step 2: Install Dependencies

```bash
cd backend
npm install
```

### Step 3: Seed the Database (Optional)

```bash
npm run seed
```

This creates sample users, FHIR patient profiles, medical records, and consents.

### Step 4: Start the Server

```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

The server will start at **http://localhost:5000**

### Step 5: Open the App

Navigate to **http://localhost:5000** in your browser.

---

## 🔑 Test Accounts

After running the seed script, you can log in with:

| Role | Email | Password |
|------|-------|----------|
| 👤 Patient | `rohit@patient.com` | `password123` |
| 👤 Patient | `priya@patient.com` | `password123` |
| 🩺 Doctor | `ankit@doctor.com` | `password123` |
| 🩺 Doctor | `sneha@doctor.com` | `password123` |
| 🏢 Insurance | `claims@securelife.com` | `password123` |

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user profile |

### Patient (Patient role only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/patients/profile` | Get FHIR patient profile |
| PUT | `/api/patients/profile` | Update patient profile |
| POST | `/api/patients/records` | Upload medical record |
| GET | `/api/patients/records` | List patient records |
| GET | `/api/patients/health-suggestions` | AI health tips |

### Consent
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/consent/grant` | Grant consent (Patient) |
| PUT | `/api/consent/revoke/:id` | Revoke consent (Patient) |
| GET | `/api/consent/my-consents` | View my consents (Patient) |
| GET | `/api/consent/received` | View received consents (Doctor/Insurance) |

### Records (Doctor/Insurance)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/records/request-access` | Request patient access |
| GET | `/api/records/patient/:id` | View patient records (consent-gated) |
| GET | `/api/records/search-patients` | Search patients |
| GET | `/api/records/audit-log` | View audit trail |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get notifications |
| PUT | `/api/notifications/:id/read` | Mark as read |
| PUT | `/api/notifications/read-all` | Mark all as read |

---

## 🔒 Security Features

- **JWT Authentication** with 7-day expiry
- **Role-Based Access Control** (Patient, Doctor, Insurance)
- **Consent-Gated Data Access** — records only shared if valid consent exists
- **Blockchain-Style Consent Log** — SHA256 hash chaining for tamper-proof audit trail
- **Comprehensive Audit Logging** — every data access is logged

---

## 📋 FHIR Data Models

The platform uses FHIR R4-compliant JSON structures:

### Patient Resource
```json
{
  "resourceType": "Patient",
  "id": "123",
  "name": [{ "given": ["Rohit"], "family": "Dake" }],
  "gender": "male",
  "birthDate": "1998-05-15",
  "telecom": [{ "system": "phone", "value": "+91-9876543210" }],
  "address": [{ "city": "Pune", "state": "Maharashtra" }]
}
```

### Observation Resource
```json
{
  "resourceType": "Observation",
  "code": { "text": "Blood Pressure" },
  "valueString": "130/85 mmHg",
  "status": "final"
}
```

### MedicationRequest Resource
```json
{
  "resourceType": "MedicationRequest",
  "status": "active",
  "medicationCodeableConcept": { "text": "Amlodipine 5mg" },
  "dosageInstruction": [{ "text": "Take 1 tablet daily" }]
}
```

---

## 🧪 Testing with Postman

1. **Signup**: `POST http://localhost:5000/api/auth/signup` with body:
   ```json
   { "name": "Test User", "email": "test@test.com", "password": "password123", "role": "patient" }
   ```

2. **Login**: `POST http://localhost:5000/api/auth/login` — copy the `token` from response.

3. **Use Token**: Add header `Authorization: Bearer <token>` to all subsequent requests.

4. **Test Consent Flow**:
   - Login as patient → Grant consent to a doctor
   - Login as doctor → View patient records (should succeed)
   - Login as patient → Revoke consent
   - Login as doctor → View patient records (should fail with 403)

---

## ✨ Optional Features Included

- **🔗 Blockchain-Style Consent Log**: Each consent action is hashed and chained using SHA256, creating an immutable audit trail. Log integrity can be verified.
- **🤖 AI Health Suggestions**: Mock AI-powered health tips based on patient data (blood group, medical history, active medications).
