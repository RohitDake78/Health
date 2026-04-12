You are a senior full-stack developer and system architect.

I want you to build a complete full-stack prototype web application in the healthcare domain focused on interoperability using FHIR standards.

🎯 PROJECT OBJECTIVE:
Create a secure, consent-based system where patient medical records can be shared between patients, doctors, and insurance providers using FHIR-compliant JSON structures.

---

👥 USER ROLES:

1. Patient
2. Doctor (Healthcare Provider)
3. Insurance Provider (Payer)

Each role must have separate dashboards and permissions.

---

🛠 TECH STACK:
Frontend: React.js (or simple HTML/CSS/JS if faster)
Backend: Node.js + Express
Database: MongoDB
Authentication: JWT
API Style: REST (FHIR-based structure in JSON)

---

🔑 CORE FEATURES:

1. AUTHENTICATION & AUTHORIZATION:

* Signup/Login for all users
* Role-based access control
* JWT-based session management

2. PATIENT PROFILE:

* Store patient info (name, age, blood group, history)
* Upload and view medical records (PDF metadata stored in DB)

3. CONSENT MANAGEMENT SYSTEM:

* Patients can:

  * Grant access
  * Revoke access
* Consent must include:

  * Data type (Observation, MedicationRequest, etc.)
  * Duration
  * Purpose
* Store consent logs

4. FHIR DATA MODEL:
   Use FHIR-like JSON format for:

* Patient
* Observation
* MedicationRequest
* DocumentReference

Example format:
{
"resourceType": "Patient",
"id": "123",
"name": [{ "given": ["Rohit"], "family": "Dake" }],
"gender": "male"
}

5. RECORD SHARING SYSTEM:

* Doctors/insurers request access
* Access only granted if valid consent exists
* Maintain audit logs:

  * Who accessed data
  * When
  * What data

6. DASHBOARDS:

* Patient Dashboard:

  * Upload records
  * Manage consent
* Doctor Dashboard:

  * Request access
  * View patient data
* Insurance Dashboard:

  * Verify claims
  * View authorized data

7. NOTIFICATIONS:

* Notify patient when access is requested
* Notify doctor/insurer when access is granted

8. SECURITY:

* Encrypt sensitive data
* Use JWT authentication
* Protect APIs with middleware

---

📦 OUTPUT REQUIREMENTS:

1. Provide COMPLETE folder structure:

* frontend/
* backend/
* models/
* routes/
* controllers/

2. Provide key code files:

* server.js
* database connection
* models (User, Patient, Consent, Record)
* routes for:

  * auth
  * patient
  * consent
  * records

3. Provide frontend:

* Login page
* Dashboard UI (basic)
* Forms for consent and uploads

4. Provide SAMPLE FHIR JSON data

5. Add comments in code for clarity

6. Provide step-by-step instructions to run:

* npm install
* environment setup
* database setup

---

🚀 OPTIONAL (IF POSSIBLE):

* Add blockchain-style immutable consent log (basic simulation)
* Add simple AI-based health suggestion (mock)

---

IMPORTANT:

* Keep code modular and clean
* Focus on working prototype (MVP)
* Avoid overcomplication
* Ensure API endpoints are testable (Postman-ready)

---

Now generate the project step-by-step:

1. Start with architecture overview
2. Then backend setup
3. Then database models
4. Then API routes
5. Then frontend
6. Then testing guide

Do NOT skip steps. Build everything clearly and incrementally.
