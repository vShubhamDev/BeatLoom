import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { logger } from "../../utils/logger.js";

const b2Endpoint = process.env.B2_ENDPOINT;
const b2Bucket = process.env.B2_BUCKET;
const b2KeyId = process.env.B2_KEY_ID;
const b2AppKey = process.env.B2_APP_KEY;

export const s3Client = new S3Client({
  endpoint: `https://${b2Endpoint}`,
  region: "us-east-005", // Backblaze uses regions but endpoint is what matters
  credentials: {
    accessKeyId: b2KeyId,
    secretAccessKey: b2AppKey,
  },
});

export const uploadToB2 = async (key, bodyStream, contentType = "audio/mpeg") => {
  try {
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: b2Bucket,
        Key: key,
        Body: bodyStream,
        ContentType: contentType,
      },
    });
    
    await upload.done();
    logger.info(`[B2_UPLOAD_SUCCESS] key=${key}`);
    return `https://${b2Bucket}.${b2Endpoint}/${key}`;
  } catch (error) {
    logger.error(`[B2_UPLOAD_ERROR] key=${key} error=${error.message}`);
    throw error;
  }
};

export const deleteFromB2 = async (key) => {
  try {
    const params = {
      Bucket: b2Bucket,
      Key: key,
    };
    await s3Client.send(new DeleteObjectCommand(params));
    logger.info(`[B2_DELETE_SUCCESS] key=${key}`);
    return true;
  } catch (error) {
    logger.error(`[B2_DELETE_ERROR] key=${key} error=${error.message}`);
    return false;
  }
};
