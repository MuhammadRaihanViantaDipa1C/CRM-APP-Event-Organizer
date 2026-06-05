const express = require('express');
const {
  getDocuments,
  uploadDocument,
  getDocumentById,
  deleteDocument,
  shareDocument
} = require('../controllers/document.controller');
const { authGuard } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(authGuard);

router.get('/', getDocuments);
router.post('/', upload.single('document'), uploadDocument);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);
router.get('/:id/share', shareDocument);

module.exports = router;
