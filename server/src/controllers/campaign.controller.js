const prisma = require('../utils/db');
const { campaignQueue } = require('../services/queue.service');

const getCampaigns = async (req, res, next) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      include: {
        _count: { select: { recipients: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: campaigns });
  } catch (error) {
    next(error);
  }
};

const createCampaign = async (req, res, next) => {
  try {
    const { title, subject, bodyHtml, contactIds } = req.body;

    const campaign = await prisma.campaign.create({
      data: {
        title,
        subject,
        bodyHtml,
        createdById: req.user.id,
        recipients: {
          create: (contactIds || []).map(contactId => ({
            contactId
          }))
        }
      }
    });

    res.status(201).json({ success: true, data: campaign, message: 'Campaign created successfully' });
  } catch (error) {
    next(error);
  }
};

const updateCampaign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, subject, bodyHtml } = req.body;

    const campaign = await prisma.campaign.update({
      where: { id },
      data: { title, subject, bodyHtml }
    });

    res.json({ success: true, data: campaign, message: 'Campaign updated successfully' });
  } catch (error) {
    next(error);
  }
};

const scheduleCampaign = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { scheduledAt } = req.body;

    if (!scheduledAt) return res.status(400).json({ success: false, message: 'scheduledAt is required' });

    const delay = new Date(scheduledAt).getTime() - Date.now();
    if (delay < 0) return res.status(400).json({ success: false, message: 'scheduledAt must be in the future' });

    const campaign = await prisma.campaign.update({
      where: { id },
      data: { status: 'SCHEDULED', scheduledAt: new Date(scheduledAt) },
      include: { recipients: { include: { contact: true } } }
    });

    // Add jobs to queue with delay
    for (const recipient of campaign.recipients) {
      if (recipient.contact.email) {
        await campaignQueue.add('send-email', {
          campaignId: campaign.id,
          recipientId: recipient.id,
          email: recipient.contact.email,
          subject: campaign.subject,
          bodyHtml: campaign.bodyHtml
        }, { delay });
      }
    }

    res.json({ success: true, message: `Campaign scheduled for ${campaign.scheduledAt}` });
  } catch (error) {
    next(error);
  }
};

const sendCampaign = async (req, res, next) => {
  try {
    const { id } = req.params;

    const campaign = await prisma.campaign.update({
      where: { id },
      data: { status: 'SENT', sentAt: new Date() },
      include: { recipients: { include: { contact: true } } }
    });

    for (const recipient of campaign.recipients) {
      if (recipient.contact.email) {
        await campaignQueue.add('send-email', {
          campaignId: campaign.id,
          recipientId: recipient.id,
          email: recipient.contact.email,
          subject: campaign.subject,
          bodyHtml: campaign.bodyHtml
        });
      }
    }

    res.json({ success: true, message: 'Campaign queued for sending' });
  } catch (error) {
    next(error);
  }
};

const getCampaignStats = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const recipients = await prisma.campaignRecipient.findMany({
      where: { campaignId: id }
    });

    const total = recipients.length;
    const opened = recipients.filter(r => r.opened).length;
    const clicked = recipients.filter(r => r.clicked).length;
    const sent = recipients.filter(r => r.sentAt != null).length;

    res.json({
      success: true,
      data: {
        total,
        sent,
        opened,
        clicked,
        openRate: sent > 0 ? (opened / sent) * 100 : 0,
        clickRate: opened > 0 ? (clicked / opened) * 100 : 0
      }
    });
  } catch (error) {
    next(error);
  }
};

const trackOpen = async (req, res, next) => {
  try {
    const { recipientId } = req.params;

    await prisma.campaignRecipient.update({
      where: { id: recipientId },
      data: { opened: true }
    });

    // Send a 1x1 transparent GIF
    const buf = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, {
      'Content-Type': 'image/gif',
      'Content-Length': buf.length
    });
    res.end(buf);
  } catch (error) {
    console.error('Tracking pixel error:', error.message);
    res.status(404).end();
  }
};

module.exports = {
  getCampaigns,
  createCampaign,
  updateCampaign,
  scheduleCampaign,
  sendCampaign,
  getCampaignStats,
  trackOpen
};
