import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Check,
  Copy,
  CheckCircle2,
  Sun,
  Moon,
  BookOpen,
  X,
  Video,
  Sparkles,
  ArrowRight,
  List,
  ExternalLink,
  ZoomIn,
  Target
} from 'lucide-react';
import { BOOKS_DATA } from '../data/booksData';
import { storageService } from '../services/storageService';
import { currencyService } from '../services/currencyService';
import { copyToClipboard } from '../utils/clipboard';
import {
  APP_CATALOG,
  AppLauncherGrid,
  VisualStepsList,
  LessonDiagram
} from './LessonVisuals';
import './BookReader.css';

// =============================================================================
// FORMATAGE MARKDOWN SÛR & PARSEUR DE BLOCS (CODE MULTI-PARAGRAPHES INTACT)
// =============================================================================

function formatInlineMarkdownSafe(text) {
  const escaped = String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Protège le contenu entre backticks avant d'appliquer **gras** et *italique*
  const codeSpans = [];
  const withPlaceholders = escaped.replace(/`([^`]+)`/g, (_, inner) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code class="art-inline-code">${inner}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  const formatted = withPlaceholders
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');

  return formatted.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || '');
}

/**
 * Découpe le contenu d'une page en blocs structurés sans jamais casser
 * les blocs de code ```lang ... ``` contenant des lignes vides ou des '---'.
 */
export function parseContentBlocks(content) {
  if (!content || typeof content !== 'string') return [];

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Bloc de code / prompt délimité par ```
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== '```') {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim() === '```') {
        i += 1;
      }
      blocks.push({
        type: 'code',
        lang: lang || 'text',
        code: codeLines.join('\n').trim()
      });
      continue;
    }

    // 2. Directives visuelles intégrées : [[DIAGRAM:id]], [[APPS:a,b|Titre]], [[STEPS]]
    const diagramMatch = trimmed.match(/^\[\[DIAGRAM:([a-zA-Z0-9_-]+)\]\]$/);
    if (diagramMatch) {
      blocks.push({ type: 'diagram', id: diagramMatch[1] });
      i += 1;
      continue;
    }

    const appsMatch = trimmed.match(/^\[\[APPS:([a-zA-Z0-9_,-]+)(?:\|(.+))?\]\]$/);
    if (appsMatch) {
      const appIds = appsMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
      blocks.push({
        type: 'apps',
        appIds,
        title: appsMatch[2] ? appsMatch[2].trim() : undefined
      });
      i += 1;
      continue;
    }

    if (trimmed === '[[STEPS]]') {
      blocks.push({ type: 'steps' });
      i += 1;
      continue;
    }

    // 3. Séparateur horizontal ---
    if (trimmed === '---') {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // 4. Titres ### et ####
    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('#### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(5).trim() });
      i += 1;
      continue;
    }

    // 5. Image markdown ![alt](src)
    const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      blocks.push({ type: 'image', alt: imgMatch[1], src: imgMatch[2] });
      i += 1;
      continue;
    }

    // 6. Citation / Encadré >
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // 7. Liste à puces *
    if (trimmed.startsWith('* ')) {
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        if (curTrim.startsWith('* ')) {
          items.push([curTrim.replace(/^\*\s+/, '')]);
          i += 1;
        } else if (/^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1].push(curTrim.replace(/^\*\s+/, '• '));
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 8. Liste numérotée 1.
    if (/^\d+\.\s/.test(trimmed)) {
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (!curTrim) break;
        if (/^\d+\.\s/.test(curTrim)) {
          items.push([curTrim.replace(/^\d+\.\s+/, '')]);
          i += 1;
        } else if (/^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1].push(curTrim);
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 9. Paragraphe standard (jusqu'à la prochaine ligne vide ou balise de bloc)
    const paraLines = [];
    while (i < lines.length) {
      const curTrim = lines[i].trim();
      if (
        !curTrim ||
        curTrim.startsWith('```') ||
        curTrim.startsWith('### ') ||
        curTrim.startsWith('#### ') ||
        curTrim === '---' ||
        curTrim.startsWith('>') ||
        curTrim.startsWith('* ') ||
        /^\d+\.\s/.test(curTrim) ||
        /^!\[(.*?)\]\((.*?)\)$/.test(curTrim) ||
        /^\[\[(DIAGRAM:|APPS:|STEPS\])/.test(curTrim)
      ) {
        break;
      }
      paraLines.push(lines[i]);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'p', lines: paraLines });
    }
  }

  return blocks;
}

// =============================================================================
// CARTE DE PROMPT INTERACTIVE (INSTRUCTIONS + COPIE 1 CLIC + LIEN VERS L'OUTIL)
// =============================================================================

const PROMPT_CARD_CONFIG = {
  chatgpt_cadrage: {
    accent: 'emerald',
    badge: 'CHATGPT • CADRAGE INITIAL (1 SEULE FOIS)',
    title: 'Message de cadrage avec Exemplaire Officiel',
    steps: [
      'Cliquez sur « Copier »',
      'Ouvrez un nouveau fil ChatGPT',
      'Collez et envoyez'
    ],
    appId: 'chatgpt'
  },
  bd_consigne: {
    accent: 'emerald',
    badge: 'CHATGPT • CONSIGNE EN FRANÇAIS',
    title: 'Ce que vous envoyez à ChatGPT',
    steps: [
      'Cliquez sur « Copier »',
      'Collez dans le même fil ChatGPT',
      'Envoyez pour obtenir le Master Prompt'
    ],
    appId: 'chatgpt'
  },
  bd_master_prompt: {
    accent: 'blue',
    badge: 'GOOGLE GEMINI • IMAGE BD 1:1',
    title: 'Master Prompt BD — Prêt pour Google Gemini',
    steps: [
      'Cliquez sur « Copier »',
      'Ouvrez Google Gemini',
      'Collez et lancez la génération'
    ],
    appId: 'gemini'
  },
  gemini_cadrage: {
    accent: 'blue',
    badge: 'GOOGLE GEMINI • CADRAGE VIDÉO 9:16',
    title: 'Message de cadrage initial (1 seule fois)',
    steps: [
      'Cliquez sur « Copier »',
      'Ouvrez un nouveau fil Gemini',
      'Collez et envoyez avant la 1re photo'
    ],
    appId: 'gemini'
  },
  cadrage: {
    accent: 'blue',
    badge: 'GOOGLE GEMINI • CADRAGE VIDÉO 9:16',
    title: 'Message de cadrage initial (1 seule fois)',
    steps: [
      'Cliquez sur « Copier »',
      'Ouvrez un nouveau fil Gemini',
      'Collez et envoyez avant la 1re photo'
    ],
    appId: 'gemini'
  },
  video_image_prompt: {
    accent: 'blue',
    badge: 'GOOGLE GEMINI • IMAGE VERTICALE 9:16',
    title: 'Modèle pour créer votre image de départ (9:16)',
    steps: [
      'Cliquez sur « Copier »',
      'Ouvrez Google Gemini',
      'Collez et téléchargez votre image'
    ],
    appId: 'gemini'
  },
  video_consigne: {
    accent: 'blue',
    badge: 'GOOGLE GEMINI • À JOINDRE AVEC LA PHOTO',
    title: 'Consigne à envoyer avec votre photo 9:16',
    steps: [
      'Importez d’abord votre photo 9:16',
      'Cliquez sur « Copier »',
      'Collez ce message et envoyez'
    ],
    appId: 'gemini'
  },
  video_prompt: {
    accent: 'violet',
    badge: 'GOOGLE FLOW • CLIP VIDÉO 9:16',
    title: 'Prompt vidéo court — Prêt pour Google Flow',
    steps: [
      'Cliquez sur « Copier »',
      'Attachez votre photo sur Google Flow',
      'Collez en bas et cliquez sur ➔'
    ],
    appId: 'google-flow'
  },
  prompt: {
    accent: 'violet',
    badge: 'GOOGLE FLOW • CLIP VIDÉO 9:16',
    title: 'Prompt vidéo court — Prêt pour Google Flow',
    steps: [
      'Cliquez sur « Copier »',
      'Attachez votre photo sur Google Flow',
      'Collez en bas et cliquez sur ➔'
    ],
    appId: 'google-flow'
  }
};

function PromptCodeBlock({ lang = 'text', code = '' }) {
  const [copied, setCopied] = useState(false);
  const lineCount = code ? code.split('\n').length : 0;
  const isLongPrompt = lineCount > 9 || code.length > 560;
  const [expanded, setExpanded] = useState(!isLongPrompt);

  const meta = PROMPT_CARD_CONFIG[lang] || {
    accent: 'amber',
    badge: 'TEXTE PRÊT À COPIER',
    title: 'Prompt à copier',
    steps: ['Cliquez sur « Copier »', 'Collez dans votre outil IA'],
    appId: null
  };

  const targetApp = meta.appId ? APP_CATALOG[meta.appId] : null;

  const handleCopy = async () => {
    await copyToClipboard(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2600);
  };

  return (
    <div className={`art-code-block accent-${meta.accent}`}>
      <div className="art-code-header">
        <div className="art-code-title-group">
          <span className="art-code-badge">
            <Sparkles size={11} />
            {meta.badge}
          </span>
          <span className="art-code-lang">{meta.title}</span>
        </div>

        <button
          type="button"
          className={`art-copy-code-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          title="Copier tout le texte en un clic"
        >
          {copied ? (
            <>
              <Check size={13} className="copy-icon-success" />
              <span>Copié</span>
            </>
          ) : (
            <>
              <Copy size={13} className="copy-icon-double-square" />
              <span>Copier</span>
            </>
          )}
        </button>
      </div>

      {/* Mode d'emploi compact en 3 micro-étapes */}
      {meta.steps && meta.steps.length > 0 && (
        <div className="art-code-guide-strip">
          {meta.steps.map((step, sIdx) => (
            <span key={sIdx} className="art-code-guide-step">
              <span className="art-guide-num">{sIdx + 1}</span>
              <span>{step}</span>
            </span>
          ))}
        </div>
      )}

      {/* Contenu du prompt (aperçu repliable si long, mais la copie prend TOUJOURS 100%) */}
      <div className={`art-code-pre-wrap ${!expanded ? 'collapsed' : ''}`}>
        <pre><code>{code}</code></pre>
        {!expanded && <div className="art-code-fade-mask" aria-hidden="true" />}
      </div>

      {isLongPrompt && (
        <button
          type="button"
          className="art-code-expand-btn"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              <ChevronUp size={14} />
              <span>Réduire l’aperçu</span>
            </>
          ) : (
            <>
              <ChevronDown size={14} />
              <span>Voir tout le prompt ({lineCount} lignes — le bouton Copier copie déjà tout)</span>
            </>
          )}
        </button>
      )}

      {/* Barre d'actions compacte et professionnelle */}
      <div className="art-code-footer">
        <button
          type="button"
          className={`art-copy-big-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
        >
          {copied ? (
            <>
              <Check size={13} />
              <span>Copié en entier !</span>
            </>
          ) : (
            <>
              <Copy size={13} />
              <span>Copier le prompt</span>
            </>
          )}
        </button>

        {targetApp && (
          <a
            href={targetApp.url}
            target="_blank"
            rel="noopener noreferrer"
            className="art-open-app-btn"
          >
            <span>{targetApp.cta}</span>
            <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// COMPOSANT PRINCIPAL BOOKREADER
// =============================================================================

export function BookReader({
  book,
  isUnlocked,
  activeCode,
  onOpenCheckout,
  onOpenUnlockModal,
  onSelectBook,
  onBack,
  onClose
}) {
  const [currentPageIndex, setCurrentPageIndex] = useState(() => {
    try {
      const saved = sessionStorage.getItem(`mrben_reader_page_${book?.id}`);
      return saved !== null ? Math.max(0, parseInt(saved, 10)) : 0;
    } catch {
      return 0;
    }
  });
  const [themeMode, setThemeMode] = useState('paper'); // 'paper' | 'dark'
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth > 860;
    }
    return false;
  });
  const [zoomedImage, setZoomedImage] = useState(null);
  const [currentPrice, setCurrentPrice] = useState(() => storageService.getFormationPrice(book?.id) || book?.price || 2500);
  const [originalPrice, setOriginalPrice] = useState(() => storageService.getFormationOriginalPrice(book?.id) || book?.originalPrice || 5000);
  const [, setCurrentCountry] = useState(() => currencyService.getCurrentCountry());
  const mainStageRef = useRef(null);

  useEffect(() => {
    setCurrentPrice(storageService.getFormationPrice(book?.id) || book?.price || 2500);
    setOriginalPrice(storageService.getFormationOriginalPrice(book?.id) || book?.originalPrice || 5000);
    const handlePriceChange = () => {
      setCurrentPrice(storageService.getFormationPrice(book?.id) || book?.price || 2500);
      setOriginalPrice(storageService.getFormationOriginalPrice(book?.id) || book?.originalPrice || 5000);
    };
    const handleCurrencyChange = (e) => {
      setCurrentCountry(e.detail || currencyService.getCurrentCountry());
    };
    window.addEventListener('mrben_price_changed', handlePriceChange);
    window.addEventListener('mrben_currency_changed', handleCurrencyChange);
    window.addEventListener('storage', handlePriceChange);
    return () => {
      window.removeEventListener('mrben_price_changed', handlePriceChange);
      window.removeEventListener('mrben_currency_changed', handleCurrencyChange);
      window.removeEventListener('storage', handlePriceChange);
    };
  }, [book?.id, book?.price, book?.originalPrice]);

  // Fermer la lightbox ou le sommaire mobile avec la touche Echap
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (zoomedImage) {
          setZoomedImage(null);
        } else if (isSidebarOpen && window.innerWidth <= 860) {
          setIsSidebarOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen, zoomedImage]);

  // Aplatir toutes les pages du livre avec référence à leur chapitre
  const allPages = useMemo(() => {
    const list = [];
    if (!book || !book.chapters) return list;
    book.chapters.forEach((chap) => {
      if (!chap.pages) return;
      chap.pages.forEach((pg) => {
        list.push({
          ...pg,
          chapterTitle: chap.title,
          chapterNumber: chap.chapterNumber,
          isChapterLocked: !isUnlocked && (chap.locked || (book.freePreviewPages ? pg.pageNumber > book.freePreviewPages : false))
        });
      });
    });
    return list;
  }, [book, isUnlocked]);

  // Restaure la dernière page lue pour ce livre spécifique ou 0
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(`mrben_reader_page_${book?.id}`);
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        setCurrentPageIndex(isNaN(parsed) ? 0 : parsed);
      } else {
        setCurrentPageIndex(0);
      }
    } catch {
      setCurrentPageIndex(0);
    }
  }, [book?.id]);

  // Sauvegarde en continu la position de lecture
  useEffect(() => {
    if (book?.id) {
      try {
        sessionStorage.setItem(`mrben_reader_page_${book.id}`, currentPageIndex.toString());
      } catch {}
    }
  }, [book?.id, currentPageIndex]);

  useEffect(() => {
    if (mainStageRef.current) {
      mainStageRef.current.scrollTop = 0;
    }
    setZoomedImage(null);
  }, [currentPageIndex, book?.id]);

  const totalPages = allPages.length || 0;
  const safePageIndex = totalPages > 0 ? Math.min(Math.max(0, currentPageIndex), totalPages - 1) : 0;
  const currentPage = allPages[safePageIndex] || null;
  const isPageLocked = currentPage ? currentPage.isChapterLocked : false;
  const progressPercent = totalPages > 0 ? Math.round(((safePageIndex + 1) / totalPages) * 100) : 0;

  const parsedBlocks = useMemo(
    () => (currentPage && !isPageLocked ? parseContentBlocks(currentPage.content) : []),
    [currentPage, isPageLocked]
  );

  const hasInlineSteps = useMemo(
    () => parsedBlocks.some((b) => b.type === 'steps'),
    [parsedBlocks]
  );

  const hasInlineApps = useMemo(
    () => parsedBlocks.some((b) => b.type === 'apps'),
    [parsedBlocks]
  );

  const handleNextPage = () => {
    if (safePageIndex < totalPages - 1) {
      setCurrentPageIndex(safePageIndex + 1);
    }
  };

  const handlePrevPage = () => {
    if (safePageIndex > 0) {
      setCurrentPageIndex(safePageIndex - 1);
    }
  };

  const handleSelectLesson = (pageIndex) => {
    if (pageIndex !== -1) {
      setCurrentPageIndex(pageIndex);
      if (typeof window !== 'undefined' && window.innerWidth <= 860) {
        setIsSidebarOpen(false);
      }
    }
  };

  return (
    <div className={`book-reader-container theme-${themeMode}`}>

      {/* 1. Barre de navigation supérieure épurée + barre de progression */}
      <header className="reader-navbar">
        <div className="reader-nav-left">
          <button
            type="button"
            className="reader-back-action"
            onClick={onBack || onClose}
            title="Quitter la formation"
            aria-label="Quitter la formation"
          >
            <ChevronLeft size={18} />
            <span className="reader-nav-label">Quitter</span>
          </button>

          <button
            type="button"
            className={`reader-toggle-sidebar-btn ${isSidebarOpen ? 'active' : ''}`}
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            title={isSidebarOpen ? 'Fermer le sommaire' : 'Afficher le sommaire'}
            aria-label="Sommaire de la formation"
          >
            <List size={16} />
            <span className="reader-nav-label">Sommaire</span>
          </button>
        </div>

        <div className="reader-nav-center">
          <h2 className="reader-book-main-title">{book.title}</h2>
        </div>

        <div className="reader-nav-right">
          <button
            type="button"
            className="reader-theme-toggle"
            onClick={() => setThemeMode(themeMode === 'paper' ? 'dark' : 'paper')}
            title={themeMode === 'paper' ? 'Mode sombre' : 'Mode papier'}
            aria-label="Changer de thème"
          >
            {themeMode === 'paper' ? <Moon size={15} /> : <Sun size={15} />}
            <span className="reader-nav-label">{themeMode === 'paper' ? 'Sombre' : 'Papier'}</span>
          </button>

          <span className="reader-progress-tag" title={`Progression : ${progressPercent}%`}>
            {currentPage ? `${currentPage.pageNumber}/${totalPages}` : ''}
          </span>
        </div>

        {/* Fine barre dorée de progression de lecture */}
        <div className="reader-progress-strip" aria-hidden="true">
          <div className="reader-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </header>

      {/* Fond sombre transparent flouté sur mobile quand le sommaire est ouvert */}
      <div
        className={`reader-sidebar-backdrop ${isSidebarOpen ? 'active' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* 2. Espace de travail : Sommaire + Page de lecture */}
      <div className="reader-workspace">

        {/* Volet latéral (Desktop) ou Tiroir Coulissant (Mobile) */}
        <aside className={`reader-curriculum-sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
          <div className="curriculum-sidebar-header">
            <div className="curriculum-header-left">
              <BookOpen size={16} />
              <span>Programme de la formation</span>
            </div>
            <button
              type="button"
              className="curriculum-mobile-close-btn"
              onClick={() => setIsSidebarOpen(false)}
              title="Fermer le sommaire"
              aria-label="Fermer le sommaire"
            >
              <X size={18} />
            </button>
          </div>

          <div className="curriculum-chapters-list">
            {book.chapters.map((chap) => {
              const hasActivePage = chap.pages && chap.pages.some((p) => p.pageNumber === currentPage?.pageNumber);
              return (
                <div key={chap.id} className={`curriculum-chapter-group ${hasActivePage ? 'active-chapter' : ''}`}>
                  <div className="chapter-group-header">
                    <span className="chapter-num-badge">{chap.chapterNumber}</span>
                    <span className="chapter-group-title">{chap.title}</span>
                  </div>

                  <div className="chapter-lessons-list">
                    {chap.pages && chap.pages.map((pg) => {
                      const isSelected = currentPage && currentPage.pageNumber === pg.pageNumber;
                      const isLocked = !isUnlocked && (chap.locked || (book.freePreviewPages ? pg.pageNumber > book.freePreviewPages : false));
                      const pageIndexInAll = allPages.findIndex((p) => p.pageNumber === pg.pageNumber);

                      return (
                        <button
                          key={pg.pageNumber}
                          type="button"
                          className={`curriculum-lesson-row ${isSelected ? 'active-lesson' : ''} ${isLocked ? 'locked-lesson' : ''}`}
                          onClick={() => handleSelectLesson(pageIndexInAll)}
                        >
                          <span className="lesson-row-title">{pg.title}</span>
                          {isLocked && <Lock size={12} className="lesson-lock-icon" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Zone de lecture principale */}
        <main className="reader-main-stage" ref={mainStageRef}>
          <div className="reader-paper-page">

            {!currentPage ? (
              <div className="reader-empty-state">
                <BookOpen size={40} />
                <h3>Formation en cours de préparation</h3>
                <p>Le contenu officiel est en cours d'intégration avec Mr Ben.</p>
              </div>
            ) : isPageLocked ? (
              /* Écran de verrouillage paywall sobre */
              <div className="reader-locked-curtain">
                <div className="locked-icon-wrap">
                  <Lock size={32} />
                </div>
                <h3>Chapitre Réservé aux Membres</h3>
                <p>
                  Ce chapitre contient les leçons exclusives, les prompts complets et les captures pas-à-pas de Mr Ben.
                  Débloquez votre accès complet pour continuer votre formation.
                </p>
                <div className="locked-actions-box">
                  <button
                    type="button"
                    className="btn-unlock-gold"
                    onClick={() => onOpenCheckout({ ...book, price: currentPrice, originalPrice })}
                  >
                    <span>Débloquer la formation</span>
                    <span className="reader-btn-prices">
                      <span className="reader-btn-struck">{currencyService.formatPrice(originalPrice)}</span>
                      <span className="reader-btn-current">{currencyService.formatPrice(currentPrice)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-unlock-code"
                    onClick={onOpenUnlockModal}
                  >
                    J'ai un code d'accès
                  </button>
                </div>
              </div>
            ) : (
              /* Contenu pédagogique illustré, aéré et interactif */
              <div className="reader-article-body">
                {currentPage.heroImage ? (
                  <header className="article-hero-banner-container">
                    <img
                      src={currentPage.heroImage}
                      alt={currentPage.title}
                      className="article-hero-cover-img"
                    />
                    <div className="article-hero-overlay-scrim" aria-hidden="true" />
                    <div className="article-hero-text-overlay">
                      <h1 className="article-hero-main-title">{currentPage.title}</h1>
                    </div>
                  </header>
                ) : (
                  <header className="article-header">
                    <span className="article-chapter-breadcrumb">
                      {currentPage.chapterTitle}
                    </span>
                    <h1 className="article-main-title">{currentPage.title}</h1>
                  </header>
                )}

                <div className="article-content">
                  {parsedBlocks.map((block, bIdx) => {
                    switch (block.type) {
                      case 'h2':
                        return (
                          <h2
                            key={bIdx}
                            className="art-h2"
                            dangerouslySetInnerHTML={{ __html: formatInlineMarkdownSafe(block.text) }}
                          />
                        );
                      case 'h3':
                        return (
                          <h3
                            key={bIdx}
                            className="art-h3"
                            dangerouslySetInnerHTML={{ __html: formatInlineMarkdownSafe(block.text) }}
                          />
                        );
                      case 'hr':
                        return <hr key={bIdx} className="art-hr-divider" />;
                      case 'blockquote': {
                        const parsedHtml = block.lines
                          .map((l) => formatInlineMarkdownSafe(l))
                          .join('<br />');
                        return (
                          <blockquote key={bIdx} className="art-blockquote">
                            <div dangerouslySetInnerHTML={{ __html: parsedHtml }} />
                          </blockquote>
                        );
                      }
                      case 'image':
                        return (
                          <figure
                            key={bIdx}
                            className="art-figure art-figure-clickable"
                            onClick={() => setZoomedImage({ src: block.src, caption: block.alt })}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setZoomedImage({ src: block.src, caption: block.alt });
                              }
                            }}
                            title="Touchez pour agrandir l'image"
                          >
                            <div className="art-img-frame">
                              <img src={block.src} alt={block.alt} className="art-img" loading="lazy" />
                              <span className="art-img-zoom-hint">
                                <ZoomIn size={12} />
                                <span>Agrandir</span>
                              </span>
                            </div>
                            {block.alt && <figcaption className="art-figcaption">{block.alt}</figcaption>}
                          </figure>
                        );
                      case 'code':
                        return <PromptCodeBlock key={bIdx} lang={block.lang} code={block.code} />;
                      case 'diagram':
                        return (
                          <LessonDiagram
                            key={bIdx}
                            type={block.id}
                            onZoomImage={setZoomedImage}
                          />
                        );
                      case 'apps':
                        return (
                          <AppLauncherGrid
                            key={bIdx}
                            appIds={block.appIds}
                            title={block.title}
                          />
                        );
                      case 'steps':
                        return currentPage.visualSteps ? (
                          <VisualStepsList
                            key={bIdx}
                            steps={currentPage.visualSteps}
                            title={currentPage.visualStepsTitle}
                            onZoomImage={setZoomedImage}
                          />
                        ) : null;
                      case 'ul':
                        return (
                          <ul key={bIdx} className="art-ul">
                            {block.items.map((itemLines, iIdx) => (
                              <li
                                key={iIdx}
                                dangerouslySetInnerHTML={{
                                  __html: itemLines.map(formatInlineMarkdownSafe).join('<br />')
                                }}
                              />
                            ))}
                          </ul>
                        );
                      case 'ol':
                        return (
                          <ol key={bIdx} className="art-ol">
                            {block.items.map((itemLines, iIdx) => (
                              <li
                                key={iIdx}
                                dangerouslySetInnerHTML={{
                                  __html: itemLines.map(formatInlineMarkdownSafe).join('<br />')
                                }}
                              />
                            ))}
                          </ol>
                        );
                      case 'p': {
                        const segments = [];
                        block.lines.forEach((rawLine, idx) => {
                          const l = rawLine.trim();
                          if (!l) return;
                          const prevEndedWithBreak = idx > 0 && /  $/.test(block.lines[idx - 1]);
                          if (idx === 0) {
                            segments.push(formatInlineMarkdownSafe(l));
                          } else if (
                            prevEndedWithBreak ||
                            l.startsWith('👉') ||
                            l.startsWith('•') ||
                            l.startsWith('-') ||
                            l.startsWith('🟢') ||
                            l.startsWith('✅') ||
                            l.startsWith('❌')
                          ) {
                            segments.push('<br />' + formatInlineMarkdownSafe(l));
                          } else {
                            segments.push(' ' + formatInlineMarkdownSafe(l));
                          }
                        });
                        return (
                          <p
                            key={bIdx}
                            className="art-p"
                            dangerouslySetInnerHTML={{ __html: segments.join('') }}
                          />
                        );
                      }
                      default:
                        return null;
                    }
                  })}
                </div>

                {/* Fallback si visualSteps ou appCards ne sont pas placés en ligne */}
                {!hasInlineSteps && currentPage.visualSteps && currentPage.visualSteps.length > 0 && (
                  <VisualStepsList
                    steps={currentPage.visualSteps}
                    title={currentPage.visualStepsTitle}
                    onZoomImage={setZoomedImage}
                  />
                )}

                {!hasInlineApps && currentPage.appCards && currentPage.appCards.length > 0 && (
                  <AppLauncherGrid appIds={currentPage.appCards} />
                )}

                {/* Encadré d'action immédiate ("Votre action pratique") */}
                {currentPage.actionSummary && (
                  <div className="art-action-summary-card">
                    <div className="art-action-summary-head">
                      <Target size={14} />
                      <span>Mise en pratique</span>
                    </div>
                    <p
                      className="art-action-summary-text"
                      dangerouslySetInnerHTML={{ __html: formatInlineMarkdownSafe(currentPage.actionSummary) }}
                    />
                  </div>
                )}

                {/* Bouton épuré vers la formation complémentaire */}
                {currentPage.promoButton && (() => {
                  const target = BOOKS_DATA.find((b) => b.id === currentPage.promoButton.bookId);
                  const isTargetUnlocked = target ? storageService.isBookUnlocked(target.id) : false;

                  return (
                    <div className="art-promo-btn-container">
                      <button
                        type="button"
                        className={`art-promo-inline-btn ${isTargetUnlocked ? 'btn-unlocked-yellow' : 'btn-locked-red'}`}
                        onClick={() => {
                          if (isTargetUnlocked && onSelectBook && target) {
                            onSelectBook(target);
                          } else if (onOpenCheckout) {
                            onOpenCheckout(target || book);
                          }
                        }}
                      >
                        {isTargetUnlocked ? (
                          <CheckCircle2 size={16} />
                        ) : currentPage.promoButton.bookId === 'livre-bd-storytelling' ? (
                          <BookOpen size={16} />
                        ) : (
                          <Video size={16} />
                        )}
                        <span>
                          {isTargetUnlocked
                            ? '✓ Débloqué — Ouvrir maintenant'
                            : (currentPage.promoButton.text || 'Découvrir la Formation')}
                        </span>
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  );
                })()}

                {/* Galerie de captures pratiques (si présente) */}
                {currentPage.practiceScreenshots && currentPage.practiceScreenshots.length > 0 && (
                  <div className="art-screenshots-gallery">
                    <span className="art-gallery-title">Captures & Exemples en situation réelle :</span>
                    <div className="art-gallery-grid">
                      {currentPage.practiceScreenshots.map((item, sIdx) => (
                        <figure
                          key={sIdx}
                          className="art-screenshot-card art-figure-clickable"
                          onClick={() => setZoomedImage({ src: item.url, caption: item.caption })}
                        >
                          <img src={item.url} alt={item.caption || "Capture d'écran"} className="art-gallery-img" loading="lazy" />
                          {item.caption && <figcaption className="art-screenshot-caption">{item.caption}</figcaption>}
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {/* Encadré d'exemple sobre (si présent) */}
                {currentPage.exampleBox && (
                  <div className="art-example-card">
                    <span className="art-example-label">{currentPage.exampleBox.title}</span>
                    <p className="art-example-text">« {currentPage.exampleBox.text} »</p>
                  </div>
                )}

                {/* Checklist sobre (si présente) */}
                {currentPage.checklist && (
                  <div className="art-checklist-card">
                    <span className="art-checklist-title">✅ À vérifier avant de continuer :</span>
                    <ul className="art-checklist-items">
                      {currentPage.checklist.map((item, idx) => (
                        <li key={idx}>
                          <CheckCircle2 size={15} className="art-check-icon" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Astuce sobre */}
                {currentPage.tip && (
                  <div className="art-tip-callout">
                    <div className="art-tip-content">
                      <strong>💡 Conseil clé de Mr Ben :</strong> {currentPage.tip}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Pied de page et pagination */}
            <footer className="reader-page-bottom-nav">
              <button
                type="button"
                className="nav-page-btn prev"
                onClick={handlePrevPage}
                disabled={safePageIndex === 0}
                title="Page précédente"
              >
                <ChevronLeft size={16} />
                <span className="nav-btn-text-full">Page précédente</span>
                <span className="nav-btn-text-short">Précédent</span>
              </button>

              <button
                type="button"
                className="nav-page-btn-sommaire"
                onClick={() => setIsSidebarOpen(true)}
                title="Consulter le sommaire complet"
              >
                <List size={14} />
                <span>Sommaire</span>
              </button>

              <button
                type="button"
                className="nav-page-btn next"
                onClick={handleNextPage}
                disabled={safePageIndex >= totalPages - 1}
                title="Page suivante"
              >
                <span className="nav-btn-text-full">Page suivante</span>
                <span className="nav-btn-text-short">Suivant</span>
                <ChevronRight size={16} />
              </button>
            </footer>

          </div>
        </main>
      </div>

      {/* Lightbox plein écran pour zoomer toutes les captures et illustrations */}
      {zoomedImage && (
        <div
          className="reader-zoom-lightbox"
          onClick={() => setZoomedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Aperçu agrandi de l'image"
        >
          <button
            type="button"
            className="reader-zoom-close"
            onClick={() => setZoomedImage(null)}
            aria-label="Fermer l'aperçu"
          >
            <X size={22} />
          </button>
          <div className="reader-zoom-inner" onClick={(e) => e.stopPropagation()}>
            <img src={zoomedImage.src} alt={zoomedImage.caption || 'Image agrandie'} className="reader-zoom-img" />
            {zoomedImage.caption && (
              <p className="reader-zoom-caption">{zoomedImage.caption}</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default BookReader;
