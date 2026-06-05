const prisma = require('../utils/db');
const IORedis = require('ioredis');

const redis = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379');

const getSummary = async (req, res, next) => {
  try {
    const cacheKey = 'analytics:summary';
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalContacts, tasksCompleted, campaignsSent, eventsThisMonth] = await Promise.all([
      prisma.contact.count(),
      prisma.task.count({ where: { status: 'DONE' } }),
      prisma.campaign.count({ where: { status: 'SENT' } }),
      prisma.event.count({ where: { date: { gte: startOfMonth } } })
    ]);

    const data = { totalContacts, tasksCompleted, campaignsSent, eventsThisMonth };
    await redis.setex(cacheKey, 300, JSON.stringify(data)); // TTL 5 mins

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getContactsGrowth = async (req, res, next) => {
  try {
    const cacheKey = 'analytics:contacts-growth';
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    // For simplicity, grouping by month in JS
    const contacts = await prisma.contact.findMany({ select: { createdAt: true } });
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dataObj = {};
    
    // Initialize last 12 months
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      dataObj[`${months[d.getMonth()]} ${d.getFullYear()}`] = 0;
    }

    contacts.forEach(c => {
      const d = new Date(c.createdAt);
      const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
      if (dataObj[key] !== undefined) {
        dataObj[key]++;
      }
    });

    const data = {
      labels: Object.keys(dataObj),
      data: Object.values(dataObj)
    };

    await redis.setex(cacheKey, 300, JSON.stringify(data));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getTasksDistribution = async (req, res, next) => {
  try {
    const cacheKey = 'analytics:tasks-dist';
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    const tasks = await prisma.task.groupBy({
      by: ['status'],
      _count: true
    });

    const labels = tasks.map(t => t.status);
    const dataValues = tasks.map(t => t._count);

    const data = { labels, data: dataValues };
    await redis.setex(cacheKey, 300, JSON.stringify(data));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

const getCampaignsPerformance = async (req, res, next) => {
  try {
    const cacheKey = 'analytics:campaigns-perf';
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    const campaigns = await prisma.campaign.findMany({
      where: { status: 'SENT' },
      include: { recipients: true },
      take: 10,
      orderBy: { sentAt: 'desc' }
    });

    const labels = [];
    const openRates = [];
    const clickRates = [];

    campaigns.forEach(c => {
      labels.push(c.title);
      const total = c.recipients.length;
      if (total === 0) {
        openRates.push(0);
        clickRates.push(0);
        return;
      }
      
      const opened = c.recipients.filter(r => r.opened).length;
      const clicked = c.recipients.filter(r => r.clicked).length;
      
      openRates.push((opened / total) * 100);
      clickRates.push((clicked / opened || 0) * 100);
    });

    const data = {
      labels,
      datasets: [
        { name: 'Open Rate', data: openRates },
        { name: 'Click Rate', data: clickRates }
      ]
    };

    await redis.setex(cacheKey, 300, JSON.stringify(data));

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummary,
  getContactsGrowth,
  getTasksDistribution,
  getCampaignsPerformance
};
