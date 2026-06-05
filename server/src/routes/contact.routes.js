const express = require('express');
const {
  getContacts,
  createContact,
  getContactById,
  updateContact,
  deleteContact,
  importContacts
} = require('../controllers/contact.controller');
const { authGuard } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(authGuard);

router.get('/', getContacts);
router.post('/', createContact);
router.get('/:id', getContactById);
router.put('/:id', updateContact);
router.delete('/:id', deleteContact);
router.post('/import', upload.single('file'), importContacts);

module.exports = router;
