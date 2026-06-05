const prisma = require('../utils/db');
const nodemailer = require('nodemailer');

// Setup Nodemailer (Dummy/dev for now)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER || 'ethereal_user',
    pass: process.env.SMTP_PASS || 'ethereal_pass'
  }
});

const getTasks = async (req, res, next) => {
  try {
    const { status, priority } = req.query;
    
    const where = { assignedToId: req.user.id };
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const tasks = await prisma.task.findMany({
      where,
      include: {
        contact: { select: { id: true, name: true, company: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
};

const getTaskBoard = async (req, res, next) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { assignedToId: req.user.id },
      include: {
        contact: { select: { id: true, name: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });

    const board = {
      TODO: tasks.filter(t => t.status === 'TODO'),
      IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS'),
      DONE: tasks.filter(t => t.status === 'DONE')
    };

    res.json({ success: true, data: board });
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assignedToId, contactId } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        assignedToId: assignedToId || req.user.id,
        contactId
      },
      include: {
        assignedTo: true
      }
    });

    // Send email notification (ignoring errors for local dev homework)
    try {
      await transporter.sendMail({
        from: '"CRM System" <no-reply@crm.com>',
        to: task.assignedTo.email,
        subject: `New Task Assigned: ${task.title}`,
        html: `<p>You have a new task: <strong>${task.title}</strong></p><p>${task.description || ''}</p>`
      });
    } catch (mailError) {
      console.warn('Failed to send task email notification:', mailError.message);
    }

    res.status(201).json({ success: true, data: task, message: 'Task created successfully' });
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.dueDate) {
      updateData.dueDate = new Date(updateData.dueDate);
    }

    const task = await prisma.task.update({
      where: { id },
      data: updateData
    });

    res.json({ success: true, data: task, message: 'Task updated successfully' });
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.task.delete({ where: { id } });
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTaskBoard,
  createTask,
  updateTask,
  deleteTask
};
