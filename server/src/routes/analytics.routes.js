const express = require('express');
const {
  getSummary,
  getContactsGrowth,
  getTasksDistribution,
  getCampaignsPerformance
} = require('../controllers/analytics.controller');
const { authGuard } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authGuard);

router.get('/summary', getSummary);
router.get('/contacts', getContactsGrowth);
router.get('/tasks', getTasksDistribution);
router.get('/campaigns', getCampaignsPerformance);

module.exports = router;
