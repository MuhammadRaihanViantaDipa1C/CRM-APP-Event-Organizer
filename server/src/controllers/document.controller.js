const prisma = require('../utils/db');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const minioClient = require('../utils/minio');

const getDocuments = async (req, res, next) => {
  try {
    const { search } = req.query;

    const where = {};
    if (search) {
      where.title = { contains: search, mode: 'insensitive' };
    }

    const documents = await prisma.document.findMany({
      where,
      include: {
        uploadedBy: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: documents });
  } catch (error) {
    next(error);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    const allowedTypes = ['.pdf', '.docx', '.xlsx'];
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (!allowedTypes.includes(ext)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Only PDF, DOCX, and XLSX files are allowed' });
    }

    const { title } = req.body;
    const bucketName = process.env.MINIO_BUCKET_DOCUMENTS || 'documents';
    
    // Upload to MinIO
    const fileStream = fs.createReadStream(req.file.path);
    const metaData = {
      'Content-Type': 'application/octet-stream'
    };
    
    await minioClient.putObject(bucketName, req.file.filename, fileStream, req.file.size, metaData);
    
    // Delete local temp file
    fs.unlinkSync(req.file.path);
    
    // Generate public URL
    const minioEndpoint = process.env.MINIO_ENDPOINT || 'localhost';
    const minioPort = process.env.MINIO_PORT || '9000';
    const fileUrl = `http://${minioEndpoint}:${minioPort}/${bucketName}/${req.file.filename}`;

    const document = await prisma.document.create({
      data: {
        title: title || req.file.originalname,
        fileName: req.file.filename,
        fileUrl: fileUrl,
        fileType: ext.replace('.', ''),
        fileSize: req.file.size,
        uploadedById: req.user.id
      }
    });

    res.status(201).json({ success: true, data: document, message: 'Document uploaded successfully to MinIO' });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

const getDocumentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const document = await prisma.document.findUnique({
      where: { id },
      include: { uploadedBy: { select: { id: true, name: true } } }
    });

    if (!document) return res.status(404).json({ success: false, message: 'Document not found' });

    res.json({ success: true, data: document });
  } catch (error) {
    next(error);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) return res.status(404).json({ success: false, message: 'Document not found' });

    const bucketName = process.env.MINIO_BUCKET_DOCUMENTS || 'documents';
    
    // Delete from MinIO
    try {
      await minioClient.removeObject(bucketName, document.fileName);
    } catch (minioError) {
      console.error('Error deleting from MinIO:', minioError);
    }

    // Fallback: Delete from local disk if it was an old file
    const filePath = path.join(__dirname, '../../uploads/documents', document.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await prisma.document.delete({ where: { id } });

    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const shareDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const document = await prisma.document.findUnique({ where: { id } });
    if (!document) return res.status(404).json({ success: false, message: 'Document not found' });

    // Generate JWT token that expires in 24 hours
    const token = jwt.sign(
      { documentId: id },
      process.env.JWT_SECRET || 'supersecretjwtkey2024',
      { expiresIn: '24h' }
    );

    const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/shared/documents/${token}`;

    res.json({ success: true, data: { shareUrl, document }, message: 'Shareable link generated' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDocuments,
  uploadDocument,
  getDocumentById,
  deleteDocument,
  shareDocument
};
