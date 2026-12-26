import { initializeApp, getApps, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import path from 'path';
import fs from 'fs';

function loadServiceAccount(): ServiceAccount | null {
  const envJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (envJson) {
    const trimmed = envJson.trim();
    const raw = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed, 'base64').toString('utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return parsed as ServiceAccount;
  }

  const credPath = path.join(process.cwd(), '../firebase_credentials.json');
  if (fs.existsSync(credPath)) {
    return JSON.parse(fs.readFileSync(credPath, 'utf8')) as ServiceAccount;
  }

  return null;
}

if (!getApps().length) {
  try {
    const serviceAccount = loadServiceAccount();
    if (serviceAccount) {
      initializeApp({
        credential: cert(serviceAccount),
      });
      console.log('Firebase Admin initialized successfully.');
    } else {
      console.warn('Firebase credentials not found (neither FIREBASE_SERVICE_ACCOUNT_JSON nor ../firebase_credentials.json).');
    }
  } catch (error) {
    console.error('Lỗi khi khởi tạo Firebase Admin:', error);
  }
}

const db = getFirestore();

export { db };
