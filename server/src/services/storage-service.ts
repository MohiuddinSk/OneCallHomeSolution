import { env } from '../config/env.js';
import { ApiError } from '../errors.js';

const BUCKET = 'payment-screenshots';

function storageConfigured() {
  return Boolean(env.SUPABASE_PROJECT_REF && env.SUPABASE_SERVICE_ROLE_KEY);
}

function storageBaseUrl() {
  return `https://${env.SUPABASE_PROJECT_REF}.supabase.co/storage/v1`;
}

async function storageRequest(path: string, init: RequestInit) {
  if (!storageConfigured()) throw new ApiError(503, 'STORAGE_NOT_CONFIGURED', 'Payment screenshot storage is not configured');
  const response = await fetch(`${storageBaseUrl()}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      ...init.headers
    }
  });
if (!response.ok) {
    throw new ApiError(502, 'STORAGE_UPLOAD_FAILED', 'Payment screenshot storage failed');
  }
  return response;
}

export async function uploadPaymentScreenshot(buffer: Buffer, mimeType: string, objectPath: string) {
  await storageRequest(`/object/${BUCKET}/${objectPath}`, {
    method: 'POST',
    headers: { 'content-type': mimeType },
    body: new Uint8Array(buffer)
  });
  return objectPath;
}

export async function signedScreenshotUrl(objectPath: string, expiresInSeconds = 300) {
  const response = await storageRequest(`/object/sign/${BUCKET}/${objectPath}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ expiresIn: expiresInSeconds })
  });
  const body = await response.json() as { signedURL?: string };
  if (!body.signedURL) throw new ApiError(502, 'STORAGE_SIGN_FAILED', 'Payment screenshot could not be accessed');
  return `${storageBaseUrl()}${body.signedURL}`;
}

export async function deletePaymentScreenshot(objectPath: string) {
  await storageRequest(`/object/${BUCKET}/${objectPath}`, { method: 'DELETE' });
}