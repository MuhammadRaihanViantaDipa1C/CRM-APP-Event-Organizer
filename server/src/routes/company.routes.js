const express = require('express');
const {
  getCompanyProfile,
  updateCompanyProfile,
  uploadLogo
} = require('../controllers/company.controller');
const { authGuard, roleGuard } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

// Public route
router.get('/', getCompanyProfile);

// Protected routes (ADMIN only)
router.use(authGuard);
router.use(roleGuard(['ADMIN']));

router.put('/', updateCompanyProfile);
router.post('/logo', upload.single('logo'), uploadLogo);

module.exports = router;
