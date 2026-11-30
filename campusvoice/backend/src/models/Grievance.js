const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'],
      required: true,
    },
    remark: {
      type: String,
      trim: true,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const grievanceSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 3000,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'],
      default: 'Submitted',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    complainant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

grievanceSchema.index({ complainant: 1, createdAt: -1 });
grievanceSchema.index({ assignedOfficer: 1, status: 1 });
grievanceSchema.index({ department: 1, status: 1 });
grievanceSchema.index({ category: 1, priority: 1 });

grievanceSchema.pre('save', async function generateTicketId(next) {
  if (this.ticketId) return next();
  const year = new Date().getFullYear();
  const count = await this.constructor.countDocuments();
  const seq = String(count + 1).padStart(4, '0');
  const randomSuffix = Math.floor(10 + Math.random() * 90);
  this.ticketId = `CV-${year}-${seq}-${randomSuffix}`;
  next();
});

module.exports = mongoose.model('Grievance', grievanceSchema);
