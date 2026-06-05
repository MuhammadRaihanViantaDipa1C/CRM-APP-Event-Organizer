const Minio = require('minio');

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT || '9000'),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY || 'admin',
  secretKey: process.env.MINIO_SECRET_KEY || 'password123'
});

const ensureBucketExists = async (bucketName) => {
  try {
    const exists = await minioClient.bucketExists(bucketName);
    if (!exists) {
      await minioClient.makeBucket(bucketName, 'us-east-1');
      console.log(`Bucket ${bucketName} created in MinIO.`);
    }
  } catch (error) {
    console.error(`Error checking/creating bucket ${bucketName}:`, error);
  }
};

// Initialize buckets
ensureBucketExists(process.env.MINIO_BUCKET_DOCUMENTS || 'documents');

module.exports = minioClient;
