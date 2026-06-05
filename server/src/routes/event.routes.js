const express = require('express');
const {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  inviteContacts,
  updateAttendance,
  sendFollowUp
} = require('../controllers/event.controller');
const { authGuard } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authGuard);

router.get('/', getEvents);
router.post('/', createEvent);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);
router.post('/:id/invite', inviteContacts);
router.put('/:id/attend/:contactId', updateAttendance);
router.post('/:id/followup', sendFollowUp);

module.exports = router;
