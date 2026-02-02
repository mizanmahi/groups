import * as Minio from 'minio';

const minioClient = new Minio.Client({
  endPoint: process.env.S3_ENDPOINT || 'localhost',
  port: parseInt(process.env.S3_PORT || '9000'),
  useSSL: process.env.S3_USE_SSL === 'true',
  accessKey: process.env.S3_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.S3_SECRET_KEY || 'minioadmin',
});

const bucketName = process.env.S3_BUCKET_NAME || 'group-files';

// Initialize bucket
export const initializeStorage = async () => {
  try {
    const exists = await minioClient.bucketExists(bucketName);
    if (!exists) {
      await minioClient.makeBucket(bucketName, 'us-east-1');
      console.log(`✅ Created bucket: ${bucketName}`);
    } else {
      console.log(`✅ Storage bucket ready: ${bucketName}`);
    }
  } catch (error) {
    console.error('❌ Storage initialization error:', error);
    throw error;
  }
};

export const storageHelpers = {
  // Upload file
  async uploadFile(
    key: string,
    buffer: Buffer,
    metadata: { contentType: string; size: number }
  ): Promise<string> {
    await minioClient.putObject(bucketName, key, buffer, metadata.size, {
      'Content-Type': metadata.contentType,
    });
    return key;
  },

  // Get file
  async getFile(key: string): Promise<Buffer> {
    const stream = await minioClient.getObject(bucketName, key);
    const chunks: Buffer[] = [];
    
    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  },

  // Delete file
  async deleteFile(key: string): Promise<void> {
    await minioClient.removeObject(bucketName, key);
  },

  // Generate presigned URL for download
  async getPresignedUrl(key: string, expirySeconds: number = 3600): Promise<string> {
    return await minioClient.presignedGetObject(bucketName, key, expirySeconds);
  },

  // Generate presigned URL for upload
  async getPresignedUploadUrl(key: string, expirySeconds: number = 3600): Promise<string> {
    return await minioClient.presignedPutObject(bucketName, key, expirySeconds);
  },
};

export default minioClient;
