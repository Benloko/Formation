import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Loader2, 
  BookOpen,
  ShieldCheck,
  Trash2,
  Plus,
  AlertCircle,
  Key,
  Tag,
  Mail
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { storageService } from '../services/storageService';
import { analyticsService } from '../services/analyticsService';
import { currencyService } from '../services/currencyService';
import './CheckoutModal.css';

// Icône officielle Google G aux 4 couleurs
function GoogleGIcon() {
  return (
    <svg className="google-official-icon" viewBox="0 0 24 24" width="20" height="20">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
      <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
    </svg>
  );
}

export function CheckoutModal({ item, book, onClose, onSuccess, onOpenTraining, activePromo: propActivePromo }) {
  const activeBook = item || book || { id: 'livre-bd-storytelling', title: "L'Art du Storytelling & BD avec l'IA", price: 2500 };

  const isVideo = activeBook?.id === 'livre-videos-ia';
  const bookCover = isVideo ? '/books/book_video_cover.png?v=2' : '/books/book_bd_cover.png';

  // Préchargement immédiat de la couverture pour affichage instantané sans scintillement
  useEffect(() => {
    if (bookCover) {
      const img = new Image();
      img.src = bookCover;
    }
  }, [bookCover]);

  const [currentPrices, setCurrentPrices] = useState(() => storageService.getFormationPrices());
  const [currentOriginalPrices, setCurrentOriginalPrices] = useState(() => storageService.getFormationOriginalPrices());
  const [userCountry, setUserCountry] = useState(() => currencyService.getCurrentCountry());

  useEffect(() => {
    const handlePriceChange = (e) => {
      if (e.detail?.prices) setCurrentPrices(e.detail.prices);
      if (e.detail?.originalPrices) setCurrentOriginalPrices(e.detail.originalPrices);
    };
    const handleCurrencyChange = (e) => {
      setUserCountry(e.detail || currencyService.getCurrentCountry());
    };
    window.addEventListener('mrben_price_changed', handlePriceChange);
    window.addEventListener('mrben_currency_changed', handleCurrencyChange);
    return () => {
      window.removeEventListener('mrben_price_changed', handlePriceChange);
      window.removeEventListener('mrben_currency_changed', handleCurrencyChange);
    };
  }, []);

  const bookPrice = (currentPrices && currentPrices[activeBook?.id]) || storageService.getFormationPrice(activeBook?.id) || activeBook?.price || (isVideo ? 3100 : 2500);
  const bookOriginalPrice = (currentOriginalPrices && currentOriginalPrices[activeBook?.id]) || storageService.getFormationOriginalPrice(activeBook?.id) || activeBook?.originalPrice || (isVideo ? 6000 : 5000);

  // Liste des comptes vérifiés sur cet appareil
  const [accounts, setAccounts] = useState(() => storageService.getGoogleAccounts());

  // États du flux : 'select_account' | 'add_account' | 'payment' | 'verifying' | 'unlocked_showcase'
  const [step, setStep] = useState(() => {
    if (storageService.isBookUnlocked(activeBook.id)) {
      return 'unlocked_showcase';
    }
    const saved = storageService.getLoggedInGmail();
    if (saved) {
      const check = storageService.checkGmailAccess(saved, activeBook.id);
      if (check.hasAccess) return 'unlocked_showcase';
    }
    const initialAccounts = storageService.getGoogleAccounts();
    return initialAccounts.length > 0 ? 'select_account' : 'add_account';
  });

  const [selectedGmail, setSelectedGmail] = useState(() => storageService.getLoggedInGmail() || '');
  const [isCheckingAccess, setIsCheckingAccess] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verificationProgress, setVerificationProgress] = useState(0);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);
  const [justUnlockedNow, setJustUnlockedNow] = useState(false);

  // Saisie manuelle d'un code d'accès VIP accordé par Mr Ben
  const [isEnteringCode, setIsEnteringCode] = useState(false);
  const [inputAccessCode, setInputAccessCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [isVerifyingCodeInput, setIsVerifyingCodeInput] = useState(false);

  // Code Promo Réduction Partenaire
  const [promoInput, setPromoInput] = useState(() => (propActivePromo?.code || storageService.getPendingPromoCode() || ''));
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState(() => {
    try {
      const codeToTry = propActivePromo?.code || storageService.getPendingPromoCode() || storageService.detectAndSavePromoFromUrl();
      if (codeToTry) {
        const res = storageService.validatePromoCode(codeToTry, activeBook.id);
        if (res.valid) return res;
      }
    } catch {}
    return null;
  });

  useEffect(() => {
    let cancelled = false;
    const syncPromo = async () => {
      try {
        const codeToTry = propActivePromo?.code || storageService.getPendingPromoCode() || storageService.detectAndSavePromoFromUrl();
        if (codeToTry && !appliedPromo) {
          const res = await storageService.validatePromoCodeAsync(codeToTry, activeBook.id);
          if (!cancelled && res.valid) {
            setAppliedPromo(res);
            setPromoInput(codeToTry.toUpperCase());
          }
        }
      } catch {}
    };
    syncPromo();
    return () => { cancelled = true; };
  }, [activeBook?.id, propActivePromo]);

  const handleApplyPromo = async (e) => {
    if (e) e.preventDefault();
    setPromoError('');
    if (!promoInput.trim()) {
      setPromoError("Veuillez saisir un code promo.");
      return;
    }
    const clean = promoInput.trim().toUpperCase();
    setIsApplyingPromo(true);
    const res = await storageService.validatePromoCodeAsync(clean, activeBook.id);
    setIsApplyingPromo(false);

    if (res.valid) {
      setAppliedPromo(res);
      setPromoError('');
      storageService.setPendingPromoCode(clean);
    } else {
      setPromoError(res.message || "Code promo invalide.");
      setAppliedPromo(null);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
    storageService.clearPendingPromoCode();
  };

  // Recalcul dynamique temps réel du montant avec le tarif actif (même si les prix se synchronisent en direct)
  const activeReductionPct = appliedPromo ? Math.max(0, Math.min(90, Number(appliedPromo.reductionPct) || 0)) : 0;
  const activeDiscountAmount = appliedPromo ? Math.round((bookPrice * activeReductionPct) / 100) : 0;
  const payablePrice = appliedPromo ? Math.max(0, bookPrice - activeDiscountAmount) : bookPrice;

  const pricePair = currencyService.formatPricePair(bookPrice, bookOriginalPrice);
  const payablePair = currencyService.formatPricePair(payablePrice, bookOriginalPrice);
  const promoOriginalFormatted = currencyService.formatPrice(bookPrice);
  const promoDiscountFormatted = currencyService.formatPrice(activeDiscountAmount);

  // Paiement FedaPay
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isFedaPayActive, setIsFedaPayActive] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const handleForceCloseFedaPay = () => {
    const fedapayElements = document.querySelectorAll(
      '#fedapay-checkout-container, .fedapay-dialog, iframe[src*="fedapay"], div[id*="fedapay"], .modal__overlay, .modal.micromodal-slide'
    );
    fedapayElements.forEach(el => {
      try { el.remove(); } catch {}
    });

    try {
      document.body.style.overflow = '';
      document.body.style.height = '';
    } catch {}

    setIsFedaPayActive(false);
    setIsProcessingPayment(false);
  };

  // Écouteur Échap pour fermer le guichet FedaPay proprement
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if (e.key === 'Escape') {
        const fedapayElements = document.querySelectorAll(
          '#fedapay-checkout-container, .fedapay-dialog, iframe[src*="fedapay"], div[id*="fedapay"], .modal__overlay, .modal.micromodal-slide'
        );
        if (fedapayElements.length > 0) {
          handleForceCloseFedaPay();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Détecteur temps réel de fermeture de la modale FedaPay
  useEffect(() => {
    if (!isFedaPayActive) return;

    const interval = setInterval(() => {
      const activeModal = document.querySelector('div[id^="fedapay_modal_"].is-open, .modal__overlay, iframe[src*="fedapay"]');
      if (!activeModal) {
        setIsFedaPayActive(false);
        setIsProcessingPayment(false);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [isFedaPayActive]);

  // Authentification validée (avec synchronisation cloud pour reconnaître les anciens acheteurs sur tout appareil)
  const handleAccountAuthenticated = async (email, name) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return;

    setAuthError('');
    setIsCheckingAccess(true);
    setSelectedGmail(cleanEmail);
    storageService.addGoogleAccount(cleanEmail, name || cleanEmail.split('@')[0]);
    setAccounts(storageService.getGoogleAccounts());

    try {
      const check = await storageService.checkGmailAccessAsync(cleanEmail, activeBook.id);
      if (check.hasAccess) {
        try {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        } catch {}
        setCompletedOrder(check.order);
        setStep('unlocked_showcase');
      } else {
        setStep('payment');
      }
    } finally {
      setIsCheckingAccess(false);
    }
  };

  // Réception du callback popup OAuth fallback (/oauth-callback.html)
  const handleAccountAuthRef = useRef(handleAccountAuthenticated);
  handleAccountAuthRef.current = handleAccountAuthenticated;

  useEffect(() => {
    const handleOAuthMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS' && event.data?.email) {
        handleAccountAuthRef.current(event.data.email, event.data.name);
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, []);

  // Connexion officielle Google OAuth 2.0
  const handleGoogleSignInOfficial = () => {
    setAuthError('');
    const googleClientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID;

    if (!googleClientId) {
      setAuthError("Configuration Google OAuth manquante. Veuillez contacter Mr Ben.");
      return;
    }

    if (window.google?.accounts?.oauth2) {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse && tokenResponse.access_token) {
              try {
                const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
                });
                const userData = await res.json();
                if (userData.email) {
                  const name = userData.name || userData.email.split('@')[0];
                  handleAccountAuthenticated(userData.email, name);
                }
              } catch {
                setAuthError("Impossible de récupérer votre profil Google. Veuillez réessayer.");
              }
            }
          }
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
      } catch {
        setAuthError("Erreur lors de l'ouverture de Google. Veuillez réessayer.");
      }
    } else {
      const redirectUri = `${window.location.origin}/oauth-callback.html`;
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(googleClientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=email%20profile&prompt=select_account`;
      window.open(authUrl, 'GoogleSignIn', 'width=500,height=600');
    }
  };

  // Sélection directe d'un compte déjà vérifié sur l'appareil (avec vérification cloud instantanée)
  const handleSelectVerifiedAccount = async (email) => {
    if (isCheckingAccess) return;
    const cleanEmail = String(email || '').trim().toLowerCase();
    setAuthError('');
    setIsCheckingAccess(true);
    setSelectedGmail(cleanEmail);

    try {
      const check = await storageService.checkGmailAccessAsync(cleanEmail, activeBook.id);
      if (check.hasAccess) {
        setCompletedOrder(check.order);
        try {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        } catch {}
        setStep('unlocked_showcase');
      } else {
        setStep('payment');
      }
    } finally {
      setIsCheckingAccess(false);
    }
  };

  const handleRemoveAccount = (emailToDelete, e) => {
    e.stopPropagation();
    const updated = storageService.removeGoogleAccount(emailToDelete);
    setAccounts(updated);
    if (updated.length === 0) {
      setStep('add_account');
    }
  };

  const handleResetAll = () => {
    storageService.resetAllAccounts();
    setAccounts([]);
    setSelectedGmail('');
    setCompletedOrder(null);
    setAuthError('');
    setStep('add_account');
  };

  // Lancement du paiement RÉEL FedaPay (Mobile Money MTN, Moov, Wave, Cartes bancaires)
  const handleConfirmPayment = async () => {
    if (isProcessingPayment) return;
    setPaymentError('');
    setIsProcessingPayment(true);
    analyticsService.trackButtonClick('btn_pay_fedapay', activeBook?.id || '', '#checkout');

    const fedapayKey = import.meta.env?.VITE_FEDAPAY_PUBLIC_KEY || 'pk_live_2qqHt1RLs2WwN4Wf9sXvwU6u';

    try {
      let fedapay = window.FedaPay;
      if (!fedapay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdn.fedapay.com/checkout.js?v=1.1.7';
          script.onload = () => resolve(window.FedaPay);
          script.onerror = reject;
          document.head.appendChild(script);
        });
        fedapay = window.FedaPay;
      }

      if (!fedapay) {
        setIsProcessingPayment(false);
        setPaymentError("Impossible de charger le guichet de paiement. Vérifiez votre connexion internet.");
        return;
      }

      const isLiveKey = fedapayKey.startsWith('pk_live');
      const chargedAmount = Math.max(100, Math.round(Number(payablePrice) || 2500));

      const customerPayload = {
        email: selectedGmail,
        lastname: selectedGmail.split('@')[0],
        firstname: 'Client'
      };

      const widget = fedapay.init({
        public_key: fedapayKey,
        environment: isLiveKey ? 'live' : 'sandbox',
        transaction: {
          amount: chargedAmount,
          description: `Formation Mr Ben : ${activeBook.title}`,
          custom_metadata: {
            bookId: activeBook.id,
            buyerEmail: selectedGmail,
            promoCode: appliedPromo?.promoter?.codePromo || ''
          }
        },
        currency: {
          iso: 'XOF'
        },
        customer: customerPayload,
        onComplete: async (resp) => {
          setIsProcessingPayment(false);
          setIsFedaPayActive(false);
          const FP = window.FedaPay || fedapay;
          const isSuccess = resp && (
            resp.reason === 'CHECKOUT_COMPLETED' ||
            resp.reason === FP?.CHECKOUT_COMPLETED ||
            resp.status === 'approved' ||
            resp.reason === 'approved' ||
            resp.transaction?.status === 'approved'
          );

          if (isSuccess) {
            const txId = resp.transaction?.id ? String(resp.transaction.id) : '';

            // Passer immédiatement à l'écran de validation pendant la confirmation serveur + envoi Gmail
            setStep('verifying');
            setVerificationProgress(25);

            const orderRes = await storageService.createOrderAsync({
              clientName: selectedGmail.split('@')[0],
              clientEmail: selectedGmail,
              clientPhone: resp.transaction?.customer?.phone_number?.number || resp.transaction?.customer?.phone_number || '',
              itemId: activeBook.id,
              itemTitle: activeBook.title,
              amount: chargedAmount,
              paymentMethod: 'FedaPay Live',
              transactionId: txId,
              promoCode: appliedPromo ? appliedPromo.promoter.codePromo : null,
              discountAmount: activeDiscountAmount
            });

            const order = orderRes.order;
            setVerificationProgress(72);

            if (appliedPromo?.promoter?.codePromo) {
              storageService.recordPromoSale(appliedPromo.promoter.codePromo, {
                bookId: activeBook.id,
                bookTitle: activeBook.title,
                buyerName: selectedGmail.split('@')[0],
                buyerEmail: selectedGmail,
                orderId: order?.id || '',
                paidAmount: chargedAmount
              });
            }

            storageService.clearPendingPaymentIntent();
            setCompletedOrder(order);
            setEmailConfirmationSent(Boolean(orderRes.emailSent));
            setJustUnlockedNow(true);

            // Synchroniser le cloud APRÈS que la commande est enregistrée côté serveur (zéro race condition)
            await storageService.initCloudSync(selectedGmail);
            setVerificationProgress(100);

            try {
              confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
            } catch {}

            setTimeout(() => {
              setStep('unlocked_showcase');
              if (onSuccess) onSuccess(order);
            }, 300);
          } else {
            handleForceCloseFedaPay();
          }
        }
      });

      storageService.setPendingPaymentIntent({
        bookId: activeBook.id,
        bookTitle: activeBook.title,
        payablePrice: chargedAmount,
        selectedGmail: selectedGmail,
        promoCode: appliedPromo?.promoter?.codePromo || null,
        discountAmount: activeDiscountAmount,
        timestamp: Date.now()
      });

      setIsFedaPayActive(true);
      widget.open();
    } catch {
      handleForceCloseFedaPay();
      setPaymentError("Erreur d'initialisation du paiement FedaPay. Veuillez réessayer.");
    }
  };

  // Validation sécurisée d'un code d'accès VIP accordé par Mr Ben
  const handleRedeemAccessCode = async (e) => {
    if (e) e.preventDefault();
    setCodeError('');
    if (!inputAccessCode.trim()) {
      setCodeError("Veuillez saisir votre code d'accès.");
      return;
    }

    setIsVerifyingCodeInput(true);
    try {
      const res = await storageService.unlockWithCodeAsync(inputAccessCode, activeBook.id, selectedGmail);
      setIsVerifyingCodeInput(false);

      if (res.success) {
        setCompletedOrder(res.order);
        setEmailConfirmationSent(Boolean(res.emailSent));
        setJustUnlockedNow(true);
        try {
          confetti({ particleCount: 120, spread: 75, origin: { y: 0.6 } });
        } catch {}
        setIsEnteringCode(false);
        setStep('unlocked_showcase');
        if (onSuccess) onSuccess(res.order);
      } else {
        setCodeError(res.message);
      }
    } catch {
      setIsVerifyingCodeInput(false);
      setCodeError("Erreur technique lors de la vérification. Veuillez réessayer.");
    }
  };

  const hasAutoOpenedRef = useRef(false);
  const onOpenTrainingRef = useRef(onOpenTraining);
  onOpenTrainingRef.current = onOpenTraining;

  const handleStartTraining = () => {
    if (hasAutoOpenedRef.current) return;
    hasAutoOpenedRef.current = true;
    if (onOpenTrainingRef.current) {
      onOpenTrainingRef.current(activeBook, completedOrder);
    }
  };

  // Transition automatique fluide vers la formation (délai confortable après achat pour lire la confirmation Gmail)
  useEffect(() => {
    if (step === 'unlocked_showcase' && !hasAutoOpenedRef.current) {
      const delayMs = justUnlockedNow ? 3400 : 1400;
      const timer = setTimeout(() => {
        handleStartTraining();
      }, delayMs);
      return () => clearTimeout(timer);
    }
  }, [step, justUnlockedNow]);

  return (
    <>
      {/* Bouton d'annulation d'urgence FedaPay visible en haut dès que FedaPay est ouvert */}
      {isFedaPayActive && (
        <div className="fedapay-cancel-floating-banner">
          <button 
            type="button" 
            className="btn-fedapay-cancel-pill"
            onClick={handleForceCloseFedaPay}
            title="Quitter le paiement et revenir"
          >
            <X size={15} strokeWidth={2.6} />
            <span>Annuler et fermer</span>
          </button>
        </div>
      )}

      <div className="flow-modal-overlay" onClick={() => {
        handleForceCloseFedaPay();
        onClose();
      }}>
        <div 
          className={`flow-modal-wrapper ${step === 'unlocked_showcase' ? 'showcase-mode' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Bouton croix épurée pure AU-DESSUS de la carte */}
          <div className="flow-modal-top-bar">
            <button 
              type="button"
              className="flow-modal-pure-close" 
              onClick={(e) => {
                e.stopPropagation();
                handleForceCloseFedaPay();
                onClose();
              }} 
              aria-label="Fermer" 
              title="Fermer"
            >
              <X size={21} strokeWidth={2.2} />
            </button>
          </div>

          <div className={`flow-modal-container ${step === 'unlocked_showcase' ? 'showcase-mode' : ''}`}>

            {/* ================================================================
                ÉTAPE 1 : CHOISIR UN COMPTE GMAIL DÉJÀ VÉRIFIÉ
                ================================================================ */}
            {step === 'select_account' && (
              <div className="flow-card-content flow-fade-in">
                <div className="clean-top-meta">
                  <h2 className="clean-modal-title">{activeBook.title}</h2>
                  <div className="clean-price-pill">
                    <span className="clean-price-struck">{pricePair.originalFormatted}</span>
                    <strong>{pricePair.currentFormatted}</strong>
                    <span>• Accès à Vie</span>
                    {pricePair.equivalentNote && (
                      <span className="clean-price-equiv">{pricePair.equivalentNote}</span>
                    )}
                  </div>
                </div>

                <div className="account-chooser-header">
                  <GoogleGIcon />
                  <h3 className="chooser-title">Vos comptes Gmail</h3>
                  <p className="chooser-subtitle">
                    {isCheckingAccess
                      ? "Vérification de vos accès sur le serveur..."
                      : "Sélectionnez votre compte vérifié pour continuer :"}
                  </p>
                </div>

                {authError && (
                  <div className="otp-error-banner" style={{ margin: '0 0 12px 0', padding: '10px 14px' }}>
                    <AlertCircle size={15} />
                    <span>{authError}</span>
                  </div>
                )}

                <div className="verified-accounts-list">
                  {accounts.map((acc, idx) => (
                    <div 
                      key={acc.email}
                      className="verified-account-row"
                      onClick={() => handleSelectVerifiedAccount(acc.email)}
                      style={{ opacity: isCheckingAccess ? 0.65 : 1, pointerEvents: isCheckingAccess ? 'none' : 'auto' }}
                      title={`Continuer avec ${acc.email} (déjà vérifié)`}
                    >
                      <div className={`verified-avatar-circle avatar-color-${idx % 4}`}>
                        {acc.avatar || acc.email[0].toUpperCase()}
                      </div>
                      <div className="verified-account-details">
                        <span className="verified-account-email">{acc.email}</span>
                        <span className="verified-badge-tag">
                          <ShieldCheck size={12} />
                          <span>Compte vérifié</span>
                        </span>
                      </div>
                      <button 
                        type="button"
                        className="btn-delete-account-row"
                        onClick={(e) => handleRemoveAccount(acc.email, e)}
                        title="Supprimer ce compte de cet appareil"
                      >
                        <Trash2 size={14} />
                      </button>
                      {isCheckingAccess && selectedGmail === acc.email?.toLowerCase() ? (
                        <Loader2 size={15} className="btn-spinner" />
                      ) : (
                        <ArrowRight size={15} className="account-row-arrow" />
                      )}
                    </div>
                  ))}
                </div>

                <div className="account-chooser-actions">
                  <button 
                    type="button"
                    className="btn-add-another-account"
                    onClick={handleGoogleSignInOfficial}
                    disabled={isCheckingAccess}
                  >
                    <Plus size={15} />
                    <span>Ajouter un autre compte Google</span>
                  </button>

                  <button 
                    type="button"
                    className="btn-reset-everything-link"
                    onClick={handleResetAll}
                    disabled={isCheckingAccess}
                    title="Effacer tous les comptes enregistrés et recommencer à zéro"
                  >
                    Effacer tous les comptes & recommencer à zéro
                  </button>
                </div>
              </div>
            )}

            {/* ================================================================
                ÉTAPE 2 : AUTHENTIFICATION GOOGLE OAUTH 2.0
                ================================================================ */}
            {step === 'add_account' && (
              <div className="flow-card-content flow-fade-in">
                <div className="clean-top-meta">
                  <h2 className="clean-modal-title">{activeBook.title}</h2>
                  <div className="clean-price-pill">
                    <span className="clean-price-struck">{pricePair.originalFormatted}</span>
                    <strong>{pricePair.currentFormatted}</strong>
                    <span>• Accès à Vie</span>
                    {pricePair.equivalentNote && (
                      <span className="clean-price-equiv">{pricePair.equivalentNote}</span>
                    )}
                  </div>
                </div>

                <div className="account-chooser-header">
                  <h3 className="chooser-title">Authentification Google</h3>
                  <p className="chooser-subtitle">
                    Connectez-vous en un clic avec votre compte Google pour associer et sécuriser votre formation à vie.
                  </p>
                </div>

                {authError && (
                  <div className="otp-error-banner" style={{ margin: '0 0 12px 0', padding: '10px 14px' }}>
                    <AlertCircle size={15} />
                    <span>{authError}</span>
                  </div>
                )}

                <div className="google-official-btn-wrapper">
                  <button 
                    type="button" 
                    className="btn-google-sign-in"
                    onClick={handleGoogleSignInOfficial}
                    disabled={isCheckingAccess}
                    title="Se connecter directement avec votre compte Google"
                  >
                    {isCheckingAccess ? <Loader2 size={18} className="btn-spinner" /> : <GoogleGIcon />}
                    <div className="google-btn-text-col">
                      <span className="google-btn-main">
                        {isCheckingAccess ? "Vérification de vos accès..." : "Continuer avec Google"}
                      </span>
                      <span className="google-btn-sub">Sélectionnez votre compte Google en 1 clic</span>
                    </div>
                    <ArrowRight size={16} className="google-btn-chevron" />
                  </button>
                </div>

                {accounts.length > 0 && (
                  <button 
                    type="button" 
                    className="btn-back-to-accounts"
                    onClick={() => setStep('select_account')}
                  >
                    ← Voir mes comptes enregistrés ({accounts.length})
                  </button>
                )}

                <div className="already-paid-notice">
                  <span>Votre formation sera immédiatement rattachée à votre compte Google en toute sécurité.</span>
                </div>
              </div>
            )}

            {/* ================================================================
                ÉTAPE 3 : PAIEMENT ÉPURÉ (LIÉ AU GMAIL VÉRIFIÉ) OU CODE VIP
                ================================================================ */}
            {step === 'payment' && (
              <div className="flow-card-content flow-fade-in">
                <div className="clean-top-meta">
                  <div className="connected-google-pill">
                    <GoogleGIcon />
                    <span className="user-email-text">{selectedGmail}</span>
                    <span className="pill-verified-tag">✓ Vérifié</span>
                    <button 
                      type="button" 
                      className="btn-switch-account"
                      onClick={() => setStep(accounts.length > 0 ? 'select_account' : 'add_account')}
                    >
                      Changer
                    </button>
                  </div>

                  <h2 className="clean-modal-title">{activeBook.title}</h2>
                  {!isEnteringCode ? (
                    <>
                      {appliedPromo ? (
                        <div className="clean-price-pill with-discount">
                          <div className="discount-prices-flex">
                            <span className="price-struck">{promoOriginalFormatted}</span>
                            <strong className="discounted-price">{payablePair.currentFormatted}</strong>
                          </div>
                          <span className="savings-tag">
                            Économie : -{promoDiscountFormatted} (-{activeReductionPct}%)
                          </span>
                        </div>
                      ) : (
                        <div className="clean-price-pill">
                          <span className="clean-price-struck">{pricePair.originalFormatted}</span>
                          <strong>{pricePair.currentFormatted}</strong>
                          <span>• Accès à Vie</span>
                          {pricePair.equivalentNote && (
                            <span className="clean-price-equiv">{pricePair.equivalentNote}</span>
                          )}
                        </div>
                      )}

                      {/* Saisie ou badge de Code Promo */}
                      <div className="checkout-promo-box">
                        {!appliedPromo ? (
                          <form onSubmit={handleApplyPromo} className="checkout-promo-input-row">
                            <Tag size={13} className="promo-input-glyph" />
                            <input 
                              type="text" 
                              placeholder="Code promo (ex: BEN200)"
                              value={promoInput}
                              onChange={(e) => {
                                setPromoInput(e.target.value.toUpperCase());
                                setPromoError('');
                              }}
                              className="checkout-promo-input"
                            />
                            <button type="submit" className="btn-checkout-apply-promo" disabled={isApplyingPromo}>
                              {isApplyingPromo ? '...' : 'Appliquer'}
                            </button>
                          </form>
                        ) : (
                          <div className="checkout-promo-applied-badge">
                            <div className="promo-applied-text">
                              <CheckCircle2 size={13} className="text-green" />
                              <span>Code <strong>{appliedPromo.promoter.codePromo}</strong> appliqué (-{activeReductionPct}%)</span>
                            </div>
                            <button 
                              type="button" 
                              className="btn-checkout-remove-promo"
                              onClick={handleRemovePromo}
                              title="Retirer ce code"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                        {promoError && <div className="checkout-promo-error">{promoError}</div>}
                      </div>
                    </>
                  ) : (
                    <div className="clean-vip-mode-pill">
                      <Key size={14} className="text-amber" />
                      <span>Activation VIP • Code d'accès unique direct</span>
                    </div>
                  )}
                </div>

                {paymentError && (
                  <div className="otp-error-banner" style={{ margin: '14px 0 6px 0', padding: '10px 14px' }}>
                    <AlertCircle size={15} />
                    <span>{paymentError}</span>
                  </div>
                )}

                {!isEnteringCode ? (
                  <>
                    <button 
                      type="button" 
                      className="btn-confirm-payment-clean"
                      onClick={handleConfirmPayment}
                      disabled={isProcessingPayment}
                    >
                      {isProcessingPayment ? (
                        <>
                          <Loader2 size={16} className="btn-spinner-icon" />
                          <span>Ouverture du guichet sécurisé...</span>
                        </>
                      ) : (
                        <>
                          <span>Payer {payablePair.currentFormatted}</span>
                          <ArrowRight size={15} />
                        </>
                      )}
                    </button>

                    <div className="fedapay-security-pill">
                      <ShieldCheck size={14} />
                      <span>Paiement 100% sécurisé FedaPay • MTN, Moov, Wave, Carte • Accès immédiat</span>
                    </div>

                    {userCountry.type !== 'cfa' && (
                      <p className="currency-payment-notice">
                        Montant débité : {payablePrice.toLocaleString()} FCFA (conversion bancaire automatique en {userCountry.currency}).
                      </p>
                    )}

                    <div className="checkout-aux-actions">
                      <button
                        type="button"
                        className="btn-has-code-link"
                        onClick={() => {
                          setIsEnteringCode(true);
                          setCodeError('');
                          setInputAccessCode('');
                        }}
                      >
                        <Key size={13} />
                        <span>J'ai déjà un code d'accès</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="redeem-code-card flow-fade-in">
                    <div className="redeem-code-header">
                      <div className="redeem-key-icon">
                        <Key size={16} />
                      </div>
                      <div className="redeem-text-col">
                        <h4 className="redeem-title">Débloquer avec un code VIP offert</h4>
                        <p className="redeem-desc">
                          Entrez votre code d'accès offert par Mr Ben pour débloquer immédiatement sans paiement
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleRedeemAccessCode} className="redeem-form">
                      <input 
                        type="text"
                        placeholder={activeBook.id === 'livre-bd-storytelling' ? "Ex: BD-XXXX-XXXX" : "Ex: VID-XXXX-XXXX"}
                        value={inputAccessCode}
                        onChange={(e) => {
                          setInputAccessCode(e.target.value.toUpperCase());
                          setCodeError('');
                        }}
                        className="redeem-input"
                        autoFocus
                        required
                      />

                      {codeError && (
                        <div className="otp-error-banner" style={{ margin: '8px 0', padding: '8px 12px' }}>
                          <AlertCircle size={14} />
                          <span>{codeError}</span>
                        </div>
                      )}

                      <div className="redeem-actions-row">
                        <button 
                          type="button" 
                          className="btn-redeem-back"
                          onClick={() => setIsEnteringCode(false)}
                        >
                          Retour
                        </button>
                        <button 
                          type="submit" 
                          className="btn-redeem-validate"
                          disabled={isVerifyingCodeInput || !inputAccessCode.trim()}
                        >
                          {isVerifyingCodeInput ? (
                            <>
                              <Loader2 size={14} className="btn-spinner" />
                              <span>Vérification...</span>
                            </>
                          ) : (
                            <>
                              <span>Débloquer le livre</span>
                              <ArrowRight size={14} />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* ================================================================
                ÉTAPE 4 : ANIMATION DE VÉRIFICATION EN COURS
                ================================================================ */}
            {step === 'verifying' && (
              <div className="flow-card-content verifying-box flow-fade-in">
                <div className="verifying-spinner-wrap">
                  <Loader2 size={40} className="verifying-spinner" />
                </div>
                <h3 className="verifying-title">Validation du paiement...</h3>
                <p className="verifying-desc">
                  Attribution de la formation sur votre compte certifié <strong>{selectedGmail}</strong>.
                </p>

                <div className="verifying-progress-bar">
                  <div 
                    className="verifying-progress-fill"
                    style={{ width: `${verificationProgress}%` }}
                  ></div>
                </div>

                <div className="verifying-status-text">
                  {verificationProgress < 50 && "Confirmation sécurisée de la transaction..."}
                  {verificationProgress >= 50 && verificationProgress < 95 && "Activation de votre accès à vie & envoi du lien sur votre Gmail..."}
                  {verificationProgress >= 95 && "Formation débloquée avec succès !"}
                </div>
              </div>
            )}

            {/* ================================================================
                ÉTAPE 5 : LE GRAND LIVRE DÉBLOQUÉ EN MAJESTÉ
                ================================================================ */}
            {step === 'unlocked_showcase' && (
              <div className="flow-showcase-content flow-fade-in">
                <div className="unlocked-golden-badge">
                  <Sparkles size={14} className="badge-sparkle" />
                  <span>DÉBLOQUÉ • ACCÈS COMPLET</span>
                </div>

                <h3 className="showcase-trust-title">Merci de nous avoir fait confiance</h3>
                <h2 className="showcase-title">{activeBook.title}</h2>

                <div 
                  className="showcase-book-3d-wrapper"
                  onClick={handleStartTraining}
                  title="Cliquer pour commencer la formation"
                >
                  <div className="book-3d-glow"></div>
                  <img 
                    src={bookCover} 
                    alt={activeBook.title} 
                    className="showcase-book-3d-img"
                    loading="eager"
                    decoding="async"
                  />
                </div>

                {(selectedGmail || completedOrder?.code) && (
                  <div className="showcase-gmail-notice">
                    <Mail size={14} className="showcase-mail-icon" />
                    <div className="showcase-gmail-text">
                      {emailConfirmationSent && selectedGmail ? (
                        <span>
                          Lien d&apos;accès envoyé sur <strong>{selectedGmail}</strong>
                        </span>
                      ) : selectedGmail ? (
                        <span>
                          Accès lié à vie à <strong>{selectedGmail}</strong>
                        </span>
                      ) : null}
                      {completedOrder?.code && completedOrder.code !== 'CLOUD_UNLOCKED' && (
                        <span className="showcase-backup-code">
                          Code personnel : <strong>{completedOrder.code}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="showcase-actions-group">
                  <button 
                    type="button" 
                    className="btn-start-training-clean"
                    onClick={handleStartTraining}
                  >
                    <BookOpen size={15} />
                    <span>Ouvrir la formation</span>
                    <ArrowRight size={14} />
                  </button>
                  <span className="showcase-auto-opening-hint">
                    Ouverture automatique en cours...
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default CheckoutModal;
