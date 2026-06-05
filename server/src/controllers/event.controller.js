const prisma = require('../utils/db');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER || 'ethereal_user',
    pass: process.env.SMTP_PASS || 'ethereal_pass'
  }
});

const getEvents = async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      include: {
        _count: { select: { invites: true } }
      },
      orderBy: { date: 'asc' }
    });
    res.json({ success: true, data: events });
  } catch (error) {
    next(error);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const { title, description, date, location, status } = req.body;

    const event = await prisma.event.create({
      data: {
        title,
        description,
        date: new Date(date),
        location,
        status: status || 'DRAFT',
        createdById: req.user.id
      }
    });

    res.status(201).json({ success: true, data: event, message: 'Event created successfully' });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const event = await prisma.event.update({
      where: { id },
      data: updateData
    });

    res.json({ success: true, data: event, message: 'Event updated successfully' });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.event.delete({ where: { id } });
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const inviteContacts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { contactIds } = req.body; // Array of contact IDs

    if (!Array.isArray(contactIds) || contactIds.length === 0) {
      return res.status(400).json({ success: false, message: 'contactIds array is required' });
    }

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    const contacts = await prisma.contact.findMany({
      where: { id: { in: contactIds } },
      select: { id: true, name: true, email: true }
    });

    const invites = [];
    for (const contact of contacts) {
      if (contact.email) {
        invites.push({
          eventId: id,
          contactId: contact.id,
          status: 'INVITED'
        });

        // Send Email notification asynchronously
        transporter.sendMail({
          from: '"CRM Events" <events@crm.com>',
          to: contact.email,
          subject: `You are invited to ${event.title}`,
          html: `<p>Hi ${contact.name},</p><p>You are invited to our upcoming event <strong>${event.title}</strong> on ${event.date.toDateString()}.</p><p>Location: ${event.location || 'TBA'}</p>`
        }).catch(err => console.warn('Failed to send invite email:', err.message));
      }
    }

    await prisma.eventInvite.createMany({
      data: invites,
      skipDuplicates: true
    });

    res.json({ success: true, message: `Sent invites to ${invites.length} contacts` });
  } catch (error) {
    next(error);
  }
};

const updateAttendance = async (req, res, next) => {
  try {
    const { id, contactId } = req.params;
    const { status } = req.body; // ATTENDED or NO_SHOW

    if (!['ATTENDED', 'NO_SHOW'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const invite = await prisma.eventInvite.update({
      where: { eventId_contactId: { eventId: id, contactId: contactId } },
      data: { status }
    });

    res.json({ success: true, data: invite, message: 'Attendance updated' });
  } catch (error) {
    next(error);
  }
};

const sendFollowUp = async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (event.status !== 'DONE') {
      return res.status(400).json({ success: false, message: 'Can only send follow-up for DONE events' });
    }

    const attendees = await prisma.eventInvite.findMany({
      where: { eventId: id, status: 'ATTENDED', followUpSent: false },
      include: { contact: true }
    });

    if (attendees.length === 0) {
      return res.json({ success: true, message: 'No new attendees to send follow-up to' });
    }

    for (const invite of attendees) {
      if (invite.contact.email) {
        transporter.sendMail({
          from: '"CRM Events" <events@crm.com>',
          to: invite.contact.email,
          subject: `Thank you for attending ${event.title}`,
          html: `<p>Hi ${invite.contact.name},</p><p>Thank you for attending <strong>${event.title}</strong>. We hope you enjoyed it!</p>`
        }).catch(err => console.warn('Failed to send follow up:', err.message));

        await prisma.eventInvite.update({
          where: { id: invite.id },
          data: { followUpSent: true }
        });
      }
    }

    res.json({ success: true, message: `Follow-up sent to ${attendees.length} attendees` });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  inviteContacts,
  updateAttendance,
  sendFollowUp
};
