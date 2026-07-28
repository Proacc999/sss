import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from './config.js';

export const s3 = new S3Client({
  region: config.region,
  credentials: {
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
  },
  ...(config.endpoint ? { endpoint: config.endpoint, forcePathStyle: config.forcePathStyle } : {}),
});

export async function putObject({ key, body, contentType, metadata }) {
  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: metadata,
    })
  );
}

export function getObjectStream(key) {
  return s3.send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
}

export async function deleteObject(key) {
  await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}

export async function objectExists(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: config.bucket, Key: key }));
    return true;
  } catch {
    return false;
  }
}

/** Short-lived URL used by the browser to render the image directly from S3. */
export function signedViewUrl(key) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: config.bucket, Key: key }), {
    expiresIn: config.signedUrlTtl,
  });
}
