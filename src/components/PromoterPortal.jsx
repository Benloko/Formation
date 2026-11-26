import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  DollarSign, 
  Tag, 
  Copy, 
  Check, 
  Share2, 
  LogOut, 
  ShieldCheck, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Globe,
  Sparkles,
  Phone,
  Mail,
  KeyRound,
  X,
  RotateCcw,
  MessageCircle,
  Loader2,
  Ban
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { copyToClipboard } from '../utils/clipboard';
import './PromoterPortal.css';

export function PromoterPortal({ onClose, promoterIdParam }) {
  const extractUrlParams = () => {
    try {
      let id = promoterIdParam || '';
      let code = '';

      if (typeof window !== 'undefined' && window.location.search) {
        const searchParams = new URLSearchParams(window.location.search);
        id = searchParams.get('id') || id;
        code = searchParams.get('code') || searchParams.get('promo') || code;
      }

      const hash = typeof window !== 'undefined' ? (window.location.hash || '') : '';
      if (hash.includes('?')) {
        const queryStr = hash.split('?')[1];
        const params = new URLSearchParams(queryStr);
        id = params.get('id') || id;
        code = params.get('code') || params.get('promo') || code;
      }

      return { id: String(id || '').trim(), code: String(code || '').trim().toUpperCase() };
    } catch {
      return { id: '', code: '' };
    }
  };

  const [lookupCodeInput, setLookupCodeInput] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [needsCodeEntry, setNeedsCodeEntry] = useState(false);

  const [promoter, setPromoter] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);

  // États pour la création initiale : Étape 1 (Mot de passe) / Étape 2 (Gmail & Retrait)
  const [setupStep, setSetupStep] = useState(1);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [setupError, setSetupError] = useState('');

  // Profil de retrait & récupération
  const [selectedGmail, setSelectedGmail] = useState(() => storageService.getLoggedInGmail() || '');
  const [payoutPhone, setPayoutPhone] = useState('');
  const [isSubmittingSetup, setIsSubmittingSetup] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState(() => storageService.getGoogleAccounts() || []);

  // États pour la connexion ultérieure
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Mot de passe oublié (Google 1-clic ou code Gmail à 6 chiffres)
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState('google'); // 'google' | 'email_code'
  const [recoveryStep, setRecoveryStep] = useState('request'); // 'request' | 'verify'
  const [recoveryCode, setRecoveryCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [maskedGmail, setMaskedGmail] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');
  const [recoveredGmail, setRecoveredGmail] = useState('');

  // États d'action & partage
  const [copiedItem, setCopiedItem] = useState(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('storytelling');
  const [customShareMessage, setCustomShareMessage] = useState('');

  // Charger le promoteur depuis l'API (public d'abord, puis session privée si token valide)
  const loadPromoterByIdentifier = async ({ id = '', code = '' }) => {
    setIsSyncing(true);
    setLookupError('');

    try {
      const pubRes = await storageService.getPromoterPublic({ id, code });
      if (!pubRes.success || !pubRes.promoter) {
        setPromoter(null);
        setIsAuthenticated(false);
        return false;
      }

      const pubPromoter = pubRes.promoter;
      setPromoter(pubPromoter);
      setNeedsCodeEntry(false);

      if (pubPromoter.status === 'BLOQUÉ') {
        storageService.clearPromoterToken(pubPromoter.id, pubPromoter.codePromo);
        setIsAuthenticated(false);
        return true;
      }

      // Vérifier si un token promoteur signé est déjà présent sur cet appareil
      const token = storageService.getPromoterToken(pubPromoter.id, pubPromoter.codePromo);
      if (token) {
        const meRes = await storageService.fetchPromoterMeAsync(pubPromoter.id, pubPromoter.codePromo);
        if (meRes.success && meRes.promoter) {
          setPromoter(meRes.promoter);
          if (meRes.promoter.email) setSelectedGmail(meRes.promoter.email);
          if (meRes.promoter.payoutPhone || meRes.promoter.whatsapp) {
            setPayoutPhone(meRes.promoter.payoutPhone || meRes.promoter.whatsapp);
          }
          setIsAuthenticated(true);
          return true;
        }
        setIsAuthenticated(false);
      } else {
        setIsAuthenticated(false);
      }
      return true;
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const params = extractUrlParams();

    const init = async () => {
      if (!params.id && !params.code) {
        if (isMounted) {
          setNeedsCodeEntry(true);
          setIsSyncing(false);
        }
        return;
      }
      await loadPromoterByIdentifier(params);
    };

    init();

    const handleHashChange = () => {
      const nextParams = extractUrlParams();
      if (nextParams.id || nextParams.code) {
        loadPromoterByIdentifier(nextParams);
      }
    };

    const handleWindowFocus = async () => {
      if (!isMounted || !promoter?.id || !isAuthenticated) return;
      const meRes = await storageService.fetchPromoterMeAsync(promoter.id, promoter.codePromo);
      if (isMounted && meRes.success && meRes.promoter) {
        setPromoter(meRes.promoter);
      } else if (isMounted && (meRes.authRequired || meRes.blocked)) {
        setIsAuthenticated(false);
        if (meRes.blocked) {
          setPromoter(prev => prev ? { ...prev, status: 'BLOQUÉ' } : prev);
        }
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('focus', handleWindowFocus);

    try {
      setSavedAccounts(storageService.getGoogleAccounts() || []);
    } catch {}

    return () => {
      isMounted = false;
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [promoterIdParam]);

  // Support du callback OAuth popup fallback (/oauth-callback.html)
  const oauthPurposeRef = useRef('setup'); // 'setup' | 'recover'
  const handleGoogleRecoveryTokenRef = useRef(null);

  useEffect(() => {
    const onOAuthMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        if (oauthPurposeRef.current === 'recover' && event.data.accessToken) {
          if (handleGoogleRecoveryTokenRef.current) {
            handleGoogleRecoveryTokenRef.current(event.data.accessToken);
          }
        } else if (event.data.email) {
          const clean = String(event.data.email).trim().toLowerCase();
          setSelectedGmail(clean);
          storageService.addGoogleAccount(clean, event.data.name || clean.split('@')[0]);
          setSavedAccounts(storageService.getGoogleAccounts() || []);
        }
      }
    };
    window.addEventListener('message', onOAuthMessage);
    return () => window.removeEventListener('message', onOAuthMessage);
  }, []);

  const handleLookupByCode = async (e) => {
    e.preventDefault();
    const clean = lookupCodeInput.trim().toUpperCase();
    if (!clean) {
      setLookupError("Veuillez saisir votre code partenaire.");
      return;
    }
    const found = await loadPromoterByIdentifier({ code: clean });
    if (!found) {
      setNeedsCodeEntry(true);
      setLookupError(`Aucun espace partenaire trouvé pour le code "${clean}".`);
    }
  };

  // Handler Étape 1 : Validation du mot de passe initial
  const handleStep1Password = (e) => {
    e.preventDefault();
    setSetupError('');

    if (!newPassword || newPassword.length < 4) {
      setSetupError("Votre mot de passe doit comporter au moins 4 caractères.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setSetupError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setSetupStep(2);
  };

  // Handler Sélection directe Google OAuth (Étape 2 onboarding)
  const handleGoogleSignIn = () => {
    setSetupError('');
    oauthPurposeRef.current = 'setup';
    const googleClientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID;

    if (window.google?.accounts?.oauth2 && googleClientId) {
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
                  const clean = userData.email.trim().toLowerCase();
                  setSelectedGmail(clean);
                  storageService.addGoogleAccount(clean, userData.name || clean.split('@')[0]);
                  setSavedAccounts(storageService.getGoogleAccounts() || []);
                }
              } catch {
                setSetupError("Impossible de récupérer votre adresse Gmail.");
              }
            }
          }
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
      } catch {
        setSetupError("Erreur lors de l'ouverture de Google.");
      }
    } else if (googleClientId) {
      const redirectUri = `${window.location.origin}/oauth-callback.html`;
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(googleClientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=email%20profile&prompt=select_account`;
      window.open(authUrl, 'GoogleSignIn', 'width=500,height=600');
    }
  };

  // Handler Étape 2 : Finalisation du profil (Gmail + Mobile Money) et enregistrement cloud
  const handleStep2CompleteProfile = async (e) => {
    e.preventDefault();
    setSetupError('');

    const finalEmail = selectedGmail.trim().toLowerCase();
    if (!finalEmail || !finalEmail.includes('@')) {
      setSetupError("Veuillez sélectionner votre compte Gmail.");
      return;
    }
    if (!payoutPhone || payoutPhone.trim().length < 6) {
      setSetupError("Veuillez indiquer votre numéro Mobile Money de retrait.");
      return;
    }

    setIsSubmittingSetup(true);
    const res = await storageService.setPromoterPassword(
      promoter.id,
      newPassword,
      finalEmail,
      payoutPhone,
      promoter.codePromo
    );
    setIsSubmittingSetup(false);

    if (res.success && res.promoter) {
      setPromoter(res.promoter);
      setIsAuthenticated(true);
    } else {
      setSetupError(res.message || "Erreur lors de l'enregistrement.");
    }
  };

  // Handler connexion avec mot de passe (vérifié côté serveur)
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    const res = await storageService.loginPromoterAsync(promoter.id || promoter.codePromo, loginPassword);
    setIsLoggingIn(false);

    if (res.success && res.promoter) {
      setPromoter(res.promoter);
      setIsAuthenticated(true);
    } else if (res.needsSetup) {
      setPromoter(prev => prev ? { ...prev, hasPassword: false } : prev);
    } else {
      setLoginError(res.message || "Mot de passe incorrect.");
    }
  };

  // Handler déconnexion
  const handleLogout = () => {
    storageService.clearPromoterToken(promoter?.id, promoter?.codePromo);
    setIsAuthenticated(false);
    setLoginPassword('');
  };

  // Récupération par jeton Google vérifié côté serveur
  const processGoogleRecoveryToken = async (accessToken) => {
    setIsSendingCode(true);
    setRecoveryError('');
    const checkRes = await storageService.findPromoterByGoogle(accessToken, promoter?.codePromo || '');
    setIsSendingCode(false);

    if (checkRes.success && checkRes.promoter) {
      setPromoter(checkRes.promoter);
      setRecoveredGmail(checkRes.promoter.email || '');
      setRecoveryStep('verify');
      setRecoverySuccess(`Compte validé (${checkRes.promoter.email}) ! Définissez votre nouveau mot de passe.`);
    } else {
      setRecoveryError(checkRes.error || "Ce compte Google n'est associé à aucun compte promoteur officiel.");
    }
  };
  handleGoogleRecoveryTokenRef.current = processGoogleRecoveryToken;

  const handleRecoverWithGoogle = () => {
    setRecoveryError('');
    setRecoverySuccess('');
    oauthPurposeRef.current = 'recover';
    const googleClientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID;

    if (window.google?.accounts?.oauth2 && googleClientId) {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse && tokenResponse.access_token) {
              await processGoogleRecoveryToken(tokenResponse.access_token);
            }
          }
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
      } catch {
        setRecoveryError("Impossible d'ouvrir la fenêtre Google.");
      }
    } else if (googleClientId) {
      const redirectUri = `${window.location.origin}/oauth-callback.html`;
      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(googleClientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=email%20profile&prompt=select_account`;
      window.open(authUrl, 'GoogleSignIn', 'width=500,height=600');
    } else {
      setRecoveryError("Service Google indisponible. Utilisez la récupération par code Gmail.");
    }
  };

  // Alternative : envoi d'un code à 6 chiffres sur le Gmail enregistré du promoteur
  const handleSendRecoveryEmailCode = async () => {
    setRecoveryError('');
    setRecoverySuccess('');
    setIsSendingCode(true);
    const res = await storageService.sendPromoterResetCode(promoter?.id, '', promoter?.codePromo);
    setIsSendingCode(false);

    if (res.success) {
      setMaskedGmail(res.maskedEmail || promoter?.maskedEmail || 'votre adresse Gmail');
      setRecoveryMode('email_code');
      setRecoveryStep('verify');
      setRecoverySuccess(res.message || "Code à 6 chiffres envoyé sur votre adresse Gmail.");
    } else {
      setRecoveryError(res.error || "Impossible d'envoyer le code par e-mail.");
    }
  };

  // Enregistrement du nouveau mot de passe (après Google vérifié OU code 6 chiffres)
  const handleSaveResetPassword = async (e) => {
    e.preventDefault();
    setRecoveryError('');

    if (!resetPassword || resetPassword.length < 4) {
      setRecoveryError("Le nouveau mot de passe doit comporter au moins 4 caractères.");
      return;
    }

    setIsVerifyingCode(true);
    let res;
    if (recoveryMode === 'email_code') {
      const cleanCode = String(recoveryCode).trim();
      if (cleanCode.length !== 6) {
        setIsVerifyingCode(false);
        setRecoveryError("Veuillez saisir le code complet à 6 chiffres reçu par e-mail.");
        return;
      }
      res = await storageService.verifyPromoterResetCode(promoter.id, cleanCode, resetPassword);
    } else {
      res = await storageService.setPromoterPassword(
        promoter.id,
        resetPassword,
        recoveredGmail || promoter.email || '',
        '',
        promoter.codePromo
      );
    }
    setIsVerifyingCode(false);

    if (res && res.success && res.promoter) {
      setPromoter(res.promoter);
      setLoginPassword('');
      setResetPassword('');
      setRecoveryCode('');
      setIsRecovering(false);
      setRecoveryStep('request');
      setRecoveryMode('google');
      setIsAuthenticated(true);
    } else {
      setRecoveryError(res?.error || res?.message || "Erreur lors de la réinitialisation.");
    }
  };

  const handleCopy = async (text, typeKey) => {
    await copyToClipboard(text);
    setCopiedItem(typeKey);
    setTimeout(() => setCopiedItem(null), 2500);
  };

  const referralLink = `${window.location.origin}/?promo=${promoter?.codePromo || ''}&tab=formations#formations`;

  const getShareTemplates = (p, link) => {
    const code = p?.codePromo || 'PROMO';
    const pct = p?.reductionPct || 20;

    return [
      {
        id: 'storytelling',
        title: '🌟 BD & Storytelling IA',
        badge: 'Recommandé',
        shortDesc: 'Création de BD captivantes et belles images avec l\'IA sur smartphone',
        message: `Apprends à concevoir facilement de superbes Bandes Dessinées et des illustrations captivantes avec l'IA grâce à la méthode de Mr Ben, 100% accessible sur smartphone. Profite de -${pct}% de réduction immédiate en utilisant mon code promo *${code}* sur le lien officiel : ${link}`
      },
      {
        id: 'video',
        title: '🎬 Vidéos TikTok & Reels',
        badge: 'Viral & Vues',
        shortDesc: 'Vidéos virales, animations et personnages cohérents sans abonnement payant',
        message: `Découvre comment créer des vidéos ultra virales, animer tes personnages et monétiser tes contenus sur TikTok, Reels et Shorts avec l'IA. Profite de -${pct}% de réduction immédiate en utilisant mon code promo *${code}* sur le lien officiel : ${link}`
      },
      {
        id: 'discount',
        title: '🎁 Bon Plan Réduction -' + pct + '%',
        badge: 'Offre VIP',
        shortDesc: 'Focus direct sur le code promo et l\'économie immédiate',
        message: `Profite d'une réduction exclusive de -${pct}% sur toutes les formations officielles de Mr Ben (Bandes Dessinées & Vidéos Virales avec l'IA) en utilisant mon code promo *${code}* sur ce lien : ${link}`
      },
      {
        id: 'short',
        title: '⚡ Court & Statut WhatsApp',
        badge: 'Statut / SMS',
        shortDesc: 'Court et concis, parfait pour Statut WhatsApp ou Story Instagram',
        message: `Formations BD & Vidéos virales avec l'IA par Mr Ben 🚀 Bénéficie de -${pct}% de réduction immédiate en utilisant mon code promo *${code}* ici : ${link}`
      }
    ];
  };

  const shareTemplates = getShareTemplates(promoter, referralLink);
  const activeTemplate = shareTemplates.find(t => t.id === selectedTemplateId) || shareTemplates[0];
  const activeMessage = customShareMessage || activeTemplate.message;

  const handleSelectTemplate = (templateId) => {
    setSelectedTemplateId(templateId);
    const tmpl = shareTemplates.find(t => t.id === templateId) || shareTemplates[0];
    setCustomShareMessage(tmpl.message);
  };

  const handleResetTemplate = () => {
    setCustomShareMessage(activeTemplate.message);
  };

  const handleShareNative = async (customText) => {
    const textToSend = customText || activeMessage;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ text: textToSend });
      } catch {
        // Annulé par l'utilisateur
      }
    } else {
      await handleCopy(textToSend, 'share_all');
    }
  };

  const handleClaimPayoutWhatsApp = () => {
    const payoutTarget = promoter?.payoutPhone || promoter?.whatsapp || 'Numéro Mobile Money du profil';
    const text = `Bonjour Mr Ben ! Je suis ${promoter?.prenom || ''} ${promoter?.nom || ''}, promoteur officiel avec le code ${promoter?.codePromo}. J'ai accumulé ${(promoter?.totalEarned || 0).toLocaleString()} FCFA de commissions sur mon espace partenaire et je souhaite faire le point pour mon versement sur mon compte Mobile Money (${payoutTarget}). Merci !`;
    const url = `https://wa.me/2290199728385?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleClaimPayoutGmail = () => {
    const payoutTarget = promoter?.payoutPhone || promoter?.whatsapp || 'Numéro Mobile Money du profil';
    const subject = `Demande de versement commissions - Promoteur ${promoter?.codePromo || ''}`;
    const body = `Bonjour Mr Ben,

Je suis ${promoter?.prenom || ''} ${promoter?.nom || ''}, promoteur officiel avec le code ${promoter?.codePromo}.
J'ai accumulé un total de ${(promoter?.totalEarned || 0).toLocaleString()} FCFA de commissions sur mon espace partenaire.

Informations pour mon versement :
- Compte Mobile Money : ${payoutTarget}
- Email associé : ${promoter?.email || ''}

Merci de procéder au versement de mes gains.`;
    const mailtoUrl = `mailto:mrbenofficiel6@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl, '_blank');
  };

  // État chargement initial
  if (isSyncing && !promoter) {
    return (
      <div className="promoter-page-backdrop">
        <div className="promoter-auth-box">
          <div className="auth-header-card">
            <div className="brand-logo-mark purple">MB</div>
            <h2>Espace Partenaire Promoteur</h2>
            <p className="auth-subtitle">Plateforme Officielle Mr Ben</p>
          </div>
          <div className="auth-form-card promoter-syncing-card">
            <div className="promoter-sync-inner">
              <Loader2 size={32} className="btn-spinner text-gold" />
              <h4 style={{ margin: '0.8rem 0 0.3rem 0', color: '#f8fafc', fontSize: '1rem' }}>Vérification de votre espace</h4>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.82rem' }}>Connexion sécurisée en cours avec le serveur...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Aucun code fourni dans l'URL : proposer une saisie propre du Code Partenaire
  if (!promoter && needsCodeEntry) {
    return (
      <div className="promoter-page-backdrop">
        <div className="promoter-auth-box">
          <div className="auth-header-card">
            <div className="brand-logo-mark purple">MB</div>
            <h2>Espace Partenaire Promoteur</h2>
            <p className="auth-subtitle">Plateforme Officielle Mr Ben</p>
          </div>
          <form onSubmit={handleLookupByCode} className="auth-form-card">
            <p className="auth-step-instruction">
              Saisissez votre <strong>Code Promo Partenaire</strong> pour ouvrir votre espace privé.
            </p>
            {lookupError && <div className="auth-error-pill">{lookupError}</div>}
            <div className="auth-input-group">
              <label>Votre Code Partenaire :</label>
              <div className="input-password-wrapper">
                <input
                  type="text"
                  placeholder="Ex: BEN200"
                  value={lookupCodeInput}
                  onChange={(e) => {
                    setLookupCodeInput(e.target.value.toUpperCase().replace(/\s+/g, ''));
                    setLookupError('');
                  }}
                  required
                  autoFocus
                />
              </div>
            </div>
            <button type="submit" className="btn-promoter-primary purple">
              <span>Continuer</span>
              <ArrowRight size={15} />
            </button>
            <button type="button" className="btn-promoter-link" onClick={onClose}>
              Retourner sur le site
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Promoteur inexistant
  if (!promoter) {
    return (
      <div className="promoter-page-backdrop">
        <div className="promoter-card-modal">
          <div className="promoter-badge-icon purple">
            <Users size={22} />
          </div>
          <h3>Espace Promoteur Introuvable</h3>
          <p>Le compte promoteur demandé n'existe pas ou le lien est incomplet.</p>
          <button
            type="button"
            className="btn-promoter-primary purple"
            onClick={() => {
              setNeedsCodeEntry(true);
              setLookupError('');
            }}
            style={{ marginBottom: '0.5rem' }}
          >
            Saisir mon Code Partenaire
          </button>
          <button type="button" className="btn-promoter-link" onClick={onClose}>
            Retourner au site
          </button>
        </div>
      </div>
    );
  }

  // Compte bloqué par l'administration
  if (promoter.status === 'BLOQUÉ') {
    return (
      <div className="promoter-page-backdrop">
        <div className="promoter-card-modal">
          <div className="promoter-badge-icon purple">
            <Ban size={22} />
          </div>
          <h3>Compte Partenaire Suspendu</h3>
          <p>
            L'accès au compte partenaire <strong>{promoter.codePromo}</strong> est actuellement suspendu par l'administration.
          </p>
          <a
            href={`https://wa.me/2290199728385?text=${encodeURIComponent(`Bonjour Mr Ben, mon espace partenaire (${promoter.codePromo}) est suspendu et je souhaite faire le point.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp-direct-assist"
            style={{ marginBottom: '0.6rem' }}
          >
            <MessageCircle size={15} />
            <span>Contacter Mr Ben sur WhatsApp</span>
          </a>
          <button type="button" className="btn-promoter-link" onClick={onClose}>
            Retourner au site
          </button>
        </div>
      </div>
    );
  }

  const promoterInitials = `${(promoter?.prenom?.[0] || 'P')}${(promoter?.nom?.[0] || 'M')}`.toUpperCase();
  const hasPasswordSet = Boolean(promoter?.hasPassword);

  return (
    <div className="promoter-page-backdrop">
      {!isAuthenticated ? (
        <div className="promoter-auth-box">
          <div className="auth-header-card">
            <div className="brand-logo-mark purple">MB</div>
            <h2>Espace Partenaire Promoteur</h2>
            <p className="auth-subtitle">Plateforme Officielle Mr Ben</p>
          </div>

          {isRecovering ? (
            <div className="auth-form-card">
              <div className="welcome-promoter-badge">
                <KeyRound size={14} className="text-gold" />
                <span>Récupération de compte</span>
              </div>

              {recoveryError && <div className="auth-error-pill">{recoveryError}</div>}
              {recoverySuccess && <div className="auth-success-pill">{recoverySuccess}</div>}

              {recoveryStep === 'request' ? (
                <div className="recovery-inner-col">
                  <div className="auth-notice-alert">
                    <Mail size={16} />
                    <span>
                      Vérifiez votre identité via votre compte Google officiel ou par code de confirmation envoyé sur votre Gmail{promoter.maskedEmail ? ` (${promoter.maskedEmail})` : ''}.
                    </span>
                  </div>

                  <button 
                    type="button" 
                    className="btn-promoter-primary purple"
                    onClick={() => {
                      setRecoveryMode('google');
                      handleRecoverWithGoogle();
                    }}
                    disabled={isSendingCode}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" style={{ background: '#ffffff', borderRadius: '50%', padding: '2px', flexShrink: 0 }}>
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>{isSendingCode ? "Vérification en cours..." : "Sélectionner mon compte Gmail"}</span>
                    <ArrowRight size={15} />
                  </button>

                  {promoter.maskedEmail && (
                    <button
                      type="button"
                      className="btn-google-native-select"
                      onClick={handleSendRecoveryEmailCode}
                      disabled={isSendingCode}
                    >
                      <Mail size={15} />
                      <span>Recevoir un code à 6 chiffres par Gmail</span>
                    </button>
                  )}

                  <a 
                    href={`https://wa.me/2290199728385?text=${encodeURIComponent("Bonjour Mr Ben, j'ai besoin d'aide pour réinitialiser mon mot de passe partenaire (Code promo: " + (promoter?.codePromo || "") + ").")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp-direct-assist"
                    title="Contacter Mr Ben sur WhatsApp"
                  >
                    <MessageCircle size={15} />
                    <span>Besoin d'aide ? Écrire à Mr Ben</span>
                  </a>

                  <button 
                    type="button" 
                    className="btn-promoter-link"
                    onClick={() => { setIsRecovering(false); setRecoveryError(''); setRecoverySuccess(''); }}
                  >
                    Retour à la connexion
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveResetPassword} className="auth-inner-form">
                  <div className="auth-notice-alert green">
                    <CheckCircle2 size={16} />
                    <span>
                      {recoveryMode === 'email_code'
                        ? <>Code envoyé à : <strong>{maskedGmail}</strong></>
                        : <>Compte Google vérifié : <strong>{recoveredGmail || promoter.email}</strong></>}
                    </span>
                  </div>

                  {recoveryMode === 'email_code' && (
                    <div className="auth-input-group">
                      <label>Code de confirmation (6 chiffres) :</label>
                      <div className="input-password-wrapper">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="Ex: 482910"
                          value={recoveryCode}
                          onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          required
                          autoFocus
                        />
                      </div>
                    </div>
                  )}

                  <div className="auth-input-group">
                    <label>Nouveau mot de passe :</label>
                    <div className="input-password-wrapper">
                      <input 
                        type={showPassword ? "text" : "password"}
                        placeholder="Au moins 4 caractères"
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        required
                        autoFocus={recoveryMode !== 'email_code'}
                      />
                      <button 
                        type="button" 
                        className="btn-toggle-eye"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-promoter-primary purple"
                    disabled={isVerifyingCode}
                  >
                    <span>{isVerifyingCode ? "Enregistrement..." : "Enregistrer et me connecter"}</span>
                    <ArrowRight size={15} />
                  </button>

                  <button 
                    type="button" 
                    className="btn-promoter-link"
                    onClick={() => {
                      setIsRecovering(false);
                      setRecoveryStep('request');
                      setRecoveryMode('google');
                      setRecoveryError('');
                      setRecoverySuccess('');
                    }}
                  >
                    Annuler et retourner
                  </button>
                </form>
              )}
            </div>
          ) : !hasPasswordSet ? (
            /* PREMIÈRE CONNEXION : ONBOARDING EN 2 ÉTAPES */
            <div className="auth-form-card">
              <div className="setup-steps-header">
                <div className={`step-pill ${setupStep === 1 ? 'active' : 'done'}`}>
                  <span className="step-num">1</span>
                  <span className="step-txt">Mot de passe</span>
                </div>
                <div className="step-divider" />
                <div className={`step-pill ${setupStep === 2 ? 'active' : ''}`}>
                  <span className="step-num">2</span>
                  <span className="step-txt">Gmail & Retrait</span>
                </div>
              </div>

              {setupStep === 1 ? (
                <form onSubmit={handleStep1Password} className="auth-inner-form">
                  <div className="welcome-promoter-badge">
                    <Sparkles size={14} className="text-gold" />
                    <span>Bienvenue, <strong>{promoter.prenom}</strong> !</span>
                  </div>

                  <div className="username-display-strip">
                    <span className="lbl">Code Partenaire :</span>
                    <span className="val">{promoter.codePromo}</span>
                  </div>

                  <p className="auth-step-instruction">
                    Définissez votre mot de passe secret. Il sera enregistré de manière sécurisée pour toutes vos prochaines connexions.
                  </p>

                  {setupError && <div className="auth-error-pill">{setupError}</div>}

                  <div className="auth-input-group">
                    <label>Votre mot de passe :</label>
                    <div className="input-password-wrapper">
                      <input 
                        type={showPassword ? "text" : "password"}
                        placeholder="Au moins 4 caractères"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        autoFocus
                      />
                      <button 
                        type="button" 
                        className="btn-toggle-eye"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-input-group">
                    <label>Confirmer le mot de passe :</label>
                    <div className="input-password-wrapper">
                      <input 
                        type={showPassword ? "text" : "password"}
                        placeholder="Répétez le mot de passe"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-promoter-primary purple">
                    <span>Continuer vers la sécurisation</span>
                    <ArrowRight size={15} />
                  </button>

                  <button type="button" className="btn-promoter-link" onClick={onClose}>
                    Retourner sur le site
                  </button>
                </form>
              ) : (
                <form onSubmit={handleStep2CompleteProfile} className="auth-inner-form">
                  <div className="welcome-promoter-badge">
                    <ShieldCheck size={14} className="text-sky" />
                    <span>Sécurisation & Numéro de Retrait</span>
                  </div>

                  <p className="auth-step-instruction">
                    Associez votre compte Gmail en un clic pour récupérer vos accès en cas d'oubli, et renseignez votre numéro Mobile Money pour recevoir vos commissions.
                  </p>

                  {setupError && <div className="auth-error-pill">{setupError}</div>}

                  <div className="auth-input-group">
                    <label>Votre compte Gmail (Sélection en 1 clic) :</label>

                    {selectedGmail ? (
                      <div className="verified-gmail-box">
                        <div className="verified-gmail-left">
                          <svg viewBox="0 0 24 24" width="18" height="18">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                          </svg>
                          <span className="verified-email-text">{selectedGmail}</span>
                        </div>
                        <button 
                          type="button" 
                          className="btn-change-selection"
                          onClick={handleGoogleSignIn}
                        >
                          Changer
                        </button>
                      </div>
                    ) : (
                      <div className="google-selection-container">
                        <button 
                          type="button" 
                          className="btn-google-native-select"
                          onClick={handleGoogleSignIn}
                        >
                          <svg viewBox="0 0 24 24" width="18" height="18">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                          </svg>
                          <span>Sélectionner mon compte Google</span>
                        </button>

                        {savedAccounts && savedAccounts.length > 0 && (
                          <div className="saved-accounts-strip">
                            <span className="saved-lbl">Ou choisir un compte détecté :</span>
                            <div className="chips-row">
                              {savedAccounts.slice(0, 3).map((acc) => (
                                <button
                                  key={acc.email}
                                  type="button"
                                  className="account-chip-btn"
                                  onClick={() => setSelectedGmail(acc.email)}
                                >
                                  {acc.email}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="auth-input-group">
                    <label>Numéro de retrait Mobile Money (MTN / Moov / Wave) :</label>
                    <div className="input-phone-wrapper">
                      <Phone size={15} className="input-phone-icon" />
                      <input 
                        type="tel"
                        placeholder="Ex: +229 97 00 00 00"
                        value={payoutPhone}
                        onChange={(e) => setPayoutPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-promoter-primary purple"
                    disabled={isSubmittingSetup}
                  >
                    <span>{isSubmittingSetup ? "Enregistrement sécurisé..." : "Valider & Accéder à mon espace"}</span>
                    <ArrowRight size={15} />
                  </button>

                  <button 
                    type="button" 
                    className="btn-promoter-link"
                    onClick={() => setSetupStep(1)}
                  >
                    ← Modifier mon mot de passe
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* VISITES SUIVANTES : CONNEXION SÉCURISÉE SERVEUR */
            <form onSubmit={handleLogin} className="auth-form-card">
              <div className="welcome-promoter-badge">
                <span>Bonjour, <strong>{promoter.prenom}</strong></span>
              </div>

              <div className="username-display-strip">
                <span className="lbl">Code Partenaire :</span>
                <span className="val">{promoter.codePromo}</span>
              </div>

              {loginError && <div className="auth-error-pill">{loginError}</div>}

              <div className="auth-input-group">
                <div className="label-with-action">
                  <label>Votre mot de passe :</label>
                  <button 
                    type="button" 
                    className="btn-forgot-pwd"
                    onClick={() => {
                      setIsRecovering(true);
                      setRecoveryStep('request');
                      setRecoveryError('');
                      setRecoverySuccess('');
                    }}
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="input-password-wrapper">
                  <input 
                    type={showPassword ? "text" : "password"}
                    placeholder="Entrez votre mot de passe"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoFocus
                    disabled={isLoggingIn}
                  />
                  <button 
                    type="button" 
                    className="btn-toggle-eye"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-promoter-primary purple" disabled={isLoggingIn}>
                <span>{isLoggingIn ? "Vérification..." : "Accéder à mon espace"}</span>
                {isLoggingIn ? <Loader2 size={15} className="btn-spinner" /> : <ArrowRight size={15} />}
              </button>

              <button type="button" className="btn-promoter-link" onClick={onClose}>
                Retourner sur le site
              </button>
            </form>
          )}
        </div>
      ) : (
        /* TABLEAU DE BORD PERSONNEL DU PROMOTEUR */
        <div className="promoter-dashboard-container">
          <header className="promoter-topbar">
            <div className="topbar-brand-left">
              <div className="topbar-avatar-badge" title={`${promoter.prenom} ${promoter.nom}`}>
                {promoterInitials}
              </div>
              <div className="topbar-meta">
                <div className="topbar-title-row">
                  <h1 className="portal-app-title">Espace Partenaire</h1>
                  <span className="portal-cert-pill">
                    <ShieldCheck size={11} />
                    <span>Certifié Mr Ben</span>
                  </span>
                </div>
                <span className="portal-user-name">{promoter.prenom} {promoter.nom} • Ambassadeur</span>
              </div>
            </div>

            <div className="topbar-actions-right">
              <button 
                type="button" 
                className="btn-topbar-tool ghost"
                onClick={onClose}
                title="Retourner sur le site"
              >
                <Globe size={13} />
                <span className="btn-label-desktop">Voir le site</span>
                <span className="btn-label-mobile">Site</span>
              </button>

              <button 
                type="button" 
                className="btn-topbar-tool logout"
                onClick={handleLogout}
                title="Fermer la session"
              >
                <LogOut size={13} />
                <span className="btn-label-desktop">Déconnexion</span>
                <span className="btn-label-mobile">Quitter</span>
              </button>
            </div>
          </header>

          <main className="promoter-main-body">
            {/* Bannière Code Promo */}
            <div className="promoter-promo-card">
              <div className="promo-card-left">
                <div className="promo-kicker-row">
                  <span className="promo-badge-tag">VOTRE CODE PROMO EXCLUSIF</span>
                  <span className="promo-rules-pill">-{promoter.reductionPct}% pour vos élèves • {promoter.commissionPct}% de commission</span>
                </div>

                <div className="promo-code-action-box">
                  <div className="promo-code-token" onClick={() => handleCopy(promoter.codePromo, 'code')} title="Cliquer pour copier">
                    <span className="token-text">{promoter.codePromo}</span>
                    <button 
                      type="button" 
                      className="btn-copy-token"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(promoter.codePromo, 'code');
                      }}
                      title="Copier le code"
                    >
                      {copiedItem === 'code' ? <Check size={13} className="text-emerald" /> : <Copy size={13} />}
                      <span>{copiedItem === 'code' ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>

                  <p className="promo-summary-hint">
                    Chaque personne qui applique votre code bénéficie de <strong>-{promoter.reductionPct}% de remise</strong>, et vous touchez <strong>{promoter.commissionPct}% de commission</strong> nette sur chaque vente.
                  </p>
                </div>
              </div>

              <div className="promo-card-right">
                <button 
                  type="button" 
                  className="btn-share-trigger"
                  onClick={() => {
                    if (!customShareMessage) {
                      setCustomShareMessage(activeTemplate.message);
                    }
                    setIsShareModalOpen(true);
                  }}
                  title="Partager sur tous vos réseaux (WhatsApp, Facebook, TikTok, etc.)"
                >
                  <Share2 size={15} />
                  <span>Partager</span>
                </button>
              </div>
            </div>

            {/* Grille des 4 Métriques Clés */}
            <div className="promoter-kpi-grid">
              <div className="kpi-metric-card">
                <div className="kpi-metric-top">
                  <span className="kpi-metric-label">Ventes Réalisées</span>
                  <div className="kpi-metric-icon indigo"><Users size={14} /></div>
                </div>
                <div className="kpi-metric-val">{promoter.salesCount || 0}</div>
                <div className="kpi-metric-footnote">
                  <span>Élèves inscrits avec votre code</span>
                </div>
              </div>

              <div className="kpi-metric-card highlighted-earnings">
                <div className="kpi-metric-top">
                  <span className="kpi-metric-label">Vos Gains Cumulés</span>
                  <div className="kpi-metric-icon emerald"><DollarSign size={14} /></div>
                </div>
                <div className="kpi-metric-val text-emerald">
                  {(promoter.totalEarned || 0).toLocaleString()} <span className="kpi-unit-pill">FCFA</span>
                </div>
                <div className="kpi-metric-footnote">
                  <span className="badge-available">Total de vos commissions</span>
                </div>
              </div>

              <div className="kpi-metric-card">
                <div className="kpi-metric-top">
                  <span className="kpi-metric-label">Réduction Élève</span>
                  <div className="kpi-metric-icon amber"><Tag size={14} /></div>
                </div>
                <div className="kpi-metric-val text-amber">-{promoter.reductionPct}%</div>
                <div className="kpi-metric-footnote">
                  <span>Remise accordée au client</span>
                </div>
              </div>

              <div className="kpi-metric-card">
                <div className="kpi-metric-top">
                  <span className="kpi-metric-label">Votre Commission</span>
                  <div className="kpi-metric-icon sky"><TrendingUp size={14} /></div>
                </div>
                <div className="kpi-metric-val text-sky">{promoter.commissionPct}%</div>
                <div className="kpi-metric-footnote">
                  <span>De part sur le montant payé</span>
                </div>
              </div>
            </div>

            {/* Lien direct d'invitation */}
            <div className="promoter-section-card">
              <div className="section-card-head">
                <div className="head-icon-box"><Globe size={14} /></div>
                <div className="head-text-col">
                  <h3>Lien d'Invitation Direct</h3>
                  <p>Les personnes qui cliquent sur ce lien verront votre code promo appliqué automatiquement.</p>
                </div>
              </div>

              <div className="referral-input-wrapper">
                <input 
                  type="text" 
                  value={referralLink} 
                  readOnly 
                  onClick={(e) => e.target.select()}
                />
                <button 
                  type="button" 
                  className="btn-copy-strip"
                  onClick={() => handleCopy(referralLink, 'link')}
                >
                  {copiedItem === 'link' ? <Check size={13} className="text-emerald" /> : <Copy size={13} />}
                  <span>{copiedItem === 'link' ? 'Lien copié' : 'Copier le lien'}</span>
                </button>
              </div>
            </div>

            {/* Historique des ventes */}
            <div className="promoter-section-card">
              <div className="section-card-head">
                <div className="head-icon-box"><Clock size={14} /></div>
                <div className="head-text-col">
                  <h3>Historique de vos Ventes</h3>
                  <p>Suivi en direct de chaque transaction validée avec votre code promo.</p>
                </div>
              </div>

              {promoter.salesHistory && promoter.salesHistory.length > 0 ? (
                <div className="promoter-table-container">
                  <table className="promoter-clean-table">
                    <thead>
                      <tr>
                        <th>Date & Heure</th>
                        <th>Formation</th>
                        <th>Montant Payé</th>
                        <th className="th-right">Votre Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promoter.salesHistory.map((s) => (
                        <tr key={s.id}>
                          <td className="td-date">{s.date}</td>
                          <td className="td-item">
                            <span className="item-title">{s.bookTitle}</span>
                          </td>
                          <td className="td-amount">{(s.paidAmount || 0).toLocaleString()} FCFA</td>
                          <td className="td-right td-commission">
                            +{(s.commissionEarned || 0).toLocaleString()} FCFA
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="promoter-empty-state">
                  <Tag size={20} className="empty-faded-icon" />
                  <p className="empty-title">Aucune vente enregistrée pour le moment</p>
                  <span className="empty-desc">
                    Partagez votre code promo ou votre lien d'invitation pour commencer à encaisser vos commissions !
                  </span>
                </div>
              )}
            </div>

            {/* Demande de virement des gains */}
            <div className="promoter-payout-box">
              <div className="payout-content-left">
                <div className="payout-status-row">
                  <span className="payout-tag-label">VERSEMENT DES COMMISSIONS</span>
                  <span className="payout-balance-pill">
                    Solde accumulé : <strong>{(promoter.totalEarned || 0).toLocaleString()} FCFA</strong>
                  </span>
                </div>
                <p className="payout-help-note">
                  Les virements s'effectuent par Mobile Money (MTN, Moov, Wave). Cliquez ci-contre pour faire le point avec Mr Ben sur WhatsApp ou par Gmail.
                </p>
              </div>
              <div className="payout-actions-group">
                <button 
                  type="button" 
                  className="btn-payout-action btn-payout-whatsapp"
                  onClick={handleClaimPayoutWhatsApp}
                  title="Demander mon versement sur WhatsApp (+229 01 99 72 83 85)"
                >
                  <MessageCircle size={14} />
                  <span>Demander sur WhatsApp</span>
                </button>
                <button 
                  type="button" 
                  className="btn-payout-action btn-payout-gmail"
                  onClick={handleClaimPayoutGmail}
                  title="Demander mon versement par Gmail (mrbenofficiel6@gmail.com)"
                >
                  <Mail size={14} />
                  <span>Demander par Gmail</span>
                </button>
              </div>
            </div>
          </main>
        </div>
      )}

      {/* MODAL DE PERSONNALISATION ET DE PARTAGE DU MESSAGE PROMOTEUR */}
      {isShareModalOpen && (
        <div className="promoter-share-modal-backdrop" onClick={() => setIsShareModalOpen(false)}>
          <div className="promoter-share-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="share-modal-header">
              <div className="share-modal-title-box">
                <div className="share-modal-badge-icon">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="share-modal-title">Personnaliser & Partager mon lien</h3>
                  <p className="share-modal-subtitle">
                    Choisissez un modèle vendeur ou modifiez le texte à votre guise avant de l'envoyer.
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                className="btn-share-modal-close"
                onClick={() => setIsShareModalOpen(false)}
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="share-templates-section">
              <label className="share-section-label">Modèles de messages prêts à l'emploi :</label>
              <div className="share-templates-pills">
                {shareTemplates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`share-template-pill ${selectedTemplateId === t.id ? 'active' : ''}`}
                    onClick={() => handleSelectTemplate(t.id)}
                  >
                    <span className="pill-title">{t.title}</span>
                    <span className="pill-badge">{t.badge}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="share-editor-section">
              <div className="share-editor-header">
                <label htmlFor="customShareTextarea" className="share-section-label">
                  Votre message (100% modifiable par vous) :
                </label>
                <button
                  type="button"
                  className="btn-reset-template"
                  onClick={handleResetTemplate}
                  title="Revenir au texte initial du modèle"
                >
                  <RotateCcw size={12} />
                  <span>Rétablir le modèle</span>
                </button>
              </div>

              <textarea
                id="customShareTextarea"
                className="share-editor-textarea"
                rows={7}
                value={activeMessage}
                onChange={(e) => setCustomShareMessage(e.target.value)}
                placeholder="Écrivez ou adaptez votre message de promotion ici..."
              />

              <div className="share-editor-footer">
                <div className="share-hint-note">
                  <CheckCircle2 size={13} className="text-emerald" />
                  <span>Code <strong>{promoter?.codePromo}</strong> et lien de réduction inclus.</span>
                </div>
                <span className="char-count">{activeMessage.length} caractères</span>
              </div>
            </div>

            <div className="share-modal-actions-grid">
              <button
                type="button"
                className="btn-share-action primary-share"
                onClick={() => handleShareNative(activeMessage)}
                title="Partager sur tous vos réseaux sociaux (WhatsApp, TikTok, Facebook, etc.)"
              >
                <Share2 size={16} />
                <span>Partager</span>
              </button>

              <button
                type="button"
                className={`btn-share-action secondary ${copiedItem === 'share_full_text' ? 'copied' : ''}`}
                onClick={() => handleCopy(activeMessage, 'share_full_text')}
              >
                {copiedItem === 'share_full_text' ? <Check size={15} className="text-emerald" /> : <Copy size={15} />}
                <span>{copiedItem === 'share_full_text' ? 'Texte copié !' : 'Copier tout le texte'}</span>
              </button>

              <button
                type="button"
                className={`btn-share-action secondary ${copiedItem === 'share_link_only' ? 'copied' : ''}`}
                onClick={() => handleCopy(referralLink, 'share_link_only')}
              >
                {copiedItem === 'share_link_only' ? <Check size={15} className="text-emerald" /> : <Tag size={15} />}
                <span>{copiedItem === 'share_link_only' ? 'Lien copié !' : 'Copier le lien seul'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PromoterPortal;
