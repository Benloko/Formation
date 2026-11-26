import React, { useState, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { TypewriterMessage } from './components/TypewriterMessage';
import { AnimatedStickers } from './components/AnimatedStickers';
import { FormationsBookView } from './components/FormationsBookView';
import { UnlockModal } from './components/UnlockModal';
import { ServicesBookView } from './components/ServicesBookView';
import { ContactBookView } from './components/ContactBookView';
import { CheckoutModal } from './components/CheckoutModal';
import { BonusModal } from './components/BonusModal';
import { BookReader } from './components/BookReader';
import { InAppBrowserBanner } from './components/InAppBrowserBanner';
import { detectInAppBrowser } from './utils/inAppBrowser';
import { storageService } from './services/storageService';
import { analyticsService } from './services/analyticsService';
import { BOOKS_DATA } from './data/booksData';
import { ArrowRight, Sparkles } from 'lucide-react';
import './App.css';

// Chargement différé des espaces Admin & Promoteur pour alléger fortement le chargement mobile initial
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const PromoterPortal = lazy(() => import('./components/PromoterPortal').then(m => ({ default: m.PromoterPortal })));

const isPromoterUrl = () => {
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

const hasBuyerPromoInUrl = () => {
  if (typeof window === 'undefined' || isPromoterUrl()) return false;
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  return (
    search.includes('promo=') ||
    search.includes('code=') ||
    hash.includes('promo=') ||
    hash.includes('code=')
  );
};

// Helper pour synchroniser et analyser l'ancre URL (#formations, #services, #contact, #lecture, etc.) ou paramètres de requête
const parseHash = () => {
  const hash = window.location.hash || '';
  let tabParam = '';
  try {
    if (typeof window !== 'undefined' && window.location.search) {
      const sp = new URLSearchParams(window.location.search);
      tabParam = (sp.get('tab') || sp.get('view') || '').toLowerCase();
    }
  } catch {}

  let cleanHash = (hash || '').toLowerCase();
  if (cleanHash.includes('?')) {
    cleanHash = cleanHash.split('?')[0];
  }

  if (cleanHash === '#admin' || tabParam === 'admin') {
    return { isAdmin: true };
  }
  if (cleanHash.startsWith('#promoteur') || cleanHash.startsWith('#espace-promoteur') || tabParam === 'promoteur') {
    return { isPromoter: true };
  }
  if (cleanHash.startsWith('#formation') || tabParam === 'formation' || tabParam === 'formations') {
    return { tab: 'FORMATIONS' };
  }
  if (cleanHash.startsWith('#service') || tabParam === 'service' || tabParam === 'services') {
    return { tab: 'SERVICES' };
  }
  if (cleanHash.startsWith('#contact') || tabParam === 'contact') {
    return { tab: 'CONTACT' };
  }
  if (cleanHash.startsWith('#about') || cleanHash.startsWith('#a-propos') || tabParam === 'about') {
    return { tab: 'ABOUT' };
  }
  if (cleanHash.startsWith('#lecture') || cleanHash.startsWith('#reader') || tabParam === 'reader' || tabParam === 'lecture') {
    let bookId = null;
    if (hash.includes('?')) {
      const queryStr = hash.split('?')[1];
      const params = new URLSearchParams(queryStr);
      bookId = params.get('book');
    }
    return { tab: 'READER', bookId };
  }
  if (cleanHash === '#accueil' || cleanHash === '#home' || tabParam === 'home') {
    return { tab: 'HOME' };
  }
  return null;
};

export function App() {
  // Restauration intelligente de l'état de navigation au rechargement (F5 / Refresh)
  const getInitialNavigation = () => {
    const hasPromoInUrl = hasBuyerPromoInUrl();
    let hasAccessLink = false;
    let queryBookId = null;
    try {
      const sp = new URLSearchParams(window.location.search || '');
      hasAccessLink = Boolean((sp.get('access') || '').trim());
      queryBookId = sp.get('book');
    } catch {}

    const fromHash = parseHash();
    if (fromHash?.tab) {
      const targetBookId = fromHash.bookId || queryBookId;
      let book = BOOKS_DATA[0];
      if (targetBookId) {
        const found = BOOKS_DATA.find(b => b.id === targetBookId);
        if (found) book = found;
      }

      // Si lien d'accès direct depuis l'e-mail Gmail (?access=...), attendre le déblocage auto sans ouvrir Checkout
      if (fromHash.tab === 'READER' && !storageService.isBookUnlocked(book.id)) {
        return { tab: 'FORMATIONS', book, openCheckout: !hasAccessLink };
      }

      return { tab: fromHash.tab, book };
    }

    if (hasAccessLink) {
      const found = queryBookId ? BOOKS_DATA.find(b => b.id === queryBookId) : null;
      return { tab: 'FORMATIONS', book: found || BOOKS_DATA[0] };
    }

    if (hasPromoInUrl) {
      return { tab: 'FORMATIONS', book: BOOKS_DATA[0] };
    }

    try {
      const savedTab = sessionStorage.getItem('mrben_active_tab');
      const savedBookId = sessionStorage.getItem('mrben_selected_book_id');
      if (savedTab) {
        let book = BOOKS_DATA[0];
        if (savedBookId) {
          const found = BOOKS_DATA.find(b => b.id === savedBookId);
          if (found) book = found;
        }

        if (savedTab === 'READER' && !storageService.isBookUnlocked(book.id)) {
          return { tab: 'FORMATIONS', book };
        }

        return { tab: savedTab, book };
      }
    } catch {}

    return { tab: 'HOME', book: BOOKS_DATA[0] };
  };

  const initialNav = React.useMemo(() => getInitialNavigation(), []);
  const [activeTab, setActiveTab] = useState(initialNav.tab);
  const [selectedBookForAction, setSelectedBookForAction] = useState(initialNav.book);
  const [isUnlockOpen, setIsUnlockOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(() => initialNav.openCheckout || false);
  const [isBonusOpen, setIsBonusOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(() => Boolean(parseHash()?.isAdmin));
  const [isPromoterOpen, setIsPromoterOpen] = useState(() => Boolean(parseHash()?.isPromoter));

  // Détection des navigateurs intégrés (Facebook Lite, Instagram, TikTok) pour masquer l'interface
  const [isInAppActive, setIsInAppActive] = useState(() => {
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mrben_skip_inapp_guard') === 'true') {
        return false;
      }
      return detectInAppBrowser().isInApp;
    } catch {
      return false;
    }
  });

  // Bannière de code promo détecté via lien d'un promoteur (UNIQUEMENT si code promo valide côté serveur)
  const resolveActivePromoBanner = () => {
    try {
      if (!hasBuyerPromoInUrl() && !storageService.getPendingPromoCode()) {
        return null;
      }
      const code = storageService.detectAndSavePromoFromUrl() || storageService.getPendingPromoCode();
      if (!code) return null;

      const promoter = storageService.getPromoterByCode(code);
      if (!promoter || promoter.status === 'BLOQUÉ') {
        return null;
      }
      return {
        code: promoter.codePromo || code,
        reductionPct: promoter.reductionPct || 20,
        targetBookId: promoter.targetBookId || 'all'
      };
    } catch {
      return null;
    }
  };

  const [activePromoBanner, setActivePromoBanner] = useState(() => resolveActivePromoBanner());

  const [, setAuthTick] = useState(0);

  React.useEffect(() => {
    // 1. Flux de démarrage séquentiel : lien direct Gmail (?access=...) -> retour Mobile Money FedaPay -> sync cloud
    const runStartupFlows = async () => {
      try {
        if (typeof window === 'undefined') return;
        const urlParams = new URLSearchParams(window.location.search);

        // 1a. Lien direct envoyé dans le Gmail de l'élève (?book=...&access=MB-...)
        const directAccessCode = (urlParams.get('access') || '').trim();
        const requestedBookId = (urlParams.get('book') || '').trim();
        if (directAccessCode) {
          const cleanBookTarget = requestedBookId && requestedBookId !== 'pack-duo-mr-ben' ? requestedBookId : '';
          const res = await storageService.unlockWithCodeAsync(directAccessCode, cleanBookTarget);

          // Retirer le code personnel de la barre d'adresse dès qu'il est traité
          const targetId = cleanBookTarget || res?.order?.itemId || 'livre-bd-storytelling';
          const matchedBook = BOOKS_DATA.find(b => b.id === targetId) || BOOKS_DATA[0];

          if (res && res.success) {
            setIsCheckoutOpen(false);
            setIsUnlockOpen(false);
            if (!cleanBookTarget && res.order?.itemId === 'pack-duo-mr-ben') {
              setSelectedBookForAction(BOOKS_DATA[0]);
              setActiveTab('FORMATIONS');
              window.history.replaceState({}, document.title, window.location.pathname + '#formations');
            } else {
              setSelectedBookForAction(matchedBook);
              setActiveTab('READER');
              window.history.replaceState(
                { tab: 'READER', bookId: matchedBook.id },
                document.title,
                `${window.location.pathname}#lecture?book=${encodeURIComponent(matchedBook.id)}`
              );
            }
            return;
          } else {
            window.history.replaceState({}, document.title, window.location.pathname + '#formations');
          }
        }

        // 1b. Retour de paiement FedaPay (redirection Mobile Money MTN, Moov, Wave)
        const status = (urlParams.get('status') || urlParams.get('fedapay_status') || '').toLowerCase();
        const txId = urlParams.get('id') || urlParams.get('transaction_id') || '';

        if (status === 'approved' || status === 'completed') {
          const pending = storageService.getPendingPaymentIntent();
          const isRecentIntent = pending && pending.timestamp && (Date.now() - pending.timestamp < 2 * 60 * 60 * 1000);
          if (pending && pending.bookId && isRecentIntent) {
            // Attendre l'enregistrement serveur + l'envoi de l'e-mail Gmail AVANT la synchro cloud
            const orderRes = await storageService.createOrderAsync({
              clientName: (pending.selectedGmail || 'client').split('@')[0],
              clientEmail: pending.selectedGmail || 'client@mrben.com',
              clientPhone: '',
              itemId: pending.bookId,
              itemTitle: pending.bookTitle,
              amount: pending.payablePrice || 2500,
              paymentMethod: 'FedaPay Mobile Redirect',
              transactionId: txId,
              promoCode: pending.promoCode,
              discountAmount: pending.discountAmount || 0
            });
            const createdOrder = orderRes.order;

            if (pending.promoCode) {
              storageService.recordPromoSale(pending.promoCode, {
                bookId: pending.bookId,
                bookTitle: pending.bookTitle,
                buyerName: (pending.selectedGmail || 'client').split('@')[0],
                buyerEmail: pending.selectedGmail,
                orderId: createdOrder?.id || '',
                paidAmount: pending.payablePrice || 2500
              });
            }

            storageService.clearPendingPaymentIntent();
            if (pending.selectedGmail) {
              storageService.setLoggedInGmail(pending.selectedGmail);
            }

            await storageService.initCloudSync(pending.selectedGmail || null);

            // Ouvrir directement la formation débloquée pour l'élève !
            const bookToOpen = BOOKS_DATA.find(b => b.id === pending.bookId) || BOOKS_DATA[0];
            setSelectedBookForAction(bookToOpen);
            setActiveTab('READER');
            setIsCheckoutOpen(false);

            // Nettoyer l'URL sans recharger la page
            const cleanUrl = `${window.location.pathname}#lecture?book=${encodeURIComponent(bookToOpen.id)}`;
            window.history.replaceState({ tab: 'READER', bookId: bookToOpen.id }, document.title, cleanUrl);
            return;
          }
        }

        // 2. Synchronisation initiale avec le cloud Hostinger
        await storageService.initCloudSync();

        // Si l'utilisateur arrivait directement sur #lecture et que le cloud vient de confirmer son accès
        const fromHashNow = parseHash();
        if (fromHashNow?.tab === 'READER') {
          const targetBk = fromHashNow.bookId
            ? (BOOKS_DATA.find(b => b.id === fromHashNow.bookId) || BOOKS_DATA[0])
            : BOOKS_DATA[0];
          if (storageService.isBookUnlocked(targetBk.id)) {
            setSelectedBookForAction(targetBk);
            setIsCheckoutOpen(false);
            setActiveTab('READER');
          }
        }
      } catch {}
    };

    runStartupFlows();

    // Synchronisation périodique avec le cloud Hostinger
    const syncInterval = setInterval(() => {
      storageService.initCloudSync();
    }, 60000);

    const onWindowFocus = () => {
      storageService.initCloudSync();
    };
    window.addEventListener('focus', onWindowFocus);

    const handleAuthEvent = () => {
      setAuthTick(t => t + 1);
    };
    window.addEventListener('mrben_auth_changed', handleAuthEvent);
    window.addEventListener('storage', handleAuthEvent);

    const checkPromo = () => {
      setActivePromoBanner(resolveActivePromoBanner());
    };

    const onPromoCleared = () => {
      setActivePromoBanner(null);
    };

    const onPromoDetected = () => {
      setActivePromoBanner(resolveActivePromoBanner());
    };

    checkPromo();
    window.addEventListener('hashchange', checkPromo);
    window.addEventListener('mrben_cloud_synced', checkPromo);
    window.addEventListener('mrben_promo_detected', onPromoDetected);
    window.addEventListener('mrben_promo_cleared', onPromoCleared);
    return () => {
      clearInterval(syncInterval);
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('mrben_auth_changed', handleAuthEvent);
      window.removeEventListener('storage', handleAuthEvent);
      window.removeEventListener('hashchange', checkPromo);
      window.removeEventListener('mrben_cloud_synced', checkPromo);
      window.removeEventListener('mrben_promo_detected', onPromoDetected);
      window.removeEventListener('mrben_promo_cleared', onPromoCleared);
    };
  }, []);

  // Suivi analytics automatique de la vue active & lecture d'extraits
  React.useEffect(() => {
    const formationId = selectedBookForAction?.id || '';
    if (activeTab === 'READER') {
      if (formationId && storageService.isBookUnlocked(formationId)) {
        analyticsService.trackPageView('#lecture', formationId);
      } else {
        analyticsService.trackDemoRead(formationId || 'lecture-demo');
      }
    } else {
      analyticsService.trackPageView(window.location.pathname + (window.location.hash || ''), formationId);
    }
  }, [activeTab]);

  const getTabHash = (tab, book = null) => {
    if (tab === 'FORMATIONS') return '#formations';
    if (tab === 'SERVICES') return '#services';
    if (tab === 'CONTACT') return '#contact';
    if (tab === 'ABOUT') return '#a-propos';
    if (tab === 'READER') {
      const bId = book?.id || selectedBookForAction?.id;
      return bId ? `#lecture?book=${encodeURIComponent(bId)}` : '#lecture';
    }
    return '';
  };

  const handleSelectTab = (tab, book = null) => {
    if (tab === activeTab && !book) return;

    const newHash = getTabHash(tab, book);
    const targetUrl = newHash || window.location.pathname;

    // Si on change de vue, on ajoute une entrée dans l'historique du navigateur
    if (window.location.hash !== newHash) {
      window.history.pushState({ tab, bookId: book?.id }, '', targetUrl);
    }

    if (book) {
      setSelectedBookForAction(book);
      if (tab === 'FORMATIONS') {
        analyticsService.trackFormationView(book.id);
      }
    }
    setActiveTab(tab);
  };

  const handleCloseView = () => {
    if (activeTab === 'READER') {
      handleSelectTab('FORMATIONS');
    } else {
      if (window.location.hash && window.history.length > 1) {
        window.history.back();
      } else {
        handleSelectTab('HOME');
      }
    }
  };

  const handleOpenBookUnlock = (book) => {
    const target = book || BOOKS_DATA[0];
    setSelectedBookForAction(target);
    analyticsService.trackUnlockClick(target.id);

    if (storageService.isBookUnlocked(target.id)) {
      handleSelectTab('READER', target);
    } else {
      window.history.pushState({ modal: 'checkout', bookId: target.id }, '', window.location.hash || '#formations');
      setIsCheckoutOpen(true);
    }
  };

  const handleCloseCheckout = () => {
    setIsCheckoutOpen(false);
    if (window.history.state?.modal === 'checkout') {
      try {
        window.history.back();
      } catch {}
    }
  };

  const handleOpenAdmin = () => {
    window.history.pushState({ modal: 'admin' }, '', '#admin');
    setIsAdminOpen(true);
  };

  const handleCloseAdmin = () => {
    if (window.location.hash === '#admin' || window.history.state?.modal === 'admin') {
      window.history.back();
    } else {
      setIsAdminOpen(false);
    }
  };

  const handleOpenPromoter = () => {
    window.history.pushState({ modal: 'promoter' }, '', '#promoteur');
    setIsPromoterOpen(true);
  };

  const handleClosePromoter = () => {
    if ((window.location.hash || '').toLowerCase().startsWith('#promoteur') || window.history.state?.modal === 'promoter') {
      window.history.back();
    } else {
      setIsPromoterOpen(false);
    }
  };

  // Initialisation de l'historique au montage (préserve les paramètres ?promo= et évite de fermer le site sur retour mobile)
  React.useEffect(() => {
    const initialHash = window.location.hash;
    const basePath = window.location.pathname + (window.location.search || '');
    if (initialHash && initialHash !== '#' && initialHash !== '#accueil') {
      window.history.replaceState({ tab: 'HOME' }, '', basePath);
      window.history.pushState({ tab: initialNav.tab }, '', basePath + initialHash);
    } else {
      window.history.replaceState({ tab: initialNav.tab }, '', basePath);
    }
  }, []);

  // Synchronisation de sessionStorage
  React.useEffect(() => {
    try {
      sessionStorage.setItem('mrben_active_tab', activeTab);
      if (selectedBookForAction?.id) {
        sessionStorage.setItem('mrben_selected_book_id', selectedBookForAction.id);
      }
    } catch {}
  }, [activeTab, selectedBookForAction]);

  // Écouteur pour la navigation par bouton Retour système du téléphone (Android / iOS Swipe)
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsAdminOpen(prev => !prev);
      }
    };

    const handleHistoryPop = () => {
      // 1. Si une modale est ouverte, le bouton retour du téléphone la ferme sans quitter le site
      if (isCheckoutOpen) {
        setIsCheckoutOpen(false);
        return;
      }
      if (isUnlockOpen) {
        setIsUnlockOpen(false);
        return;
      }
      if (isBonusOpen) {
        setIsBonusOpen(false);
        return;
      }
      if (isPromoterOpen) {
        setIsPromoterOpen(false);
        return;
      }
      if (isAdminOpen) {
        setIsAdminOpen(false);
        return;
      }

      // 2. Gestion des ancres spécifiques
      if (window.location.hash === '#admin') {
        setIsAdminOpen(true);
        return;
      }
      if ((window.location.hash || '').toLowerCase().startsWith('#promoteur')) {
        setIsPromoterOpen(true);
        return;
      }

      // 3. Navigation d'onglet fluide
      const parsed = parseHash();
      if (parsed?.tab) {
        if (parsed.tab === 'READER') {
          let book = BOOKS_DATA[0];
          if (parsed.bookId) {
            const found = BOOKS_DATA.find(b => b.id === parsed.bookId);
            if (found) book = found;
          }
          if (!storageService.isBookUnlocked(book.id)) {
            setActiveTab('FORMATIONS');
            setSelectedBookForAction(book);
            return;
          }
        }
        setActiveTab(parsed.tab);
        if (parsed.bookId) {
          const found = BOOKS_DATA.find(b => b.id === parsed.bookId);
          if (found) setSelectedBookForAction(found);
        }
      } else {
        // Retour sur la page d'accueil sans fermer le site
        setActiveTab('HOME');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handleHistoryPop);
    window.addEventListener('hashchange', handleHistoryPop);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handleHistoryPop);
      window.removeEventListener('hashchange', handleHistoryPop);
    };
  }, [isCheckoutOpen, isUnlockOpen, isBonusOpen, isPromoterOpen, isAdminOpen]);

  if (isInAppActive) {
    return <InAppBrowserBanner onBypass={() => setIsInAppActive(false)} />;
  }

  return (
    <div className="home-screen-container">
      {/* 1. Header avec logo rond MR et navigation */}
      <Header 
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAbout={() => handleSelectTab('CONTACT')}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* 2. Photo d'accueil qui prend tout l'écran */}
      <div className="full-screen-image-wrapper">
        <img 
          src="/hero-book.jpg" 
          alt="Mr Ben Story Book" 
          className="full-screen-hero-photo"
        />
        <div className="vignette-overlay"></div>
      </div>

      {/* 3. VUE PRINCIPALE D'ACCUEIL */}
      {activeTab === 'HOME' && (
        <>
          {/* Message animé avec saisie manuscrite à la main ✍️ */}
          <TypewriterMessage />

          {/* Stickers de personnages animés (Garçon & Fille) */}
          <AnimatedStickers />

          {/* Bouton en bas : "Débloquer ma formation" (adapté si déjà débloqué ou avec code promo) */}
          <div className="bottom-cta-container">
            {(() => {
              const isBDUnlocked = storageService.isBookUnlocked('livre-bd-storytelling');
              const isVideoUnlocked = storageService.isBookUnlocked('livre-videos-ia');
              const isAllUnlocked = isBDUnlocked && isVideoUnlocked;
              const isOneUnlocked = (isBDUnlocked && !isVideoUnlocked) || (!isBDUnlocked && isVideoUnlocked);

              if (isAllUnlocked) {
                return (
                  <button 
                    className="btn-unlock-formation book-already-unlocked-cta"
                    onClick={() => handleSelectTab('FORMATIONS')}
                  >
                    <span className="shimmer-sweep-ray"></span>
                    <Sparkles size={14} className="cta-sparkle-icon" />
                    <span className="btn-text-content">Accéder à mes formations</span>
                    <ArrowRight size={14} className="cta-arrow-icon" />
                  </button>
                );
              }

              const buttonTitle = isOneUnlocked ? "Débloquer la 2ème formation" : "Débloquer ma formation";

              return (
                <button 
                  className={`btn-unlock-formation ${activePromoBanner ? 'has-promo' : ''}`}
                  onClick={() => {
                    analyticsService.trackButtonClick('btn_cta_home', 'all', '/');
                    handleSelectTab('FORMATIONS');
                  }}
                >
                  <span className="shimmer-sweep-ray"></span>
                  <Sparkles size={activePromoBanner ? 16 : 14} className="cta-sparkle-icon" />
                  {activePromoBanner ? (
                    <div className="btn-promo-content-group">
                      <div className="btn-promo-main-row">
                        <span className="btn-text-content">{buttonTitle}</span>
                        <span className="btn-promo-discount-badge">-{activePromoBanner.reductionPct}%</span>
                      </div>
                      <span className="btn-promo-callout">
                        Code <strong>{activePromoBanner.code}</strong> appliqué • Cliquez pour voir
                      </span>
                    </div>
                  ) : (
                    <span className="btn-text-content">{buttonTitle}</span>
                  )}
                  <ArrowRight size={activePromoBanner ? 16 : 14} className="cta-arrow-icon" />
                </button>
              );
            })()}
          </div>
        </>
      )}

      {/* 4. VUE FORMATIONS : LE GRAND LIVRE BLANC OUVERT PLEIN ÉCRAN AVEC RUBAN ROUGE */}
      {activeTab === 'FORMATIONS' && (
        <FormationsBookView 
          activePromo={activePromoBanner}
          onClose={handleCloseView}
          onUnlockBook={handleOpenBookUnlock}
          onOpenCheckout={handleOpenBookUnlock}
          onGoToServices={() => handleSelectTab('SERVICES')}
        />
      )}

      {/* 5. VUE SERVICES : GRANDE PAGE UNIQUE DU LIVRE D'ART PROPRE ET ÉLÉGANTE */}
      {activeTab === 'SERVICES' && (
        <ServicesBookView onClose={handleCloseView} />
      )}

      {/* 6. VUE CONTACT / À PROPOS : GRANDE PAGE DU LIVRE D'ART PROPRE ET ÉLÉGANTE */}
      {(activeTab === 'CONTACT' || activeTab === 'ABOUT') && (
        <ContactBookView onClose={handleCloseView} />
      )}

      {/* 7. VUE LECTEUR DE FORMATION DÉBLOQUÉE */}
      {activeTab === 'READER' && (
        <div className="reader-view-overlay">
          <BookReader 
            book={selectedBookForAction}
            isUnlocked={storageService.isBookUnlocked(selectedBookForAction?.id)}
            activeCode={storageService.getLoggedInGmail() || "Accès à vie"}
            onBack={handleCloseView}
            onClose={handleCloseView}
            onOpenCheckout={(targetBk) => handleOpenBookUnlock(targetBk)}
            onOpenUnlockModal={() => setIsUnlockOpen(true)}
            onSelectBook={(newBook) => {
              if (newBook) {
                setSelectedBookForAction(newBook);
              }
            }}
          />
        </div>
      )}

      {/* Modale de déverrouillage par code d'accès */}
      {isUnlockOpen && (
        <UnlockModal 
          onClose={() => setIsUnlockOpen(false)}
          onUnlocked={(order) => {
            setIsUnlockOpen(false);
            let targetBook = selectedBookForAction;
            if (order && order.itemId) {
              const matched = BOOKS_DATA.find(b => b.id === order.itemId);
              if (matched) {
                targetBook = matched;
                setSelectedBookForAction(matched);
              }
            }
            handleSelectTab('READER', targetBook);
          }}
        />
      )}

      {/* Modale d'activation avec Google & Livre 3D Débloqué */}
      {isCheckoutOpen && (
        <CheckoutModal 
          book={selectedBookForAction}
          item={selectedBookForAction}
          activePromo={activePromoBanner}
          onClose={handleCloseCheckout}
          onSuccess={() => {
            // Déjà synchronisé de manière séquentielle dans CheckoutModal (createOrderAsync -> initCloudSync)
            setAuthTick(t => t + 1);
          }}
          onOpenTraining={(book) => {
            if (book) setSelectedBookForAction(book);
            setIsCheckoutOpen(false);
            handleSelectTab('READER', book);
          }}
        />
      )}

      {/* Modale bonus */}
      {isBonusOpen && (
        <BonusModal 
          activeCode={storageService.getActiveCodeForBook(selectedBookForAction.id) || storageService.getLoggedInGmail()}
          onClose={() => setIsBonusOpen(false)} 
        />
      )}

      {/* Espace Administrateur Mr Ben (Dashboard & Générateur de Codes Sécurisés) */}
      {isAdminOpen && (
        <Suspense fallback={null}>
          <AdminDashboard onClose={handleCloseAdmin} />
        </Suspense>
      )}

      {/* Espace Partenaire Promoteur Mr Ben */}
      {isPromoterOpen && (
        <Suspense fallback={null}>
          <PromoterPortal onClose={handleClosePromoter} />
        </Suspense>
      )}
    </div>
  );
}

export default App;
