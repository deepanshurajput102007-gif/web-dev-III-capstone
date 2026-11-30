const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function formatUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    userType: user.userType,
    campusId: user.campusId,
    department: user.department,
  };
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, userType, campusId } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const safeUserType = ['student', 'staff', 'faculty'].includes(userType) ? userType : 'student';

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'complainant',
      userType: safeUserType,
      campusId: (campusId || '').trim(),
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .populate('department', 'name code');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};

exports.getUsersByRole = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter)
      .select('-password')
      .populate('department', 'name code')
      .sort({ name: 1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

exports.createOfficer = async (req, res, next) => {
  try {
    const { name, email, password, departmentId, campusId } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const officer = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'officer',
      userType: 'staff',
      campusId: (campusId || '').trim(),
      department: departmentId || null,
    });

    const populated = await User.findById(officer._id).populate('department', 'name code');
    res.status(201).json({ user: formatUser(populated) });
  } catch (err) {
    next(err);
  }
};
