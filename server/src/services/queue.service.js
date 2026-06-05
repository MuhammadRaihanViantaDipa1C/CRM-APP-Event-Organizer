const { Queue, Worker } = require('bullmq');
const IORedis = require('ioredis');
const prisma = require('../utils/db');
const nodemailer = require('nodemailer');

const redisConnection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', { maxRetriesPerRequest: null });

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.ethereal.email',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER || 'ethereal_user',
    pass: process.env.SMTP_PASS || 'ethereal_pass'
  }
});

const campaignQueue = new Queue('campaign-queue', { connection: redisConnection });

const campaignWorker = new Worker('campaign-queue', async job => {
  const { campaignId, recipientId, email, subject, bodyHtml } = job.data;
  
  // Create tracking pixel URL
  const trackingPixel = `<img src="${process.env.CLIENT_URL || 'http://localhost:3001'}/api/track/open/${recipientId}" width="1" height="1" />`;
  const finalHtml = bodyHtml + trackingPixel;

  try {
    await transporter.sendMail({
      from: '"CRM Marketing" <marketing@crm.com>',
      to: email,
      subject,
      html: finalHtml
    });

    // Mark as sent
    await prisma.campaignRecipient.update({
      where: { id: recipientId },
      data: { sentAt: new Date() }
    });

    console.log(`Email sent to ${email} for campaign ${campaignId}`);
  } catch (error) {
    console.error(`Failed to send email to ${email}:`, error);
  }
}, { connection: redisConnection });

module.exports = { campaignQueue };
