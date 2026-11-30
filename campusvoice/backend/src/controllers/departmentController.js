const Department = require('../models/Department');
const User = require('../models/User');

exports.getDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true })
      .populate('officer', 'name email campusId')
      .sort({ name: 1 });
    res.json({ departments });
  } catch (err) {
    next(err);
  }
};

exports.getCategories = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true })
      .populate('officer', 'name email')
      .sort({ name: 1 });

    const categoryMap = [];
    for (const dept of departments) {
      for (const category of dept.categories) {
        categoryMap.push({
          category,
          departmentId: dept._id,
          departmentName: dept.name,
          departmentCode: dept.code,
          officerName: dept.officer ? dept.officer.name : 'Unassigned',
          slaHours: dept.slaHours,
        });
      }
    }

    res.json({ categories: categoryMap });
  } catch (err) {
    next(err);
  }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, categories, officerId, slaHours } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Department name and code are required' });
    }

    const parsedCategories = Array.isArray(categories)
      ? categories.map((c) => c.trim()).filter(Boolean)
      : String(categories || '')
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);

    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: (description || '').trim(),
      categories: parsedCategories,
      officer: officerId || null,
      slaHours: Number(slaHours) || 48,
    });

    if (officerId) {
      await User.findByIdAndUpdate(officerId, { department: department._id });
    }

    const populated = await Department.findById(department._id).populate(
      'officer',
      'name email campusId'
    );
    res.status(201).json({ department: populated });
  } catch (err) {
    next(err);
  }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const { name, code, description, categories, officerId, slaHours, isActive } = req.body;
    const dept = await Department.findById(req.params.id);
    if (!dept) {
      return res.status(404).json({ message: 'Department not found' });
    }

    if (name !== undefined) dept.name = name.trim();
    if (code !== undefined) dept.code = code.trim().toUpperCase();
    if (description !== undefined) dept.description = description.trim();
    if (slaHours !== undefined) dept.slaHours = Number(slaHours) || 48;
    if (isActive !== undefined) dept.isActive = Boolean(isActive);

    if (categories !== undefined) {
      dept.categories = Array.isArray(categories)
        ? categories.map((c) => c.trim()).filter(Boolean)
        : String(categories)
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
    }

    if (officerId !== undefined) {
      dept.officer = officerId || null;
      if (officerId) {
        await User.findByIdAndUpdate(officerId, { department: dept._id });
      }
    }

    await dept.save();
    const populated = await Department.findById(dept._id).populate('officer', 'name email campusId');
    res.json({ department: populated });
  } catch (err) {
    next(err);
  }
};
