const prisma = require('../utils/db');
const IORedis = require('ioredis');
const fs = require('fs');
const path = require('path');

const redis = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379');

const getCompanyProfile = async (req, res, next) => {
  try {
    const cacheKey = 'company:profile';
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    let company = await prisma.companyProfile.findFirst();
    if (!company) {
      // Default fallback if not seeded
      company = {
        name: 'CRM Company',
        tagline: 'Your CRM Solution',
        description: 'Default company profile.',
        vision: '',
        mission: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        instagram: '',
        linkedin: '',
        facebook: ''
      };
    }

    await redis.setex(cacheKey, 600, JSON.stringify(company)); // TTL 10 mins

    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

const updateCompanyProfile = async (req, res, next) => {
  try {
    const updateData = req.body;
    
    let company = await prisma.companyProfile.findFirst();

    if (company) {
      company = await prisma.companyProfile.update({
        where: { id: company.id },
        data: { ...updateData, updatedById: req.user.id }
      });
    } else {
      company = await prisma.companyProfile.create({
        data: { ...updateData, updatedById: req.user.id }
      });
    }

    // Invalidate cache
    await redis.del('company:profile');

    res.json({ success: true, data: company, message: 'Company profile updated successfully' });
  } catch (error) {
    next(error);
  }
};

const uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    const allowedTypes = ['.jpg', '.jpeg', '.png', '.svg', '.webp'];
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (!allowedTypes.includes(ext)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Only image files are allowed' });
    }

    let company = await prisma.companyProfile.findFirst();
    
    // Delete old logo if exists to save space (optional, skipping for brevity)
    
    const logoUrl = `/uploads/company/${req.file.filename}`;

    if (company) {
      company = await prisma.companyProfile.update({
        where: { id: company.id },
        data: { logo: logoUrl, updatedById: req.user.id }
      });
    } else {
      company = await prisma.companyProfile.create({
        data: {
          name: 'CRM Company',
          logo: logoUrl,
          updatedById: req.user.id
        }
      });
    }

    await redis.del('company:profile');

    res.json({ success: true, data: company, message: 'Logo uploaded successfully' });
  } catch (error) {
    if (req.file) fs.unlinkSync(req.file.path);
    next(error);
  }
};

module.exports = {
  getCompanyProfile,
  updateCompanyProfile,
  uploadLogo
};
