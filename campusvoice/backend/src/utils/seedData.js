const User = require('../models/User');
const Department = require('../models/Department');
const Grievance = require('../models/Grievance');
const Notification = require('../models/Notification');

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000);
}

async function seedDatabase({ reset = true } = {}) {
  if (reset) {
    await Promise.all([
      Notification.deleteMany({}),
      Grievance.deleteMany({}),
      Department.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // 1. Create Admin & Complainants & Officers
  const admin = await User.create({
    name: 'Dr. Kavita Sharma',
    email: 'admin@campusvoice.edu',
    password: 'password123',
    role: 'admin',
    userType: 'administration',
    campusId: 'ADM-001',
  });

  const officerIT = await User.create({
    name: 'Rohan Mehta',
    email: 'officer.it@campusvoice.edu',
    password: 'password123',
    role: 'officer',
    userType: 'staff',
    campusId: 'OFF-IT-101',
  });

  const officerHostel = await User.create({
    name: 'Priya Nair',
    email: 'officer.hostel@campusvoice.edu',
    password: 'password123',
    role: 'officer',
    userType: 'staff',
    campusId: 'OFF-HST-102',
  });

  const officerAcademic = await User.create({
    name: 'Prof. Arvind Iyer',
    email: 'officer.academic@campusvoice.edu',
    password: 'password123',
    role: 'officer',
    userType: 'faculty',
    campusId: 'OFF-ACD-103',
  });

  const officerEstate = await User.create({
    name: 'Vikram Singh',
    email: 'officer.estate@campusvoice.edu',
    password: 'password123',
    role: 'officer',
    userType: 'staff',
    campusId: 'OFF-EST-104',
  });

  const student1 = await User.create({
    name: 'Deepanshu Verma',
    email: 'student@campusvoice.edu',
    password: 'password123',
    role: 'complainant',
    userType: 'student',
    campusId: '2501730434',
  });

  const staff1 = await User.create({
    name: 'Sneha Kulkarni',
    email: 'staff@campusvoice.edu',
    password: 'password123',
    role: 'complainant',
    userType: 'staff',
    campusId: 'STF-204',
  });

  // 2. Create Departments & link Officers
  const deptIT = await Department.create({
    name: 'IT & Network Services',
    code: 'ITNS',
    description: 'Handles campus Wi-Fi, LMS portal, lab computers, and official email issues.',
    categories: ['IT & Wi-Fi', 'Portal & LMS'],
    officer: officerIT._id,
    slaHours: 24,
  });

  const deptHostel = await Department.create({
    name: 'Hostel & Mess Welfare',
    code: 'HMW',
    description: 'Addresses hostel room repairs, mess hygiene, and drinking water complaints.',
    categories: ['Hostel & Mess', 'Sanitation'],
    officer: officerHostel._id,
    slaHours: 36,
  });

  const deptAcademic = await Department.create({
    name: 'Academic & Examination Cell',
    code: 'AEC',
    description: 'Manages exam scheduling, grade discrepancies, and library access.',
    categories: ['Academic & Exams', 'Library'],
    officer: officerAcademic._id,
    slaHours: 48,
  });

  const deptEstate = await Department.create({
    name: 'Campus Infrastructure & Security',
    code: 'CIS',
    description: 'Covers classroom facilities, electrical repairs, parking, and campus transport.',
    categories: ['Infrastructure & Maintenance', 'Transport & Security', 'General'],
    officer: officerEstate._id,
    slaHours: 48,
  });

  await Promise.all([
    User.findByIdAndUpdate(officerIT._id, { department: deptIT._id }),
    User.findByIdAndUpdate(officerHostel._id, { department: deptHostel._id }),
    User.findByIdAndUpdate(officerAcademic._id, { department: deptAcademic._id }),
    User.findByIdAndUpdate(officerEstate._id, { department: deptEstate._id }),
  ]);

  // 3. Seed realistic Grievances with backdated timestamps for aggregation analytics
  const sampleGrievances = [
    {
      ticketId: 'CV-2026-1001',
      title: 'Intermittent Wi-Fi dropouts in Block C 3rd Floor',
      description:
        'Wi-Fi disconnects every 15 minutes in Lecture Hall C-301 to C-305 during morning sessions.',
      category: 'IT & Wi-Fi',
      priority: 'High',
      status: 'In Progress',
      location: 'Academic Block C, 3rd Floor',
      complainant: student1._id,
      department: deptIT._id,
      assignedOfficer: officerIT._id,
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(4),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: student1._id,
          updatedAt: hoursAgo(18),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Rohan Mehta (IT & Network Services).',
          updatedBy: student1._id,
          updatedAt: hoursAgo(18),
        },
        {
          status: 'In Progress',
          remark: 'Network team inspected access point AP-C3; firmware update and channel realignment underway.',
          updatedBy: officerIT._id,
          updatedAt: hoursAgo(4),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1002',
      title: 'Water purifier malfunction in Boys Hostel 2',
      description:
        'The RO water cooler near the 2nd-floor staircase is leaking and dispensing warm water.',
      category: 'Hostel & Mess',
      priority: 'Urgent',
      status: 'Assigned',
      location: 'Boys Hostel 2, 2nd Floor',
      complainant: student1._id,
      department: deptHostel._id,
      assignedOfficer: officerHostel._id,
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(10),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: student1._id,
          updatedAt: hoursAgo(10),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Priya Nair (Hostel & Mess Welfare).',
          updatedBy: student1._id,
          updatedAt: hoursAgo(10),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1003',
      title: 'Projector HDMI port damaged in Seminar Room 2',
      description:
        'Faculty are unable to connect laptops to the ceiling projector during afternoon tutorials.',
      category: 'Infrastructure & Maintenance',
      priority: 'Medium',
      status: 'Resolved',
      location: 'Main Building, Seminar Room 2',
      complainant: staff1._id,
      department: deptEstate._id,
      assignedOfficer: officerEstate._id,
      createdAt: hoursAgo(72),
      resolvedAt: hoursAgo(44),
      updatedAt: hoursAgo(44),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(72),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Vikram Singh (Campus Infrastructure & Security).',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(72),
        },
        {
          status: 'In Progress',
          remark: 'AV technician ordered replacement wall-plate HDMI coupler.',
          updatedBy: officerEstate._id,
          updatedAt: hoursAgo(58),
        },
        {
          status: 'Resolved',
          remark: 'Replaced HDMI port and tested with 1080p laptop output.',
          updatedBy: officerEstate._id,
          updatedAt: hoursAgo(44),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1004',
      title: 'Mid-semester attendance discrepancy in CS-304',
      description:
        'Lab attendance from October 14 was not synced on the student ERP portal.',
      category: 'Academic & Exams',
      priority: 'High',
      status: 'Resolved',
      location: 'CS Department Portal',
      complainant: student1._id,
      department: deptAcademic._id,
      assignedOfficer: officerAcademic._id,
      createdAt: hoursAgo(96),
      resolvedAt: hoursAgo(62),
      updatedAt: hoursAgo(62),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: student1._id,
          updatedAt: hoursAgo(96),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Prof. Arvind Iyer (Academic & Examination Cell).',
          updatedBy: student1._id,
          updatedAt: hoursAgo(96),
        },
        {
          status: 'Resolved',
          remark: 'Verified manual lab register with faculty and updated ERP attendance record.',
          updatedBy: officerAcademic._id,
          updatedAt: hoursAgo(62),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1005',
      title: 'LMS assignment upload failing with 502 error',
      description:
        'Students submitting PDFs larger than 5MB encounter gateway timeout on the course portal.',
      category: 'Portal & LMS',
      priority: 'Urgent',
      status: 'Resolved',
      location: 'Campus LMS Web Portal',
      complainant: staff1._id,
      department: deptIT._id,
      assignedOfficer: officerIT._id,
      createdAt: hoursAgo(48),
      resolvedAt: hoursAgo(36),
      updatedAt: hoursAgo(36),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(48),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Rohan Mehta (IT & Network Services).',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(48),
        },
        {
          status: 'Resolved',
          remark: 'Increased reverse proxy client_max_body_size to 25MB and restarted upload worker.',
          updatedBy: officerIT._id,
          updatedAt: hoursAgo(36),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1006',
      title: 'Streetlights non-functional near Gate 2 walkway',
      description:
        'Three LED poles along the evening shuttle path are completely dark after 6:30 PM.',
      category: 'Transport & Security',
      priority: 'High',
      status: 'Assigned',
      location: 'Gate 2 Shuttle Walkway',
      complainant: staff1._id,
      department: deptEstate._id,
      assignedOfficer: officerEstate._id,
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(14),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(14),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Vikram Singh (Campus Infrastructure & Security).',
          updatedBy: staff1._id,
          updatedAt: hoursAgo(14),
        },
      ],
    },
    {
      ticketId: 'CV-2026-1007',
      title: 'Reference textbooks missing from Central Library shelf 4B',
      description:
        'Multiple copies of Operating Systems Concepts show available in catalog but are absent on shelf.',
      category: 'Library',
      priority: 'Low',
      status: 'Closed',
      location: 'Central Library, 2nd Floor',
      complainant: student1._id,
      department: deptAcademic._id,
      assignedOfficer: officerAcademic._id,
      createdAt: hoursAgo(120),
      resolvedAt: hoursAgo(80),
      updatedAt: hoursAgo(75),
      statusHistory: [
        {
          status: 'Submitted',
          remark: 'Grievance submitted via CampusVoice portal.',
          updatedBy: student1._id,
          updatedAt: hoursAgo(120),
        },
        {
          status: 'Assigned',
          remark: 'Auto-assigned to Prof. Arvind Iyer (Academic & Examination Cell).',
          updatedBy: student1._id,
          updatedAt: hoursAgo(120),
        },
        {
          status: 'Resolved',
          remark: 'Books relocated from reserve desk back to shelf 4B and catalog synced.',
          updatedBy: officerAcademic._id,
          updatedAt: hoursAgo(80),
        },
        {
          status: 'Closed',
          remark: 'Confirmed available on shelf.',
          updatedBy: admin._id,
          updatedAt: hoursAgo(75),
        },
      ],
    },
  ];

  const createdGrievances = [];
  for (const item of sampleGrievances) {
    const doc = await Grievance.create(item);
    createdGrievances.push(doc);
  }

  // 4. Seed Notifications
  await Notification.insertMany([
    {
      recipient: student1._id,
      grievance: createdGrievances[0]._id,
      ticketId: createdGrievances[0].ticketId,
      title: `Grievance ${createdGrievances[0].ticketId} is now In Progress`,
      message:
        'Rohan Mehta updated "Intermittent Wi-Fi dropouts in Block C 3rd Floor" to In Progress.',
      type: 'status_change',
      statusChangedTo: 'In Progress',
      isRead: false,
      createdAt: hoursAgo(4),
    },
    {
      recipient: student1._id,
      grievance: createdGrievances[3]._id,
      ticketId: createdGrievances[3].ticketId,
      title: `Grievance ${createdGrievances[3].ticketId} is now Resolved`,
      message:
        'Prof. Arvind Iyer resolved "Mid-semester attendance discrepancy in CS-304".',
      type: 'status_change',
      statusChangedTo: 'Resolved',
      isRead: true,
      createdAt: hoursAgo(62),
    },
    {
      recipient: officerHostel._id,
      grievance: createdGrievances[1]._id,
      ticketId: createdGrievances[1].ticketId,
      title: 'New Urgent Grievance Assigned',
      message: `${createdGrievances[1].ticketId}: "Water purifier malfunction in Boys Hostel 2" has been auto-assigned to you.`,
      type: 'assignment',
      statusChangedTo: 'Assigned',
      isRead: false,
      createdAt: hoursAgo(10),
    },
  ]);

  return {
    usersCount: 7,
    departmentsCount: 4,
    grievancesCount: createdGrievances.length,
  };
}

module.exports = { seedDatabase };
