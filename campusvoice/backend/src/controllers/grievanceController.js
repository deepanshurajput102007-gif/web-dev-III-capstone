const Grievance = require('../models/Grievance');
const Department = require('../models/Department');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { emitToUser } = require('../socket/socketHandler');

const POPULATE_GRIEVANCE = [
  { path: 'complainant', select: 'name email userType campusId' },
  { path: 'department', select: 'name code slaHours' },
  { path: 'assignedOfficer', select: 'name email campusId' },
  { path: 'statusHistory.updatedBy', select: 'name role email' },
];

async function resolveDepartmentAndOfficer(category) {
  const escaped = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let department = await Department.findOne({
    isActive: true,
    categories: { $regex: new RegExp(`^${escaped}$`, 'i') },
  }).populate('officer', 'name email');

  if (!department) {
    department = await Department.findOne({
      isActive: true,
      categories: { $regex: /^general$/i },
    }).populate('officer', 'name email');
  }

  let officer = department?.officer || null;
  if (department && !officer) {
    officer = await User.findOne({ role: 'officer', department: department._id }).select(
      'name email'
    );
  }

  return { department, officer };
}

exports.createGrievance = async (req, res, next) => {
  try {
    const { title, description, category, priority, location } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ message: 'Title, description, and category are required' });
    }

    const { department, officer } = await resolveDepartmentAndOfficer(category.trim());
    const now = new Date();

    const statusHistory = [
      {
        status: 'Submitted',
        remark: 'Grievance submitted via CampusVoice portal.',
        updatedBy: req.user._id,
        updatedAt: now,
      },
    ];

    let initialStatus = 'Submitted';
    if (department && officer) {
      initialStatus = 'Assigned';
      statusHistory.push({
        status: 'Assigned',
        remark: `Auto-assigned to ${officer.name} (${department.name}).`,
        updatedBy: req.user._id,
        updatedAt: new Date(now.getTime() + 1),
      });
    } else if (department) {
      statusHistory.push({
        status: 'Submitted',
        remark: `Routed to ${department.name} queue (awaiting officer assignment).`,
        updatedBy: req.user._id,
        updatedAt: new Date(now.getTime() + 1),
      });
    }

    const grievance = await Grievance.create({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      priority: ['Low', 'Medium', 'High', 'Urgent'].includes(priority) ? priority : 'Medium',
      location: (location || '').trim(),
      status: initialStatus,
      complainant: req.user._id,
      department: department ? department._id : null,
      assignedOfficer: officer ? officer._id : null,
      statusHistory,
    });

    const populated = await Grievance.findById(grievance._id).populate(POPULATE_GRIEVANCE);
    const io = req.app.get('io');

    if (officer) {
      const officerNote = await Notification.create({
        recipient: officer._id,
        grievance: grievance._id,
        ticketId: grievance.ticketId,
        title: `New ${grievance.priority} Grievance Assigned`,
        message: `${grievance.ticketId}: "${grievance.title}" (${grievance.category}) has been auto-assigned to you.`,
        type: 'assignment',
        statusChangedTo: initialStatus,
      });

      emitToUser(io, officer._id, 'notification:new', officerNote);
      emitToUser(io, officer._id, 'grievance:created', populated);
    }

    res.status(201).json({ grievance: populated });
  } catch (err) {
    next(err);
  }
};

exports.getGrievances = async (req, res, next) => {
  try {
    const { status, priority, category, department, search } = req.query;
    const query = {};

    if (req.user.role === 'complainant') {
      query.complainant = req.user._id;
    } else if (req.user.role === 'officer') {
      const deptId = req.user.department?._id || req.user.department;
      query.$or = deptId
        ? [{ assignedOfficer: req.user._id }, { department: deptId }]
        : [{ assignedOfficer: req.user._id }];
    }

    if (status && status !== 'All') {
      query.status = status;
    }
    if (priority && priority !== 'All') {
      query.priority = priority;
    }
    if (category && category !== 'All') {
      query.category = category;
    }
    if (department && department !== 'All' && req.user.role === 'admin') {
      query.department = department;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ title: regex }, { description: regex }, { ticketId: regex }, { category: regex }],
      });
    }

    const grievances = await Grievance.find(query)
      .populate(POPULATE_GRIEVANCE)
      .sort({ createdAt: -1 });

    res.json({ grievances });
  } catch (err) {
    next(err);
  }
};

exports.getGrievanceById = async (req, res, next) => {
  try {
    const grievance = await Grievance.findById(req.params.id).populate(POPULATE_GRIEVANCE);
    if (!grievance) {
      return res.status(404).json({ message: 'Grievance not found' });
    }

    const userId = String(req.user._id);
    const isComplainantOwner = String(grievance.complainant?._id) === userId;
    const isAssignedOfficer = String(grievance.assignedOfficer?._id) === userId;
    const userDeptId = req.user.department ? String(req.user.department._id || req.user.department) : null;
    const isSameDeptOfficer =
      req.user.role === 'officer' &&
      userDeptId &&
      grievance.department &&
      String(grievance.department._id) === userDeptId;

    if (
      req.user.role !== 'admin' &&
      !isComplainantOwner &&
      !isAssignedOfficer &&
      !isSameDeptOfficer
    ) {
      return res.status(403).json({ message: 'You are not authorized to view this grievance' });
    }

    res.json({ grievance });
  } catch (err) {
    next(err);
  }
};

exports.updateGrievanceStatus = async (req, res, next) => {
  try {
    const { status, remark } = req.body;
    const allowedStatuses = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Valid status is required' });
    }

    const grievance = await Grievance.findById(req.params.id);
    if (!grievance) {
      return res.status(404).json({ message: 'Grievance not found' });
    }

    if (req.user.role === 'officer') {
      const userId = String(req.user._id);
      const userDeptId = req.user.department ? String(req.user.department._id || req.user.department) : null;
      const canHandle =
        String(grievance.assignedOfficer) === userId ||
        (userDeptId && String(grievance.department) === userDeptId);
      if (!canHandle) {
        return res.status(403).json({ message: 'You can only update grievances for your department' });
      }
      if (!grievance.assignedOfficer) {
        grievance.assignedOfficer = req.user._id;
      }
    }

    const previousStatus = grievance.status;
    const cleanRemark = (remark || '').trim() || `Status updated from ${previousStatus} to ${status}.`;

    grievance.status = status;
    grievance.statusHistory.push({
      status,
      remark: cleanRemark,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });

    if (status === 'Resolved' || status === 'Closed') {
      if (!grievance.resolvedAt) {
        grievance.resolvedAt = new Date();
      }
    } else {
      grievance.resolvedAt = null;
    }

    await grievance.save();

    const populated = await Grievance.findById(grievance._id).populate(POPULATE_GRIEVANCE);
    const io = req.app.get('io');

    // Live notification to the complainant on every status change
    const notification = await Notification.create({
      recipient: grievance.complainant,
      grievance: grievance._id,
      ticketId: grievance.ticketId,
      title: `Grievance ${grievance.ticketId} is now ${status}`,
      message: `${req.user.name} updated "${grievance.title}" to ${status}. Remark: ${cleanRemark}`,
      type: 'status_change',
      statusChangedTo: status,
    });

    emitToUser(io, grievance.complainant, 'notification:new', notification);
    emitToUser(io, grievance.complainant, 'grievance:updated', populated);

    if (
      grievance.assignedOfficer &&
      String(grievance.assignedOfficer) !== String(req.user._id)
    ) {
      emitToUser(io, grievance.assignedOfficer, 'grievance:updated', populated);
    }

    res.json({ grievance: populated, notification });
  } catch (err) {
    next(err);
  }
};

exports.reassignGrievance = async (req, res, next) => {
  try {
    const { departmentId, officerId, remark } = req.body;
    const grievance = await Grievance.findById(req.params.id);
    if (!grievance) {
      return res.status(404).json({ message: 'Grievance not found' });
    }

    let deptName = '';
    if (departmentId) {
      const dept = await Department.findById(departmentId);
      if (!dept) return res.status(404).json({ message: 'Department not found' });
      grievance.department = dept._id;
      deptName = dept.name;
    }

    let officerName = 'Department Queue';
    if (officerId) {
      const officer = await User.findById(officerId);
      if (!officer || officer.role !== 'officer') {
        return res.status(400).json({ message: 'Valid department officer is required' });
      }
      grievance.assignedOfficer = officer._id;
      officerName = officer.name;
      if (grievance.status === 'Submitted') {
        grievance.status = 'Assigned';
      }
    }

    const noteText =
      (remark || '').trim() ||
      `Reassigned to ${officerName}${deptName ? ` (${deptName})` : ''} by Admin.`;

    grievance.statusHistory.push({
      status: grievance.status,
      remark: noteText,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });

    await grievance.save();
    const populated = await Grievance.findById(grievance._id).populate(POPULATE_GRIEVANCE);
    const io = req.app.get('io');

    const compNote = await Notification.create({
      recipient: grievance.complainant,
      grievance: grievance._id,
      ticketId: grievance.ticketId,
      title: `Grievance ${grievance.ticketId} Reassigned`,
      message: noteText,
      type: 'assignment',
      statusChangedTo: grievance.status,
    });
    emitToUser(io, grievance.complainant, 'notification:new', compNote);
    emitToUser(io, grievance.complainant, 'grievance:updated', populated);

    if (grievance.assignedOfficer) {
      const offNote = await Notification.create({
        recipient: grievance.assignedOfficer,
        grievance: grievance._id,
        ticketId: grievance.ticketId,
        title: `Grievance ${grievance.ticketId} Assigned to You`,
        message: `"${grievance.title}" (${grievance.priority}) was assigned to you.`,
        type: 'assignment',
        statusChangedTo: grievance.status,
      });
      emitToUser(io, grievance.assignedOfficer, 'notification:new', offNote);
      emitToUser(io, grievance.assignedOfficer, 'grievance:updated', populated);
    }

    res.json({ grievance: populated });
  } catch (err) {
    next(err);
  }
};
