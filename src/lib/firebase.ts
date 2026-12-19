import { initializeApp } from 'firebase/app';
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { collection, getDocsFromServer, getFirestore, limit, query } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

const appCheckSiteKey =
  import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim() ||
  firebaseConfig.recaptchaSiteKey?.trim() ||
  '';
export const isAppCheckEnabled = Boolean(appCheckSiteKey && typeof window !== 'undefined');
if (isAppCheckEnabled) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('App Check initialization skipped:', err instanceof Error ? err.message : String(err));
  }
}

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const ADMIN_EMAIL = 'jangandihackya99@gmail.com';

export const TESTIMONIAL_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nameMin: 2,
  nameMax: 80,
  roleMin: 2,
  roleMax: 80,
  projectMax: 60,
  messageMin: 5,
  messageMax: 500,
  ratingMin: 1,
  ratingMax: 5,
  allowedProjects: [
    'ClipForge AI',
    'Nusakala',
    'Aman QR',
    'KasirLoka',
    'Pengembangan Web Lainnya',
    'Other Web Development',
  ] as const,
};

export const COLLAB_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  authorNameMin: 2,
  authorNameMax: 60,
  authorRoleMin: 2,
  authorRoleMax: 60,
  sectionAnchorMin: 2,
  sectionAnchorMax: 60,
  contentMin: 5,
  contentMax: 500,
  allowedRooms: [
    'note:transisi-60fps',
    'note:alur-clipforge',
    'note:kasirloka-pos-stok',
    'note:pola-phishing-qr',
    'project:clipforge-ai',
    'project:nusakala',
    'project:aman-qr',
    'project:kasirloka',
  ] as const,
  allowedEntryTypes: ['insight', 'question', 'feedback'] as const,
};

export const INQUIRY_CONSTRAINTS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  senderNameMin: 2,
  senderNameMax: 80,
  senderContactMin: 4,
  senderContactMax: 120,
  projectTypeMin: 2,
  projectTypeMax: 60,
  messageMin: 5,
  messageMax: 1500,
  allowedStatuses: ['new', 'replied', 'archived'] as const,
};

export type InquiryStatus = (typeof INQUIRY_CONSTRAINTS.allowedStatuses)[number];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocsFromServer(query(collection(db, 'testimonials'), limit(1)));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
