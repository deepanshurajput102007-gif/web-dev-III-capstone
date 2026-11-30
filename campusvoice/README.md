# CampusVoice – Grievance Management System

A full-stack MERN + Socket.IO web application where students and staff submit campus grievances that are automatically routed to responsible departments, updated with officer remarks, tracked via live notifications, and analyzed using MongoDB aggregation pipelines.

## Tech Stack

- **Backend**: Express, Mongoose, Dotenv, Bcrypt, JSON Web Token (`jsonwebtoken`), Socket.IO
- **Frontend**: React, React Router DOM (`react-router-dom`), Fetch API, Context API, `socket.io-client`
- **Database**: MongoDB (`User`, `Grievance`, `Department`, `Notification` collections)

## Features

1. **Role-Based Access Control** (`complainant`, `officer`, `admin`) using JWT authentication and `bcrypt` password hashing.
2. **Grievance Submission & Auto-Assignment**: Complainants submit grievances with category, priority, optional campus location, and description. The backend matches the category to the responsible `Department` and auto-assigns its designated `officer`, recording full `statusHistory`.
3. **Officer Status & Remark Updates**: Department officers (and admins) update ticket statuses (`Assigned`, `In Progress`, `Resolved`, `Closed`, `Rejected`) with remarks appended to `statusHistory`.
4. **Real-Time Live Notifications**: Every status change persists a `Notification` document and emits `notification:new` and `grievance:updated` over Socket.IO directly to the complainant's authenticated socket room.
5. **MongoDB Aggregation Reports**: Pending-count breakdowns (by department, status, priority, category) and resolution-time analytics (average/min/max resolution hours and SLA compliance rates).

## Quick Start

### 1. Start MongoDB
Ensure MongoDB is running on `mongodb://127.0.0.1:27017` (or set `MONGO_URI` in `backend/.env`).

### 2. Install Dependencies
```bash
cd campusvoice
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed Sample Data
```bash
npm run seed
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 (Backend on http://localhost:5000)
npm run dev:backend

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev:frontend
```

## Demo Accounts (Password: `password123`)

| Role | Email | Notes |
| --- | --- | --- |
| Complainant (Student) | `student@campusvoice.edu` | Submit grievances & view live notifications |
| Complainant (Staff) | `staff@campusvoice.edu` | Submit grievances |
| Officer (IT & Network) | `officer.it@campusvoice.edu` | Handle IT & LMS grievances |
| Officer (Hostel & Mess) | `officer.hostel@campusvoice.edu` | Handle Hostel & Sanitation grievances |
| Admin | `admin@campusvoice.edu` | Manage departments, reassign tickets, view all reports |
