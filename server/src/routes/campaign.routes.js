const express = require('express');
const {
  getCampaigns,
  createCampaign,
  updateCampaign,
  scheduleCampaign,
  sendCampaign,
  getCampaignStats,
  trackOpen
} = require('../controllers/campaign.controller');
const { authGuard } = require('../middlewares/auth.middleware');

const router = express.Router();

// Tracking endpoint must be public
router.get('/track/open/:recipientId', trackOpen);

// Protected routes
router.use(authGuard);

router.get('/', getCampaigns);
router.post('/', createCampaign);
router.put('/:id', updateCampaign);
router.post('/:id/schedule', scheduleCampaign);
router.post('/:id/send', sendCampaign);
router.get('/:id/stats', getCampaignStats);

module.exports = router;
