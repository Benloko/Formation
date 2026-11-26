// Gestion des codes d'accès, commandes, promoteurs et synchronisation cloud sécurisée

const STORAGE_KEYS = {
  UNLOCKED_CODES: "mrben_unlocked_codes",
  ORDERS: "mrben_orders_list",
  ACTIVE_USER: "mrben_current_user",
  ADMIN_CODES: "mrben_admin_generated_codes",
  FORMATION_PRICES: "mrben_formation_prices",
  FORMATION_ORIGINAL_PRICES: "mrben_formation_original_prices",
  ADMIN_PASSWORD: "mrben_admin_pwd",
  ADMIN_TOKEN: "mrben_admin_token",
  ADMIN_SESSION: "mrben_admin_session",
  PROMOTERS: "mrben_promoters_list",
  PENDING_PROMO: "mrben_pending_promo_code",
  PENDING_PAYMENT_INTENT: "mrben_pending_payment_intent",
  PENDING_ORDER_SYNC: "mrben_pending_order_sync"
};

const DEFAULT_PRICES = {
  "livre-bd-storytelling": 2500,
  "livre-videos-ia": 3100
};

const DEFAULT_ORIGINAL_PRICES = {
  "livre-bd-storytelling": 5000,
  "livre-videos-ia": 6000
};

// Code promo officiel universel de secours si le serveur est momentanément indisponible
const DEFAULT_PROMOTERS = [
  {
    id: "prom_ben200",
    nom: "LOKO",
    prenom: "Mr Ben",
    codePromo: "BEN200",
    whatsapp: "2290199728385",
    targetBookId: "all",
    reductionPct: 20,
    commissionPct: 50,
    status: "ACTIF",
    salesCount: 0,
    totalEarned: 0,
    salesHistory: [],
    createdAt: "21/10/2026, 14:00"
  }
];

const DEFAULT_ORDERS = [];

// Nettoyage initial des anciennes données de test et des mots de passe en clair éventuellement en cache
(function initStorageHygiene() {
  try {
    const WIPE_KEY = "mrben_clean_slate_no_test_accounts_v8";
    if (localStorage.getItem(WIPE_KEY) !== "true") {
      localStorage.removeItem("mrben_google_accounts");
      localStorage.removeItem("mrben_logged_in_gmail");
      localStorage.removeItem("mrben_pending_verification");
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CODES);
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_USER);
      localStorage.removeItem(STORAGE_KEYS.ORDERS);
      localStorage.setItem(WIPE_KEY, "true");
    }
    // Ne jamais conserver le mot de passe admin en clair dans localStorage
    localStorage.removeItem(STORAGE_KEYS.ADMIN_PASSWORD);

    // Si aucun compte Google connecté, nettoyer le cache des codes débloqués
    const current = localStorage.getItem("mrben_logged_in_gmail");
    if (!current) {
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CODES);
    }

    // Nettoyer tout code promo fantôme si l'URL courante ne contient pas de lien promo acheteur
    if (typeof window !== 'undefined') {
      const hashLower = (window.location.hash || '').toLowerCase();
      const searchLower = (window.location.search || '').toLowerCase();
      const isPromoterRoute =
        hashLower.startsWith('#promoteur') ||
        hashLower.startsWith('#espace-promoteur') ||
        searchLower.includes('tab=promoteur') ||
        searchLower.includes('view=promoteur');

      const hasPromoInUrl = !isPromoterRoute && (
        searchLower.includes('promo=') ||
        searchLower.includes('code=') ||
        hashLower.includes('promo=') ||
        hashLower.includes('code=')
      );

      if (!hasPromoInUrl) {
        localStorage.removeItem(STORAGE_KEYS.PENDING_PROMO);
        sessionStorage.removeItem(STORAGE_KEYS.PENDING_PROMO);
      }
    }
  } catch {}
})();

// Base d'accès API Hostinger (avec fallback transparent sur le domaine officiel en local)
const API_BASE = (typeof window !== 'undefined' && window.location.hostname === 'localhost')
  ? 'https://formation.gpower-store.com/api'
  : '/api';

const getStoredAdminToken = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || '';
  } catch {
    return '';
  }
};

const apiRequest = async (action, data = null, method = 'POST', options = {}) => {
  if (typeof window === 'undefined') return null;
  try {
    const queryObj = (method === 'GET' && data) ? data : null;
    const url = queryObj
      ? `${API_BASE}/?action=${encodeURIComponent(action)}&${new URLSearchParams(queryObj).toString()}`
      : `${API_BASE}/?action=${encodeURIComponent(action)}`;

    const headers = {
      'Content-Type': 'application/json'
    };

    if (options.useAdminAuth !== false) {
      const adminToken = getStoredAdminToken();
      if (adminToken) {
        headers['X-Admin-Token'] = adminToken;
      }
    }

    if (options.promoterToken) {
      headers['X-Promoter-Token'] = options.promoterToken;
    }

    const fetchOptions = { method, headers };
    if (method === 'POST' && data) {
      fetchOptions.body = JSON.stringify(data);
    }

    const res = await fetch(url, fetchOptions);
    let parsed = null;
    try {
      parsed = await res.json();
    } catch {
      parsed = null;
    }

    if (res.status === 401 && parsed?.authRequired && options.useAdminAuth !== false && getStoredAdminToken()) {
      try {
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
        window.dispatchEvent(new Event('mrben_admin_auth_expired'));
      } catch {}
    }

    if (!res.ok && !parsed) return null;
    return parsed;
  } catch {
    return null;
  }
};

const extractEmailFromAccount = (acc) => {
  if (!acc) return '';
  if (typeof acc === 'string') return acc.trim().toLowerCase();
  return String(acc.email || '').trim().toLowerCase();
};

const getPendingOrderSyncQueue = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PENDING_ORDER_SYNC);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const savePendingOrderSyncQueue = (queue) => {
  try {
    if (!queue || queue.length === 0) {
      localStorage.removeItem(STORAGE_KEYS.PENDING_ORDER_SYNC);
    } else {
      localStorage.setItem(STORAGE_KEYS.PENDING_ORDER_SYNC, JSON.stringify(queue));
    }
  } catch {}
};

const enqueuePendingOrderSync = (order) => {
  if (!order || !order.id) return;
  const queue = getPendingOrderSyncQueue().filter(o => o.id !== order.id);
  queue.push({ ...order, queuedAt: Date.now() });
  savePendingOrderSyncQueue(queue);
};

const removePendingOrderSync = (orderId) => {
  if (!orderId) return;
  const queue = getPendingOrderSyncQueue().filter(o => o.id !== orderId);
  savePendingOrderSyncQueue(queue);
};

let flushPendingOrdersPromise = null;
const flushPendingOrderSync = async () => {
  const queue = getPendingOrderSyncQueue();
  if (queue.length === 0) return;
  if (flushPendingOrdersPromise) return flushPendingOrdersPromise;

  flushPendingOrdersPromise = (async () => {
    for (const pendingOrder of queue) {
      try {
        const res = await apiRequest('create_order', pendingOrder);
        if (res && res.success) {
          removePendingOrderSync(pendingOrder.id);
        }
      } catch {}
    }
  })().finally(() => {
    flushPendingOrdersPromise = null;
  });

  return flushPendingOrdersPromise;
};

const isPromoterRouteUrl = () => {
  if (typeof window === 'undefined') return false;
  const hashLower = (window.location.hash || '').toLowerCase();
  const searchLower = (window.location.search || '').toLowerCase();
  return (
    hashLower.startsWith('#promoteur') ||
    hashLower.startsWith('#espace-promoteur') ||
    searchLower.includes('tab=promoteur') ||
    searchLower.includes('view=promoteur')
  );
};

export const storageService = {
  // =========================================================================
  // GESTION DES TOKENS DE SESSION (ADMIN & PROMOTEURS)
  // =========================================================================
  hasAdminToken: () => Boolean(getStoredAdminToken()),

  getAdminToken: () => getStoredAdminToken(),

  setAdminToken: (token) => {
    try {
      if (token) {
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, token);
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, 'active');
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      }
    } catch {}
  },

  adminLogout: () => {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      localStorage.removeItem(STORAGE_KEYS.ADMIN_CODES);
      // Nettoyer les commandes des autres utilisateurs si aucun compte élève connecté
      if (!storageService.getLoggedInGmail()) {
        localStorage.removeItem(STORAGE_KEYS.ORDERS);
      }
    } catch {}
  },

  getPromoterToken: (promoterId, codePromo = '') => {
    try {
      if (promoterId) {
        const byId = localStorage.getItem(`mrben_promoter_token_${promoterId}`);
        if (byId) return byId;
      }
      if (codePromo) {
        const byCode = localStorage.getItem(`mrben_promoter_token_${String(codePromo).trim().toUpperCase()}`);
        if (byCode) return byCode;
      }
    } catch {}
    return '';
  },

  setPromoterToken: (promoterId, codePromo, token) => {
    try {
      if (!token) return;
      if (promoterId) {
        localStorage.setItem(`mrben_promoter_token_${promoterId}`, token);
        localStorage.setItem(`mrben_promoter_session_${promoterId}`, 'active');
      }
      if (codePromo) {
        const cleanCode = String(codePromo).trim().toUpperCase();
        localStorage.setItem(`mrben_promoter_token_${cleanCode}`, token);
        localStorage.setItem(`mrben_promoter_session_${cleanCode}`, 'active');
      }
    } catch {}
  },

  clearPromoterToken: (promoterId, codePromo = '') => {
    try {
      if (promoterId) {
        localStorage.removeItem(`mrben_promoter_token_${promoterId}`);
        localStorage.removeItem(`mrben_promoter_session_${promoterId}`);
        sessionStorage.removeItem(`mrben_promoter_session_${promoterId}`);
      }
      if (codePromo) {
        const cleanCode = String(codePromo).trim().toUpperCase();
        localStorage.removeItem(`mrben_promoter_token_${cleanCode}`);
        localStorage.removeItem(`mrben_promoter_session_${cleanCode}`);
        sessionStorage.removeItem(`mrben_promoter_session_${cleanCode}`);
      }
    } catch {}
  },

  // =========================================================================
  // SYNCHRONISATION CLOUD HOSTINGER (SOURCE DE VÉRITÉ SERVEUR)
  // =========================================================================
  initCloudSync: async (overrideEmail = null) => {
    try {
      let email = overrideEmail ? String(overrideEmail).trim().toLowerCase() : storageService.getLoggedInGmail();
      if (!email) {
        const accounts = storageService.getGoogleAccounts();
        if (accounts.length > 0) {
          const extracted = extractEmailFromAccount(accounts[0]);
          if (extracted) {
            email = extracted;
            storageService.setLoggedInGmail(email);
          }
        }
      }

      // 0. Synchroniser d'abord toute commande payée en attente d'enregistrement serveur
      // pour empêcher toute condition de course (race condition) qui reverrouillerait un achat récent
      await flushPendingOrderSync();

      const res = await apiRequest('get_all', email ? { email } : {}, 'GET');
      if (res && res.success) {
        // 1. Promoteurs : liste autoritaire du serveur (plus aucun doublon ou fantôme supprimé)
        if (Array.isArray(res.promoters)) {
          const cleanPromoters = res.promoters.map(({ password, ...safe }) => safe);
          localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(cleanPromoters));
        }

        // 2. Codes Admin VIP : uniquement mis à jour si authentifié admin
        if (res.isAdmin && Array.isArray(res.adminCodes)) {
          localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(res.adminCodes));
        }

        // 3. Commandes : liste complète si admin, ou commandes personnelles si élève connecté
        if (Array.isArray(res.orders)) {
          if (res.isAdmin || email) {
            const pendingQueue = getPendingOrderSyncQueue();
            const mergedOrders = [...res.orders];
            for (const pOrd of pendingQueue) {
              if (!mergedOrders.some(o => o.id === pOrd.id || (pOrd.transactionId && o.transactionId === pOrd.transactionId))) {
                mergedOrders.unshift(pOrd);
              }
            }
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(mergedOrders));
          }
        }

        // 4. Tarifs & prix barrés en temps réel
        let pricesChanged = false;
        if (res.prices) {
          localStorage.setItem(STORAGE_KEYS.FORMATION_PRICES, JSON.stringify(res.prices));
          pricesChanged = true;
        }
        if (res.originalPrices) {
          localStorage.setItem(STORAGE_KEYS.FORMATION_ORIGINAL_PRICES, JSON.stringify(res.originalPrices));
          pricesChanged = true;
        }
        if (pricesChanged) {
          const detail = {
            prices: res.prices || storageService.getFormationPrices(),
            originalPrices: res.originalPrices || storageService.getFormationOriginalPrices()
          };
          window.dispatchEvent(new CustomEvent('mrben_price_changed', { detail }));
        }

        // 5. Réconciliation des livres débloqués pour l'e-mail connecté
        // (prend aussi en compte les révocations / blocages côté serveur tout en préservant les paiements en file de sync)
        if (email && Array.isArray(res.unlocked)) {
          const existingUnlocked = storageService.getUnlockedCodes();
          const pendingForEmail = getPendingOrderSyncQueue().filter(
            p => (p.clientEmail || '').toLowerCase() === email
          );
          const mergedBookIds = Array.from(new Set([
            ...res.unlocked,
            ...pendingForEmail.map(p => p.itemId).filter(Boolean)
          ]));

          const reconciled = mergedBookIds.map(bookId => {
            const prev = existingUnlocked.find(u => u.itemId === bookId && (u.userEmail || '').toLowerCase() === email);
            if (prev) return prev;
            const fromPending = pendingForEmail.find(p => p.itemId === bookId);
            return {
              itemId: bookId,
              code: fromPending?.code || 'CLOUD_UNLOCKED',
              itemTitle: fromPending?.itemTitle || (bookId === 'livre-bd-storytelling'
                ? "L'Art du Storytelling & BD"
                : bookId === 'pack-duo-mr-ben'
                  ? "Pack VIP Duo"
                  : "Création de Vidéos Virales avec l'IA"),
              userEmail: email,
              unlockedAt: new Date().toISOString()
            };
          });
          localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(reconciled));
          window.dispatchEvent(new Event('mrben_auth_changed'));
        }

        window.dispatchEvent(new Event('mrben_cloud_synced'));
        window.dispatchEvent(new Event('storage'));
        return res;
      }
    } catch {}
    return null;
  },

  // Déblocage avec vérification cloud prioritaire (codes VIP & réactivation de commande)
  unlockWithCodeAsync: async (inputCode, currentBookId, userEmail) => {
    const cleanCode = (inputCode || '').trim().toUpperCase();
    const cleanEmail = (userEmail || storageService.getLoggedInGmail() || '').trim().toLowerCase();

    if (!cleanCode) {
      return { success: false, message: "Veuillez entrer un code d'accès." };
    }

    // 1. Validation prioritaire auprès du serveur Hostinger (source de vérité)
    const apiRes = await apiRequest('redeem_admin_code', {
      code: cleanCode,
      email: cleanEmail,
      bookId: currentBookId || ''
    });

    if (apiRes !== null) {
      if (apiRes.success) {
        const effectiveEmail = cleanEmail || (apiRes.order?.clientEmail || '').trim().toLowerCase();
        if (effectiveEmail) {
          storageService.setLoggedInGmail(effectiveEmail);
          storageService.addGoogleAccount(effectiveEmail, apiRes.order?.clientName || effectiveEmail.split('@')[0]);
        }

        const unlocked = storageService.getUnlockedCodes();
        const targetId = apiRes.bookId || apiRes.order?.itemId || currentBookId;
        const targetTitle = apiRes.bookTitle || apiRes.order?.itemTitle || '';
        const finalCode = apiRes.order?.code || cleanCode;

        if (targetId && !unlocked.some(u => u.itemId === targetId)) {
          unlocked.push({
            code: finalCode,
            itemId: targetId,
            itemTitle: targetTitle,
            userEmail: effectiveEmail,
            unlockedAt: new Date().toISOString()
          });
          localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked));
        }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('mrben_auth_changed'));
          window.dispatchEvent(new Event('storage'));
        }

        await storageService.initCloudSync(effectiveEmail || null);

        return {
          success: true,
          alreadyUnlocked: Boolean(apiRes.alreadyUnlocked),
          emailSent: Boolean(apiRes.emailSent),
          order: apiRes.order || {
            itemId: targetId,
            itemTitle: targetTitle,
            code: finalCode
          }
        };
      }

      return {
        success: false,
        message: apiRes.message || "Code d'accès introuvable ou invalide."
      };
    }

    // 2. Fallback local uniquement si le serveur est hors ligne
    return storageService.unlockWithCode(cleanCode, currentBookId, cleanEmail);
  },

  // Déconnexion complète élève
  logout: () => {
    try {
      localStorage.removeItem("mrben_logged_in_gmail");
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CODES);
      if (!storageService.hasAdminToken()) {
        localStorage.removeItem(STORAGE_KEYS.ORDERS);
      }
      storageService.clearPendingPromoCode();
      sessionStorage.removeItem("mrben_reader_page_livre-bd-storytelling");
      sessionStorage.removeItem("mrben_reader_page_livre-videos-ia");
      return true;
    } catch {
      return false;
    }
  },

  resetAllAccounts: () => {
    try {
      localStorage.removeItem("mrben_google_accounts");
      localStorage.removeItem("mrben_logged_in_gmail");
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CODES);
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_USER);
      if (!storageService.hasAdminToken()) {
        localStorage.removeItem(STORAGE_KEYS.ORDERS);
      }
      storageService.clearPendingPromoCode();
      return true;
    } catch {
      return false;
    }
  },

  getUnlockedCodes: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.UNLOCKED_CODES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  },

  setPendingPaymentIntent: (intent) => {
    try {
      localStorage.setItem(STORAGE_KEYS.PENDING_PAYMENT_INTENT, JSON.stringify(intent));
    } catch {}
  },

  getPendingPaymentIntent: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PENDING_PAYMENT_INTENT);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  clearPendingPaymentIntent: () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.PENDING_PAYMENT_INTENT);
    } catch {}
  },

  // Vérifier si un livre spécifique est débloqué pour le visiteur connecté
  isBookUnlocked: (bookId) => {
    if (!bookId) return false;
    try {
      const codes = storageService.getUnlockedCodes();
      const adminCodes = storageService.getAdminGeneratedCodes();
      const blockedCodesList = new Set(
        adminCodes.filter(c => c.status === "BLOQUÉ").map(c => (c.code || '').toUpperCase())
      );

      let email = storageService.getLoggedInGmail();
      if (!email) {
        const accounts = storageService.getGoogleAccounts();
        if (accounts.length > 0) {
          email = extractEmailFromAccount(accounts[0]);
          if (email) storageService.setLoggedInGmail(email);
        }
      }

      // 1. Vérification directe dans le cache local non révoqué
      const hasDirectUnlocked = codes.some(c =>
        (c.itemId === bookId || c.itemId === "pack-duo-mr-ben") &&
        (!c.code || !blockedCodesList.has(String(c.code).toUpperCase())) &&
        (!email || !c.userEmail || c.userEmail.toLowerCase() === email)
      );
      if (hasDirectUnlocked) return true;

      if (!email) {
        return false;
      }

      const cleanEmail = email.trim().toLowerCase();

      // 2. Commande officielle associée à ce compte Google
      const orders = storageService.getAllOrders();
      const hasOrder = orders.some(o =>
        o.clientEmail &&
        o.clientEmail.toLowerCase() === cleanEmail &&
        (o.itemId === bookId || o.itemId === "pack-duo-mr-ben") &&
        String(o.status || '').toUpperCase() !== "BLOQUÉ" &&
        (!o.code || !blockedCodesList.has(String(o.code).toUpperCase()))
      );
      if (hasOrder) return true;

      // 3. Code admin utilisé par ce compte
      const hasAdminCode = adminCodes.some(c =>
        c.status === "UTILISÉ" &&
        c.usedBy &&
        c.usedBy.toLowerCase() === cleanEmail &&
        (c.itemId === bookId || c.itemId === "pack-duo-mr-ben")
      );
      if (hasAdminCode) return true;

      return false;
    } catch {
      return false;
    }
  },

  getLoggedInGmail: () => {
    try {
      return (localStorage.getItem("mrben_logged_in_gmail") || "").trim().toLowerCase();
    } catch {
      return "";
    }
  },

  setLoggedInGmail: (email) => {
    try {
      const current = (localStorage.getItem("mrben_logged_in_gmail") || "").trim().toLowerCase();
      const next = String(email || '').trim().toLowerCase();
      if (current !== next) {
        localStorage.removeItem(STORAGE_KEYS.UNLOCKED_CODES);
      }
      if (next) {
        localStorage.setItem("mrben_logged_in_gmail", next);
      } else {
        localStorage.removeItem("mrben_logged_in_gmail");
      }
    } catch {}
  },

  getGoogleAccounts: () => {
    try {
      const saved = localStorage.getItem("mrben_google_accounts");
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    } catch {
      return [];
    }
  },

  addGoogleAccount: (email, name) => {
    try {
      const accounts = storageService.getGoogleAccounts();
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail) return accounts;
      const existing = accounts.find(a => extractEmailFromAccount(a) === cleanEmail);
      if (!existing) {
        accounts.push({
          email: cleanEmail,
          name: name || cleanEmail.split('@')[0],
          avatar: cleanEmail[0].toUpperCase(),
          verifiedAt: new Date().toISOString()
        });
        localStorage.setItem("mrben_google_accounts", JSON.stringify(accounts));
      }
      storageService.setLoggedInGmail(cleanEmail);
      return accounts;
    } catch {
      return [];
    }
  },

  removeGoogleAccount: (email) => {
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      let accounts = storageService.getGoogleAccounts();
      accounts = accounts.filter(a => extractEmailFromAccount(a) !== cleanEmail);
      localStorage.setItem("mrben_google_accounts", JSON.stringify(accounts));
      if (storageService.getLoggedInGmail() === cleanEmail) {
        if (accounts.length > 0) {
          storageService.setLoggedInGmail(extractEmailFromAccount(accounts[0]));
        } else {
          storageService.setLoggedInGmail("");
        }
      }
      return accounts;
    } catch {
      return [];
    }
  },

  sendGmailVerificationCode: (email) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationData = {
      email: cleanEmail,
      code,
      createdAt: Date.now(),
      expiresAt: Date.now() + 15 * 60 * 1000
    };
    try {
      localStorage.setItem("mrben_pending_verification", JSON.stringify(verificationData));
    } catch {}
    return { success: true, email: cleanEmail, code };
  },

  verifyGmailCode: (email, inputCode) => {
    try {
      const saved = localStorage.getItem("mrben_pending_verification");
      if (!saved) {
        return { success: false, message: "Aucun code en attente. Veuillez cliquer sur Renvoyer le code." };
      }
      const data = JSON.parse(saved);
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (data.email !== cleanEmail) {
        return { success: false, message: "L'adresse e-mail a changé. Veuillez demander un nouveau code." };
      }
      if (Date.now() > data.expiresAt) {
        return { success: false, message: "Ce code a expiré (délai de 15 minutes dépassé). Veuillez en demander un nouveau." };
      }
      if (data.code.trim() !== String(inputCode || '').trim()) {
        return { success: false, message: "Code de confirmation incorrect. Vérifiez les 6 chiffres reçus." };
      }
      storageService.addGoogleAccount(cleanEmail, cleanEmail.split('@')[0]);
      localStorage.removeItem("mrben_pending_verification");
      return { success: true, email: cleanEmail };
    } catch {
      return { success: false, message: "Erreur technique lors de la vérification du code." };
    }
  },

  // Vérification synchrone locale
  checkGmailAccess: (email, bookId) => {
    if (!email) return { hasAccess: false };
    const cleanEmail = String(email).trim().toLowerCase();
    storageService.setLoggedInGmail(cleanEmail);

    const orders = storageService.getAllOrders();
    const match = orders.find(o =>
      o.clientEmail &&
      o.clientEmail.toLowerCase() === cleanEmail &&
      String(o.status || '').toUpperCase() !== "BLOQUÉ" &&
      (o.itemId === bookId || o.itemId === "pack-duo-mr-ben")
    );

    if (match) {
      const unlocked = storageService.getUnlockedCodes();
      if (!unlocked.some(u => u.itemId === bookId || u.itemId === "pack-duo-mr-ben")) {
        unlocked.push({
          code: match.code,
          itemId: match.itemId,
          itemTitle: match.itemTitle,
          userEmail: cleanEmail,
          unlockedAt: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked));
      }
      return { hasAccess: true, order: match };
    }

    if (storageService.isBookUnlocked(bookId)) {
      return {
        hasAccess: true,
        order: { itemId: bookId, clientEmail: cleanEmail, code: storageService.getActiveCodeForBook(bookId) || 'CLOUD_UNLOCKED' }
      };
    }

    return { hasAccess: false };
  },

  // Vérification cloud asynchrone (indispensable sur un nouvel appareil après connexion Google)
  checkGmailAccessAsync: async (email, bookId) => {
    if (!email) return { hasAccess: false };
    const cleanEmail = String(email).trim().toLowerCase();
    storageService.setLoggedInGmail(cleanEmail);
    await storageService.initCloudSync(cleanEmail);
    return storageService.checkGmailAccess(cleanEmail, bookId);
  },

  getActiveCodeForBook: (bookId) => {
    const codes = storageService.getUnlockedCodes();
    const match = codes.find(c => c.itemId === bookId || c.itemId === "pack-duo-mr-ben");
    return match ? match.code : null;
  },

  // Fallback local uniquement si le serveur est hors ligne
  unlockWithCode: (inputCode, currentBookId, userEmail) => {
    const cleanCode = (inputCode || '').trim().toUpperCase();
    const cleanEmail = (userEmail || storageService.getLoggedInGmail() || '').trim().toLowerCase();

    if (!cleanCode) {
      return { success: false, message: "Veuillez entrer un code d'accès." };
    }

    const normalize = (str) => (str || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const normalizedInput = normalize(cleanCode);

    const adminCodes = storageService.getAdminGeneratedCodes();
    const adminMatch = adminCodes.find(c =>
      c.code.toUpperCase() === cleanCode || normalize(c.code) === normalizedInput
    );

    if (adminMatch) {
      if (adminMatch.status === "BLOQUÉ") {
        return {
          success: false,
          message: "Ce code d'accès a été bloqué par l'administrateur. L'accès à la formation est révoqué."
        };
      }
      if (adminMatch.status === "UTILISÉ") {
        if (cleanEmail && adminMatch.usedBy && adminMatch.usedBy.toLowerCase() === cleanEmail) {
          return {
            success: true,
            alreadyUnlocked: true,
            order: { itemId: adminMatch.itemId, itemTitle: adminMatch.itemTitle, code: adminMatch.code }
          };
        }
        return {
          success: false,
          message: "Ce code d'accès a déjà été utilisé par un autre compte et n'est plus valable."
        };
      }
      if (currentBookId && adminMatch.itemId !== 'pack-duo-mr-ben' && adminMatch.itemId !== currentBookId) {
        return {
          success: false,
          message: `Ce code est strictement réservé à la formation "${adminMatch.itemTitle}". Il ne peut pas débloquer ce livre.`
        };
      }

      adminMatch.status = "UTILISÉ";
      adminMatch.usedBy = cleanEmail || "Élève autorisé";
      adminMatch.usedAt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
      localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(adminCodes));

      // Définir le compte AVANT d'enregistrer UNLOCKED_CODES pour ne pas effacer le déblocage !
      if (cleanEmail) {
        storageService.setLoggedInGmail(cleanEmail);
        storageService.addGoogleAccount(cleanEmail);
      }

      const unlocked = storageService.getUnlockedCodes();
      if (!unlocked.some(u => u.code === adminMatch.code)) {
        unlocked.push({
          code: adminMatch.code,
          itemId: adminMatch.itemId,
          itemTitle: adminMatch.itemTitle,
          userEmail: cleanEmail,
          unlockedAt: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked));
      }

      const order = {
        id: `ord-${Date.now()}`,
        clientName: cleanEmail ? cleanEmail.split('@')[0] : adminMatch.recipientName || 'Élève Privilégié',
        clientEmail: cleanEmail || 'eleve@mrben.com',
        itemId: adminMatch.itemId,
        itemTitle: adminMatch.itemTitle,
        amount: 0,
        code: adminMatch.code,
        paymentMethod: 'Code VIP Offert',
        status: 'Actif',
        date: adminMatch.usedAt
      };

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('mrben_auth_changed'));
        window.dispatchEvent(new Event('storage'));
      }

      return { success: true, order };
    }

    const orders = storageService.getAllOrders();
    const order = orders.find(o => (o.code || '').toUpperCase() === cleanCode && String(o.status || '').toUpperCase() !== 'BLOQUÉ');

    if (order) {
      if (currentBookId && order.itemId !== currentBookId && order.itemId !== "pack-duo-mr-ben") {
        return {
          success: false,
          message: `Ce code correspond à la formation "${order.itemTitle}".`
        };
      }

      const effectiveEmail = cleanEmail || order.clientEmail;
      if (effectiveEmail) {
        storageService.setLoggedInGmail(effectiveEmail);
        storageService.addGoogleAccount(effectiveEmail);
      }

      const unlocked = storageService.getUnlockedCodes();
      if (!unlocked.some(u => u.code === cleanCode)) {
        unlocked.push({
          code: cleanCode,
          itemId: order.itemId,
          itemTitle: order.itemTitle,
          userEmail: effectiveEmail,
          unlockedAt: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked));
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('mrben_auth_changed'));
        window.dispatchEvent(new Event('storage'));
      }

      return { success: true, order };
    }

    return {
      success: false,
      message: "Code d'accès introuvable ou invalide. Vérifiez l'orthographe du code."
    };
  },

  // Prépare et enregistre localement une commande + la met en file de synchronisation sécurisée
  _persistOrderLocally: ({ clientName, clientEmail, clientPhone, itemId, itemTitle, amount, promoCode, discountAmount, paymentMethod = 'FedaPay Live', transactionId = '' }) => {
    const cleanEmail = String(clientEmail || '').trim().toLowerCase();
    const cleanName = String(clientName || (cleanEmail ? cleanEmail.split('@')[0] : 'Client')).trim();

    // 1. Associer le compte Google AVANT d'écrire UNLOCKED_CODES (sinon setLoggedInGmail purge le cache!)
    if (cleanEmail) {
      storageService.setLoggedInGmail(cleanEmail);
      storageService.addGoogleAccount(cleanEmail, cleanName);
    }

    const orders = storageService.getAllOrders();

    // Déduplication locale si la même transaction vient d'être enregistrée
    if (transactionId) {
      const existingByTx = orders.find(o => o.transactionId && o.transactionId === String(transactionId));
      if (existingByTx) {
        return { order: existingByTx, isLocalDuplicate: true };
      }
    }

    const prefix = itemId === "livre-bd-storytelling" ? "MB-BD" : itemId === "livre-videos-ia" ? "MB-VID" : "MB-DUO";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let randSuffix = "";
    for (let i = 0; i < 6; i++) {
      randSuffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const generatedCode = `${prefix}-${randSuffix}`;

    const newOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientName: cleanName,
      clientEmail: cleanEmail,
      clientPhone: clientPhone ? String(clientPhone).trim() : "",
      itemTitle,
      itemId,
      amount: Number(amount) || 0,
      currency: "FCFA",
      code: generatedCode,
      promoCode: promoCode ? String(promoCode).trim().toUpperCase() : null,
      discountAmount: Number(discountAmount) || 0,
      paymentMethod: paymentMethod || "FedaPay Live",
      transactionId: transactionId ? String(transactionId) : "",
      date: new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date()),
      status: "Actif"
    };

    orders.unshift(newOrder);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));

    // 2. Débloquer localement pour ce compte + placer en file anti-perte
    const unlocked = storageService.getUnlockedCodes();
    if (!unlocked.some(u => u.itemId === itemId && (u.userEmail || '').toLowerCase() === cleanEmail)) {
      unlocked.push({
        code: generatedCode,
        itemId,
        itemTitle,
        userEmail: cleanEmail,
        unlockedAt: new Date().toISOString()
      });
      localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked));
    }

    enqueuePendingOrderSync(newOrder);

    if (typeof window !== 'undefined') {
      try {
        if (typeof window.fbq === 'function' && Number(amount) > 0) {
          window.fbq('track', 'Purchase', {
            value: Number(amount) || 0,
            currency: 'XOF',
            content_name: itemTitle || itemId || 'Formation Mr Ben',
            content_ids: itemId ? [itemId] : ['formation-mrben'],
            content_type: 'product',
            order_id: newOrder.id
          });
        }
      } catch {}

      window.dispatchEvent(new Event('mrben_auth_changed'));
      window.dispatchEvent(new Event('storage'));
    }

    return { order: newOrder, isLocalDuplicate: false };
  },

  // Création asynchrone recommandée : attend la confirmation serveur + l'envoi de l'e-mail Gmail
  createOrderAsync: async (params) => {
    const { order } = storageService._persistOrderLocally(params);
    try {
      const apiRes = await apiRequest('create_order', order);
      if (apiRes && apiRes.success) {
        removePendingOrderSync(order.id);
        const officialCode = apiRes.code || order.code;
        const syncedOrder = { ...order, id: apiRes.orderId || order.id, code: officialCode };

        // Mettre à jour le code officiel si le webhook FedaPay l'avait déjà enregistré
        if (officialCode && officialCode !== order.code) {
          try {
            const curOrders = storageService.getAllOrders().map(o => o.id === order.id ? syncedOrder : o);
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(curOrders));
            const curUnlocked = storageService.getUnlockedCodes().map(u =>
              u.itemId === order.itemId && (u.userEmail || '').toLowerCase() === (order.clientEmail || '').toLowerCase()
                ? { ...u, code: officialCode }
                : u
            );
            localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(curUnlocked));
          } catch {}
        }

        return {
          order: syncedOrder,
          serverSynced: true,
          emailSent: Boolean(apiRes.emailSent)
        };
      }
    } catch {}

    return {
      order,
      serverSynced: false,
      emailSent: false
    };
  },

  // Créer une commande (rétrocompatible synchrone : lance la sync serveur sécurisée en arrière-plan)
  createOrder: (params) => {
    const { order } = storageService._persistOrderLocally(params);
    apiRequest('create_order', order)
      .then((res) => {
        if (res && res.success) {
          removePendingOrderSync(order.id);
        }
      })
      .catch(() => {});
    return order;
  },

  getAllOrders: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (!saved) return DEFAULT_ORDERS;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : DEFAULT_ORDERS;
    } catch {
      return DEFAULT_ORDERS;
    }
  },

  getAdminStats: () => {
    const orders = storageService.getAllOrders();
    const validOrders = orders.filter(o => String(o.status || '').toUpperCase() !== "BLOQUÉ");
    const totalRevenue = validOrders.reduce((sum, ord) => sum + (Number(ord.amount) || 0), 0);

    const uniqueEmails = new Set(
      validOrders
        .map(o => (o.clientEmail || '').trim().toLowerCase())
        .filter(email => email.length > 0)
    );
    const totalStudents = uniqueEmails.size;
    const totalOrders = validOrders.length;

    const countBD = validOrders.filter(o => o.itemId === "livre-bd-storytelling").length;
    const countVideo = validOrders.filter(o => o.itemId === "livre-videos-ia").length;
    const countDuo = validOrders.filter(o => o.itemId === "pack-duo-mr-ben").length;

    return {
      totalRevenue,
      totalStudents,
      totalOrders,
      countBD,
      countVideo,
      countDuo
    };
  },

  getAdminGeneratedCodes: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ADMIN_CODES);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  createAdminAccessCode: async ({ itemId, recipientName }) => {
    const codes = storageService.getAdminGeneratedCodes();
    const isBD = itemId === 'livre-bd-storytelling';
    const prefix = isBD ? 'BD' : 'VID';

    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const randPart1 = Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    const randPart2 = Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    const newCode = `${prefix}-${randPart1}-${randPart2}`;

    const itemTitle = isBD ? "L'Art du Storytelling & Bandes Dessinées" : "Création de Vidéos Virales avec l'IA";

    const newCodeEntry = {
      id: `code-${Date.now()}`,
      code: newCode,
      itemId,
      itemTitle,
      recipientName: recipientName?.trim() || "Bénéficiaire Privilégié",
      createdAt: new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date()),
      status: "DISPONIBLE",
      usedBy: null,
      usedAt: null
    };

    const apiRes = await apiRequest('create_admin_code', newCodeEntry);
    if (apiRes && apiRes.success === false) {
      return { success: false, message: apiRes.message || apiRes.error || "Erreur serveur." };
    }

    codes.unshift(newCodeEntry);
    localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(codes));
    window.dispatchEvent(new Event('storage'));

    return { success: true, ...newCodeEntry };
  },

  blockAdminCode: async (codeId) => {
    try {
      const apiRes = await apiRequest('block_admin_code', { codeId });
      if (apiRes && apiRes.success === false) {
        return false;
      }

      const codes = storageService.getAdminGeneratedCodes();
      const codeItem = codes.find(c => c.id === codeId || c.code === codeId);
      if (codeItem) {
        codeItem.status = "BLOQUÉ";
        codeItem.blockedAt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
        localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(codes));

        const unlocked = storageService.getUnlockedCodes();
        localStorage.setItem(STORAGE_KEYS.UNLOCKED_CODES, JSON.stringify(unlocked.filter(u => u.code !== codeItem.code)));

        const orders = storageService.getAllOrders();
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders.map(o =>
          o.code === codeItem.code ? { ...o, status: "BLOQUÉ" } : o
        )));

        const currentEmail = storageService.getLoggedInGmail();
        if (currentEmail && codeItem.usedBy && codeItem.usedBy.toLowerCase() === currentEmail.toLowerCase()) {
          storageService.logout();
          window.dispatchEvent(new Event('mrben_auth_changed'));
        }
      }

      window.dispatchEvent(new Event('storage'));
      return true;
    } catch {
      return false;
    }
  },

  unblockAdminCode: async (codeId) => {
    try {
      const apiRes = await apiRequest('unblock_admin_code', { codeId });
      if (apiRes && apiRes.success === false) {
        return false;
      }

      const codes = storageService.getAdminGeneratedCodes();
      const codeItem = codes.find(c => c.id === codeId || c.code === codeId);
      if (codeItem) {
        if (codeItem.usedBy) {
          codeItem.status = "UTILISÉ";
          const orders = storageService.getAllOrders();
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders.map(o =>
            o.code === codeItem.code ? { ...o, status: "Actif" } : o
          )));
        } else {
          codeItem.status = "DISPONIBLE";
        }
        delete codeItem.blockedAt;
        localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(codes));
      }

      window.dispatchEvent(new Event('storage'));
      return true;
    } catch {
      return false;
    }
  },

  deleteAdminCode: async (codeId) => {
    try {
      let codes = storageService.getAdminGeneratedCodes();
      const target = codes.find(c => c.id === codeId || c.code === codeId);

      if (target && target.status === "UTILISÉ") {
        return {
          success: false,
          message: "Ce code est actuellement activé par un élève. Veuillez d'abord cliquer sur « Bloquer » pour révoquer son accès avant de le supprimer."
        };
      }

      const apiRes = await apiRequest('delete_admin_code', { codeId });
      if (apiRes && apiRes.success === false) {
        return { success: false, message: apiRes.message || apiRes.error };
      }

      codes = codes.filter(c => c.id !== codeId && c.code !== codeId);
      localStorage.setItem(STORAGE_KEYS.ADMIN_CODES, JSON.stringify(codes));
      window.dispatchEvent(new Event('storage'));
      return { success: true };
    } catch {
      return { success: false };
    }
  },

  generateManualCode: ({ clientName, clientEmail, itemId, itemTitle, amount }) => {
    return storageService.createOrder({
      clientName: clientName || "Client WhatsApp",
      clientEmail: clientEmail || "client@direct.com",
      clientPhone: "",
      itemId,
      itemTitle,
      amount: amount || 0
    });
  },

  // =========================================================================
  // TARIFS DYNAMIQUES DES FORMATIONS
  // =========================================================================
  getFormationPrices: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FORMATION_PRICES);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          "livre-bd-storytelling": Number(parsed["livre-bd-storytelling"]) || DEFAULT_PRICES["livre-bd-storytelling"],
          "livre-videos-ia": Number(parsed["livre-videos-ia"]) || DEFAULT_PRICES["livre-videos-ia"]
        };
      }
      return { ...DEFAULT_PRICES };
    } catch {
      return { ...DEFAULT_PRICES };
    }
  },

  getFormationOriginalPrices: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FORMATION_ORIGINAL_PRICES);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          "livre-bd-storytelling": Number(parsed["livre-bd-storytelling"]) || DEFAULT_ORIGINAL_PRICES["livre-bd-storytelling"],
          "livre-videos-ia": Number(parsed["livre-videos-ia"]) || DEFAULT_ORIGINAL_PRICES["livre-videos-ia"]
        };
      }
      return { ...DEFAULT_ORIGINAL_PRICES };
    } catch {
      return { ...DEFAULT_ORIGINAL_PRICES };
    }
  },

  getFormationPrice: (bookId) => {
    const prices = storageService.getFormationPrices();
    return Number(prices[bookId]) || DEFAULT_PRICES[bookId] || 2500;
  },

  getFormationOriginalPrice: (bookId) => {
    const orig = storageService.getFormationOriginalPrices();
    return Number(orig[bookId]) || DEFAULT_ORIGINAL_PRICES[bookId] || (storageService.getFormationPrice(bookId) * 2);
  },

  setFormationPrices: async (newPrices, newOriginalPrices = null) => {
    try {
      const current = storageService.getFormationPrices();
      const currentOrig = storageService.getFormationOriginalPrices();

      let targetPrices = newPrices;
      let targetOrig = newOriginalPrices;
      if (newPrices && typeof newPrices === 'object' && ('prices' in newPrices || 'originalPrices' in newPrices)) {
        targetPrices = newPrices.prices || current;
        targetOrig = newPrices.originalPrices || currentOrig;
      }

      const updated = {
        "livre-bd-storytelling": Math.max(0, Math.round(Number(targetPrices?.["livre-bd-storytelling"]) || current["livre-bd-storytelling"])),
        "livre-videos-ia": Math.max(0, Math.round(Number(targetPrices?.["livre-videos-ia"]) || current["livre-videos-ia"]))
      };

      const updatedOrig = {
        "livre-bd-storytelling": Math.max(0, Math.round(Number(targetOrig?.["livre-bd-storytelling"]) || currentOrig["livre-bd-storytelling"] || (updated["livre-bd-storytelling"] * 2))),
        "livre-videos-ia": Math.max(0, Math.round(Number(targetOrig?.["livre-videos-ia"]) || currentOrig["livre-videos-ia"] || (updated["livre-videos-ia"] * 2)))
      };

      const apiRes = await apiRequest('update_prices', { prices: updated, originalPrices: updatedOrig });
      if (apiRes && apiRes.success === false) {
        return { success: false, message: apiRes.message || apiRes.error, prices: current, originalPrices: currentOrig };
      }

      localStorage.setItem(STORAGE_KEYS.FORMATION_PRICES, JSON.stringify(updated));
      localStorage.setItem(STORAGE_KEYS.FORMATION_ORIGINAL_PRICES, JSON.stringify(updatedOrig));

      const eventDetail = { success: true, prices: updated, originalPrices: updatedOrig };
      window.dispatchEvent(new CustomEvent('mrben_price_changed', { detail: eventDetail }));
      window.dispatchEvent(new Event('storage'));
      return eventDetail;
    } catch {
      return { success: false, prices: DEFAULT_PRICES, originalPrices: DEFAULT_ORIGINAL_PRICES };
    }
  },

  resetFormationPrices: async () => {
    return storageService.setFormationPrices(DEFAULT_PRICES, DEFAULT_ORIGINAL_PRICES);
  },

  // =========================================================================
  // AUTHENTIFICATION & MOT DE PASSE ADMINISTRATEUR MR BEN
  // =========================================================================
  verifyAdminPassword: async (password) => {
    const clean = String(password || '').trim();
    if (!clean) return { success: false, message: 'Veuillez saisir votre mot de passe.' };

    const res = await apiRequest('verify_admin_password', { password: clean }, 'POST', { useAdminAuth: false });
    if (res && res.success) {
      if (res.adminToken) {
        storageService.setAdminToken(res.adminToken);
      }
      return { success: true };
    }
    if (res && res.message) {
      return { success: false, message: res.message };
    }

    return { success: false, message: 'Impossible de contacter le serveur. Vérifiez votre connexion internet.' };
  },

  updateAdminPassword: async (currentPassword, newPassword) => {
    const current = String(currentPassword || '').trim();
    const next = String(newPassword || '').trim();

    if (!next) return { success: false, message: 'Le nouveau mot de passe ne peut pas être vide.' };
    if (next.length < 6) return { success: false, message: 'Le mot de passe doit comporter au moins 6 caractères.' };

    const res = await apiRequest('update_admin_password', {
      currentPassword: current,
      newPassword: next
    });
    if (res && res.success) {
      if (res.adminToken) {
        storageService.setAdminToken(res.adminToken);
      }
      return { success: true, message: res.message || 'Mot de passe modifié avec succès !' };
    }
    return { success: false, message: res?.message || res?.error || 'Erreur lors de la modification du mot de passe.' };
  },

  // =========================================================================
  // GESTION DES CODES PROMO & PROMOTEURS
  // =========================================================================
  setPendingPromoCode: (code) => {
    try {
      if (!code) return;
      const clean = String(code).trim().toUpperCase();
      sessionStorage.setItem(STORAGE_KEYS.PENDING_PROMO, clean);
      localStorage.removeItem(STORAGE_KEYS.PENDING_PROMO);
      window.dispatchEvent(new CustomEvent('mrben_promo_detected', { detail: { code: clean } }));
    } catch {}
  },

  getPendingPromoCode: () => {
    try {
      const code = sessionStorage.getItem(STORAGE_KEYS.PENDING_PROMO);
      return code ? String(code).trim().toUpperCase() : null;
    } catch {
      return null;
    }
  },

  clearPendingPromoCode: () => {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.PENDING_PROMO);
      localStorage.removeItem(STORAGE_KEYS.PENDING_PROMO);
      window.dispatchEvent(new CustomEvent('mrben_promo_cleared'));
    } catch {}
  },

  // Détecter et mémoriser un code promo acheteur depuis l'URL (lecture seule, SANS jamais créer de promoteur !)
  detectAndSavePromoFromUrl: () => {
    try {
      if (typeof window === 'undefined' || isPromoterRouteUrl()) return null;

      let promo = null;
      if (window.location.search) {
        const params = new URLSearchParams(window.location.search);
        promo = params.get('promo') || params.get('code');
      }

      if (!promo && window.location.hash && (window.location.hash.includes('promo=') || window.location.hash.includes('code='))) {
        const queryStr = window.location.hash.includes('?')
          ? window.location.hash.split('?')[1]
          : window.location.hash.replace('#', '');
        const params = new URLSearchParams(queryStr);
        promo = params.get('promo') || params.get('code');
      }

      if (promo) {
        const clean = String(promo).trim().toUpperCase();
        storageService.setPendingPromoCode(clean);
        return clean;
      }
    } catch {}
    return null;
  },

  getAllPromoters: () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROMOTERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return DEFAULT_PROMOTERS;
    } catch {
      return DEFAULT_PROMOTERS;
    }
  },

  getPromoterById: (id) => {
    if (!id) return null;
    const clean = String(id).trim();
    const cleanUpper = clean.toUpperCase();
    const list = storageService.getAllPromoters();
    return list.find(p => p.id === clean || (p.codePromo && p.codePromo.toUpperCase() === cleanUpper)) || null;
  },

  getPromoterByCode: (code) => {
    if (!code) return null;
    const clean = String(code).trim().toUpperCase();
    const list = storageService.getAllPromoters();
    return list.find(p => (p.codePromo && p.codePromo.toUpperCase() === clean) || p.id === code) || null;
  },

  // Infos non sensibles pour l'écran de connexion promoteur
  getPromoterPublic: async ({ id = '', code = '' } = {}) => {
    const query = {};
    if (id) query.id = id;
    if (code) query.code = code;
    const res = await apiRequest('get_promoter_public', query, 'GET', { useAdminAuth: false });
    if (res && res.success && res.promoter) {
      return { success: true, promoter: res.promoter };
    }
    return { success: false, message: res?.message || 'Compte promoteur introuvable.' };
  },

  // Connexion promoteur vérifiée côté serveur (mot de passe haché + token signé)
  loginPromoterAsync: async (promoterIdOrCode, password) => {
    const cleanId = String(promoterIdOrCode || '').trim();
    const res = await apiRequest('promoter_login', {
      promoterId: cleanId,
      codePromo: cleanId.toUpperCase(),
      password: String(password || '').trim()
    }, 'POST', { useAdminAuth: false });

    if (res && res.success && res.promoter) {
      if (res.promoterToken) {
        storageService.setPromoterToken(res.promoter.id, res.promoter.codePromo, res.promoterToken);
      }
      return { success: true, promoter: res.promoter, promoterToken: res.promoterToken };
    }

    return {
      success: false,
      needsSetup: Boolean(res?.needsSetup),
      message: res?.message || res?.error || 'Mot de passe incorrect.'
    };
  },

  // Rafraîchissement authentifié du tableau de bord promoteur
  fetchPromoterMeAsync: async (promoterId, codePromo = '') => {
    const token = storageService.getPromoterToken(promoterId, codePromo);
    if (!token) return { success: false, authRequired: true };

    const res = await apiRequest('get_promoter_me', {}, 'GET', {
      useAdminAuth: false,
      promoterToken: token
    });

    if (res && res.success && res.promoter) {
      return { success: true, promoter: res.promoter };
    }

    if (res?.authRequired || res?.blocked) {
      storageService.clearPromoterToken(promoterId, codePromo);
    }

    return {
      success: false,
      authRequired: Boolean(res?.authRequired),
      blocked: Boolean(res?.blocked),
      message: res?.message || 'Session expirée.'
    };
  },

  createPromoter: async ({ nom, prenom, codePromo, whatsapp, targetBookId, reductionPct, commissionPct }) => {
    try {
      const list = storageService.getAllPromoters();
      const cleanCode = (codePromo || '').trim().toUpperCase();

      if (!cleanCode) {
        return { success: false, message: "Le code promo ne peut pas être vide." };
      }

      const existing = list.find(p => (p.codePromo || '').toUpperCase() === cleanCode);
      if (existing) {
        return { success: false, message: `Le code promo "${cleanCode}" existe déjà. Veuillez en choisir un autre.` };
      }

      const newPromoter = {
        id: `prom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        nom: (nom || '').trim(),
        prenom: (prenom || '').trim(),
        codePromo: cleanCode,
        whatsapp: (whatsapp || '').trim(),
        targetBookId: targetBookId || 'all',
        reductionPct: Math.max(1, Math.min(90, Math.round(Number(reductionPct) || 20))),
        commissionPct: Math.max(1, Math.min(90, Math.round(Number(commissionPct) || 50))),
        hasPassword: false,
        status: 'ACTIF',
        salesCount: 0,
        totalEarned: 0,
        salesHistory: [],
        createdAt: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        })
      };

      const apiRes = await apiRequest('create_promoter', newPromoter);
      if (apiRes && apiRes.success === false) {
        return { success: false, message: apiRes.message || apiRes.error || "Erreur lors de la création du promoteur." };
      }

      const savedPromoter = apiRes?.promoter || newPromoter;
      const updated = [savedPromoter, ...list];
      localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));

      return { success: true, promoter: savedPromoter };
    } catch {
      return { success: false, message: "Erreur lors de la création du promoteur." };
    }
  },

  updatePromoter: async ({ id, codePromo, reductionPct, commissionPct, nom, prenom, whatsapp, targetBookId }) => {
    try {
      const list = storageService.getAllPromoters();
      const cleanCode = (codePromo || '').trim().toUpperCase();

      if (!cleanCode) {
        return { success: false, message: "Le code promo ne peut pas être vide." };
      }

      const duplicate = list.find(p => p.id !== id && (p.codePromo || '').trim().toUpperCase() === cleanCode);
      if (duplicate) {
        return {
          success: false,
          message: `Le code promo "${cleanCode}" est déjà attribué à ${duplicate.prenom || duplicate.nom || 'un autre promoteur'}.`
        };
      }

      const idx = list.findIndex(p => p.id === id);
      if (idx === -1) {
        return { success: false, message: "Promoteur introuvable." };
      }

      const payload = {
        promoterId: id,
        id,
        codePromo: cleanCode,
        reductionPct: Math.max(1, Math.min(90, Math.round(Number(reductionPct) || 20))),
        commissionPct: Math.max(1, Math.min(90, Math.round(Number(commissionPct) || 50))),
        nom: nom !== undefined ? (nom || '').trim() : (list[idx].nom || ''),
        prenom: prenom !== undefined ? (prenom || '').trim() : (list[idx].prenom || ''),
        whatsapp: whatsapp !== undefined ? (whatsapp || '').trim() : (list[idx].whatsapp || ''),
        targetBookId: targetBookId !== undefined ? (targetBookId || 'all') : (list[idx].targetBookId || 'all')
      };

      const apiRes = await apiRequest('update_promoter', payload);
      if (apiRes && apiRes.success === false) {
        return { success: false, message: apiRes.message || apiRes.error || "Erreur lors de la modification." };
      }

      list[idx] = { ...list[idx], ...(apiRes?.promoter || payload) };
      localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(list));
      window.dispatchEvent(new Event('storage'));

      return { success: true, promoter: list[idx] };
    } catch {
      return { success: false, message: "Erreur lors de la modification du promoteur." };
    }
  },

  setPromoterPassword: async (promoterId, password, email = '', payoutPhone = '', codePromo = '') => {
    try {
      const cleanId = String(promoterId || '').trim();
      const cleanCode = String(codePromo || '').trim().toUpperCase();
      const cleanPwd = String(password || '').trim();
      const token = storageService.getPromoterToken(cleanId, cleanCode);

      const apiRes = await apiRequest('set_promoter_password', {
        promoterId: cleanId,
        codePromo: cleanCode,
        password: cleanPwd,
        email: String(email || '').trim().toLowerCase(),
        payoutPhone: String(payoutPhone || '').trim()
      }, 'POST', { useAdminAuth: false, promoterToken: token });

      if (apiRes && apiRes.success && apiRes.promoter) {
        if (apiRes.promoterToken) {
          storageService.setPromoterToken(apiRes.promoter.id, apiRes.promoter.codePromo, apiRes.promoterToken);
        }
        return { success: true, promoter: apiRes.promoter, promoterToken: apiRes.promoterToken };
      }

      return {
        success: false,
        message: apiRes?.error || apiRes?.message || "Erreur lors de l'enregistrement du mot de passe."
      };
    } catch {
      return { success: false, message: "Erreur lors de l'enregistrement du mot de passe." };
    }
  },

  updatePromoterProfile: async (promoterId, email = '', payoutPhone = '', codePromo = '') => {
    try {
      const token = storageService.getPromoterToken(promoterId, codePromo);
      const apiRes = await apiRequest('update_promoter_profile', {
        promoterId,
        codePromo,
        email: String(email || '').trim().toLowerCase(),
        payoutPhone: String(payoutPhone || '').trim()
      }, 'POST', { useAdminAuth: false, promoterToken: token });

      if (apiRes && apiRes.success) {
        return { success: true };
      }
      return { success: false, message: apiRes?.error || "Erreur lors de la mise à jour." };
    } catch {
      return { success: false, message: "Erreur lors de la mise à jour." };
    }
  },

  // Vérification serveur du compte Google pour la récupération promoteur
  findPromoterByGoogle: async (accessToken, codePromo = '') => {
    try {
      const res = await apiRequest('find_promoter_by_google', {
        accessToken: String(accessToken || '').trim(),
        codePromo: String(codePromo || '').trim().toUpperCase()
      }, 'POST', { useAdminAuth: false });

      if (res && res.success && res.promoter) {
        if (res.promoterToken) {
          storageService.setPromoterToken(res.promoter.id, res.promoter.codePromo, res.promoterToken);
        }
        return res;
      }

      return {
        success: false,
        error: res?.error || "Ce compte Google n'est associé à aucun compte promoteur officiel."
      };
    } catch {
      return {
        success: false,
        error: "Erreur de connexion au serveur lors de la vérification Google."
      };
    }
  },

  sendPromoterResetCode: async (promoterId, email = '', codePromo = '') => {
    try {
      const res = await apiRequest('send_promoter_reset_code', {
        promoterId,
        email,
        codePromo
      }, 'POST', { useAdminAuth: false });
      return res || { success: false, error: "Erreur de connexion au serveur." };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Erreur de connexion au serveur pour l'envoi du code."
      };
    }
  },

  verifyPromoterResetCode: async (promoterId, code, newPassword) => {
    try {
      const res = await apiRequest('verify_promoter_reset_code', {
        promoterId,
        code: String(code).trim(),
        newPassword: String(newPassword).trim()
      }, 'POST', { useAdminAuth: false });

      if (res && res.success && res.promoter && res.promoterToken) {
        storageService.setPromoterToken(res.promoter.id, res.promoter.codePromo, res.promoterToken);
      }

      return res || { success: false, error: "Erreur lors de la validation du code." };
    } catch (err) {
      return {
        success: false,
        error: err.message || "Erreur lors de la validation du code."
      };
    }
  },

  adminResetPromoterPassword: async (promoterId, newPassword = '') => {
    try {
      const res = await apiRequest('admin_reset_promoter_password', {
        promoterId,
        password: String(newPassword).trim()
      });
      if (res && res.success) {
        const list = storageService.getAllPromoters();
        const idx = list.findIndex(p => p.id === promoterId);
        if (idx !== -1) {
          list[idx].hasPassword = Boolean(String(newPassword).trim());
          list[idx].passwordSetAt = list[idx].hasPassword ? new Date().toISOString() : null;
          localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(list));
          window.dispatchEvent(new Event('storage'));
        }
        return res;
      }
      return { success: false, error: res?.error || res?.message || "Impossible de réinitialiser le mot de passe." };
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  // Conservé pour compatibilité : redirige vers le statut local uniquement si hors ligne
  verifyPromoterLogin: (promoterId, password) => {
    const promoter = storageService.getPromoterById(promoterId) || storageService.getPromoterByCode(promoterId);
    if (!promoter) return { success: false, message: "Compte promoteur introuvable." };
    if (promoter.status === 'BLOQUÉ') {
      return { success: false, message: "Ce compte promoteur a été bloqué par l'administration." };
    }
    if (!promoter.hasPassword && !promoter.password) {
      return { success: false, needsSetup: true, message: "Vous devez d'abord créer votre mot de passe." };
    }
    if (!password) {
      return { success: false, message: "Mot de passe incorrect." };
    }
    return { success: false, message: "Connexion au serveur requise pour vérifier votre mot de passe." };
  },

  togglePromoterStatus: async (promoterId) => {
    try {
      const apiRes = await apiRequest('toggle_promoter_status', { promoterId });
      if (apiRes && apiRes.success === false) return null;

      const list = storageService.getAllPromoters();
      const idx = list.findIndex(p => p.id === promoterId);
      if (idx === -1) return null;
      list[idx].status = apiRes?.newStatus || (list[idx].status === 'ACTIF' ? 'BLOQUÉ' : 'ACTIF');
      localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(list));
      window.dispatchEvent(new Event('storage'));
      return list[idx];
    } catch {
      return null;
    }
  },

  deletePromoter: async (promoterId) => {
    try {
      const apiRes = await apiRequest('delete_promoter', { promoterId });
      if (apiRes && apiRes.success === false) return false;

      const list = storageService.getAllPromoters();
      const filtered = list.filter(p => p.id !== promoterId);
      localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(filtered));
      window.dispatchEvent(new Event('storage'));
      return true;
    } catch {
      return false;
    }
  },

  // Calcul et validation locale d'un code promo réel (jamais de fabrication depuis l'URL)
  validatePromoCode: (code, bookId) => {
    if (!code) return { valid: false, message: "Veuillez saisir un code promo." };
    const clean = String(code).trim().toUpperCase();
    const promoter = storageService.getPromoterByCode(clean);

    if (!promoter) {
      return { valid: false, message: "Ce code promo n'existe pas." };
    }
    if (promoter.status === 'BLOQUÉ') {
      return { valid: false, message: "Ce code promo a été désactivé." };
    }
    if (promoter.targetBookId && promoter.targetBookId !== 'all' && promoter.targetBookId !== bookId) {
      return { valid: false, message: "Ce code promo n'est pas valable pour cette formation." };
    }

    const originalPrice = storageService.getFormationPrice(bookId);
    const reductionPct = Math.max(0, Math.min(90, Number(promoter.reductionPct) || 0));
    const discountAmount = Math.round((originalPrice * reductionPct) / 100);
    const finalPrice = Math.max(0, originalPrice - discountAmount);

    const commissionPct = Math.max(0, Math.min(90, Number(promoter.commissionPct) || 0));
    const commissionAmount = Math.round((finalPrice * commissionPct) / 100);
    const mrBenShare = Math.max(0, finalPrice - commissionAmount);

    return {
      valid: true,
      promoter,
      originalPrice,
      reductionPct,
      discountAmount,
      finalPrice,
      commissionPct,
      commissionAmount,
      mrBenShare
    };
  },

  // Validation promo cloud asynchrone (pour codes fraîchement créés)
  validatePromoCodeAsync: async (code, bookId) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, message: "Veuillez saisir un code promo." };

    const local = storageService.validatePromoCode(clean, bookId);
    if (local.valid) return local;

    const apiRes = await apiRequest('validate_promo', { code: clean, bookId: bookId || 'livre-bd-storytelling' }, 'GET', { useAdminAuth: false });
    if (apiRes && apiRes.valid) {
      return apiRes;
    }
    return { valid: false, message: apiRes?.message || local.message || "Code promo invalide." };
  },

  // Mise à jour locale optimiste de l'historique promo (le backend gère la comptabilité officielle idempotente)
  recordPromoSale: (promoCode, { bookId, bookTitle, buyerName, buyerEmail, orderId, paidAmount }) => {
    try {
      const list = storageService.getAllPromoters();
      const cleanCode = (promoCode || '').trim().toUpperCase();
      const idx = list.findIndex(p => (p.codePromo || '').toUpperCase() === cleanCode);
      if (idx === -1) return false;

      const promoter = list[idx];
      const existingHistory = Array.isArray(promoter.salesHistory) ? promoter.salesHistory : [];
      if (orderId && existingHistory.some(s => s.orderId === orderId)) {
        return false;
      }

      const commissionPct = Number(promoter.commissionPct) || 50;
      const commissionAmount = Math.round((paidAmount * commissionPct) / 100);

      const saleRecord = {
        id: `sale_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }),
        orderId: orderId || '',
        bookId,
        bookTitle: bookTitle || 'Formation Mr Ben',
        buyerName: buyerName || 'Élève',
        buyerEmail: buyerEmail || '',
        paidAmount,
        commissionEarned: commissionAmount
      };

      promoter.salesCount = (promoter.salesCount || 0) + 1;
      promoter.totalEarned = (promoter.totalEarned || 0) + commissionAmount;
      promoter.salesHistory = [saleRecord, ...existingHistory];

      list[idx] = promoter;
      localStorage.setItem(STORAGE_KEYS.PROMOTERS, JSON.stringify(list));
      window.dispatchEvent(new Event('storage'));
      return true;
    } catch {
      return false;
    }
  }
};

// Synchronisation automatique dès le chargement dans le navigateur
if (typeof window !== 'undefined') {
  setTimeout(() => {
    storageService.initCloudSync();
  }, 100);
}
