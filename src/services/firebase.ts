import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager, 
  type Firestore 
} from 'firebase/firestore';
import type { TenantConfig } from '@/types/pos';

// Configuración por defecto (Instancia compartida de respaldo)
const defaultFirebaseConfig = {
  apiKey: "AIzaSyCKTOHh7TE--IAigvLnvkMg9Ub-RDJad1o",
  authDomain: "studio-9219973170-bf089.firebaseapp.com",
  projectId: "studio-9219973170-bf089",
  storageBucket: "studio-9219973170-bf089.appspot.com",
  messagingSenderId: "884162104101",
  appId: "1:884162104101:web:bbab543b4b2445b4bea8cc"
};

let currentApp: FirebaseApp | null = null;
let currentDb: Firestore | null = null;

/**
 * Inicializador Híbrido:
 * Si el tenant tiene su propio Firebase lo inicializa; de lo contrario usa el central.
 * Configura la persistencia offline de Firestore automáticamente.
 */
export async function initFirebase(tenant?: TenantConfig): Promise<{ app: FirebaseApp; db: Firestore }> {
  const config = tenant?.firebaseConfig || defaultFirebaseConfig;
  const appName = tenant?.id || '[DEFAULT]';

  const existingApps = getApps();
  const existingApp = existingApps.find(a => a.name === appName);

  if (existingApp && currentDb) {
    return { app: existingApp, db: currentDb };
  }

  currentApp = initializeApp(config, appName === '[DEFAULT]' ? undefined : appName);

  try {
    currentDb = initializeFirestore(currentApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
    console.log(`[Firebase] Inicializado con persistencia offline nativa para: ${appName}`);
  } catch (error) {
    console.warn('[Firebase] Fallback a getFirestore estándar:', error);
    currentDb = getFirestore(currentApp);
  }

  return { app: currentApp, db: currentDb };
}

export function getDb(): Firestore {
  if (!currentDb) {
    throw new Error('Firebase no ha sido inicializado. Llama a initFirebase() primero.');
  }
  return currentDb;
}
