const mongoose = require('mongoose');
const Grievance = require('../models/Grievance');

const PENDING_STATUSES = ['Submitted', 'Assigned', 'In Progress'];
const RESOLVED_STATUSES = ['Resolved', 'Closed'];

exports.getAnalyticsReport = async (req, res, next) => {
  try {
    const matchScope = {};
    if (req.user.role === 'officer') {
      const deptId = req.user.department?._id || req.user.department;
      if (deptId) {
        matchScope.$or = [
          { assignedOfficer: new mongoose.Types.ObjectId(req.user._id) },
          { department: new mongoose.Types.ObjectId(deptId) },
        ];
      } else {
        matchScope.assignedOfficer = new mongoose.Types.ObjectId(req.user._id);
      }
    }

    const [
      overviewAgg,
      statusAgg,
      pendingByDepartmentAgg,
      pendingByPriorityAgg,
      pendingByCategoryAgg,
      resolutionByDepartmentAgg,
      resolutionByCategoryAgg,
      dailyTrendAgg,
    ] = await Promise.all([
      // 1. Overall KPIs + overall average resolution time
      Grievance.aggregate([
        { $match: matchScope },
        {
          $project: {
            status: 1,
            isPending: { $in: ['$status', PENDING_STATUSES] },
            isResolved: { $in: ['$status', RESOLVED_STATUSES] },
            resolutionHours: {
              $cond: [
                { $ne: ['$resolvedAt', null] },
                { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
                null,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalGrievances: { $sum: 1 },
            pendingCount: { $sum: { $cond: ['$isPending', 1, 0] } },
            resolvedCount: { $sum: { $cond: ['$isResolved', 1, 0] } },
            rejectedCount: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
            avgResolutionHours: { $avg: '$resolutionHours' },
            minResolutionHours: { $min: '$resolutionHours' },
            maxResolutionHours: { $max: '$resolutionHours' },
          },
        },
      ]),

      // 2. Count by status
      Grievance.aggregate([
        { $match: matchScope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
        { $sort: { count: -1 } },
      ]),

      // 3. Pending & total counts by Department
      Grievance.aggregate([
        { $match: matchScope },
        {
          $lookup: {
            from: 'departments',
            localField: 'department',
            foreignField: '_id',
            as: 'deptInfo',
          },
        },
        { $unwind: { path: '$deptInfo', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$department',
            departmentName: { $first: { $ifNull: ['$deptInfo.name', 'Unassigned'] } },
            departmentCode: { $first: { $ifNull: ['$deptInfo.code', 'N/A'] } },
            slaHours: { $first: { $ifNull: ['$deptInfo.slaHours', 48] } },
            totalCount: { $sum: 1 },
            pendingCount: {
              $sum: { $cond: [{ $in: ['$status', PENDING_STATUSES] }, 1, 0] },
            },
            submittedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Submitted'] }, 1, 0] },
            },
            assignedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Assigned'] }, 1, 0] },
            },
            inProgressCount: {
              $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
            },
            resolvedCount: {
              $sum: { $cond: [{ $in: ['$status', RESOLVED_STATUSES] }, 1, 0] },
            },
          },
        },
        { $sort: { pendingCount: -1, totalCount: -1 } },
      ]),

      // 4. Pending counts by Priority
      Grievance.aggregate([
        { $match: { ...matchScope, status: { $in: PENDING_STATUSES } } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $project: { _id: 0, priority: '$_id', count: 1 } },
      ]),

      // 5. Pending counts by Category
      Grievance.aggregate([
        { $match: matchScope },
        {
          $group: {
            _id: '$category',
            totalCount: { $sum: 1 },
            pendingCount: {
              $sum: { $cond: [{ $in: ['$status', PENDING_STATUSES] }, 1, 0] },
            },
            resolvedCount: {
              $sum: { $cond: [{ $in: ['$status', RESOLVED_STATUSES] }, 1, 0] },
            },
          },
        },
        { $project: { _id: 0, category: '$_id', totalCount: 1, pendingCount: 1, resolvedCount: 1 } },
        { $sort: { pendingCount: -1, totalCount: -1 } },
      ]),

      // 6. Resolution-time report by Department (with SLA comparison)
      Grievance.aggregate([
        { $match: { ...matchScope, resolvedAt: { $ne: null } } },
        {
          $lookup: {
            from: 'departments',
            localField: 'department',
            foreignField: '_id',
            as: 'deptInfo',
          },
        },
        { $unwind: { path: '$deptInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            department: 1,
            departmentName: { $ifNull: ['$deptInfo.name', 'Unassigned'] },
            departmentCode: { $ifNull: ['$deptInfo.code', 'N/A'] },
            slaHours: { $ifNull: ['$deptInfo.slaHours', 48] },
            resolutionHours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000],
            },
          },
        },
        {
          $project: {
            department: 1,
            departmentName: 1,
            departmentCode: 1,
            slaHours: 1,
            resolutionHours: 1,
            withinSla: { $lte: ['$resolutionHours', '$slaHours'] },
          },
        },
        {
          $group: {
            _id: '$department',
            departmentName: { $first: '$departmentName' },
            departmentCode: { $first: '$departmentCode' },
            slaHours: { $first: '$slaHours' },
            resolvedCount: { $sum: 1 },
            withinSlaCount: { $sum: { $cond: ['$withinSla', 1, 0] } },
            avgResolutionHours: { $avg: '$resolutionHours' },
            minResolutionHours: { $min: '$resolutionHours' },
            maxResolutionHours: { $max: '$resolutionHours' },
          },
        },
        {
          $project: {
            _id: 0,
            departmentId: '$_id',
            departmentName: 1,
            departmentCode: 1,
            slaHours: 1,
            resolvedCount: 1,
            withinSlaCount: 1,
            slaComplianceRate: {
              $round: [{ $multiply: [{ $divide: ['$withinSlaCount', '$resolvedCount'] }, 100] }, 1],
            },
            avgResolutionHours: { $round: ['$avgResolutionHours', 2] },
            minResolutionHours: { $round: ['$minResolutionHours', 2] },
            maxResolutionHours: { $round: ['$maxResolutionHours', 2] },
          },
        },
        { $sort: { avgResolutionHours: 1 } },
      ]),

      // 7. Resolution-time report by Category
      Grievance.aggregate([
        { $match: { ...matchScope, resolvedAt: { $ne: null } } },
        {
          $project: {
            category: 1,
            resolutionHours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000],
            },
          },
        },
        {
          $group: {
            _id: '$category',
            resolvedCount: { $sum: 1 },
            avgResolutionHours: { $avg: '$resolutionHours' },
            minResolutionHours: { $min: '$resolutionHours' },
            maxResolutionHours: { $max: '$resolutionHours' },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id',
            resolvedCount: 1,
            avgResolutionHours: { $round: ['$avgResolutionHours', 2] },
            minResolutionHours: { $round: ['$minResolutionHours', 2] },
            maxResolutionHours: { $round: ['$maxResolutionHours', 2] },
          },
        },
        { $sort: { avgResolutionHours: 1 } },
      ]),

      // 8. Daily submission vs resolution trend (last 14 days of activity)
      Grievance.aggregate([
        { $match: matchScope },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            submitted: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $in: ['$status', RESOLVED_STATUSES] }, 1, 0] } },
          },
        },
        { $project: { _id: 0, date: '$_id', submitted: 1, resolved: 1 } },
        { $sort: { date: 1 } },
        { $limit: 14 },
      ]),
    ]);

    const rawOverview = overviewAgg[0] || {
      totalGrievances: 0,
      pendingCount: 0,
      resolvedCount: 0,
      rejectedCount: 0,
      avgResolutionHours: 0,
      minResolutionHours: 0,
      maxResolutionHours: 0,
    };

    const overview = {
      totalGrievances: rawOverview.totalGrievances,
      pendingCount: rawOverview.pendingCount,
      resolvedCount: rawOverview.resolvedCount,
      rejectedCount: rawOverview.rejectedCount,
      avgResolutionHours: rawOverview.avgResolutionHours
        ? Number(rawOverview.avgResolutionHours.toFixed(2))
        : 0,
      minResolutionHours: rawOverview.minResolutionHours
        ? Number(rawOverview.minResolutionHours.toFixed(2))
        : 0,
      maxResolutionHours: rawOverview.maxResolutionHours
        ? Number(rawOverview.maxResolutionHours.toFixed(2))
        : 0,
    };

    res.json({
      overview,
      byStatus: statusAgg,
      pendingByDepartment: pendingByDepartmentAgg,
      pendingByPriority: pendingByPriorityAgg,
      pendingByCategory: pendingByCategoryAgg,
      resolutionByDepartment: resolutionByDepartmentAgg,
      resolutionByCategory: resolutionByCategoryAgg,
      dailyTrend: dailyTrendAgg,
    });
  } catch (err) {
    next(err);
  }
};
