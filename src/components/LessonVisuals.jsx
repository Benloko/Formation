import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Clock,
  ZoomIn,
  CheckCircle2,
  XCircle,
  Lock,
  Smartphone,
  Hash,
  Film,
  Wand2
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';
import './LessonVisuals.css';

function formatInlineStepSafe(text) {
  const escaped = String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const codeSpans = [];
  const withPlaceholders = escaped.replace(/`([^`]+)`/g, (_, inner) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code class="art-inline-code">${inner}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });
  return withPlaceholders
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || '');
}

// =============================================================================
// CATALOGUE DES APPLICATIONS CLIQUABLES (ICÔNE + RÔLE + LIEN OFFICIEL)
// =============================================================================

export const APP_CATALOG = {
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    tag: '100% Gratuit • Web & Mobile',
    role: 'L’Architecte : transforme vos idées en français en Master Prompts complets en anglais.',
    url: 'https://chatgpt.com/',
    cta: 'Ouvrir ChatGPT',
    accent: 'emerald',
    badgeText: 'GPT'
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    tag: '100% Gratuit • Compte Google',
    role: 'Le Peintre & Scénariste : génère vos images africaines (BD) et vos prompts vidéo courts (9:16).',
    url: 'https://gemini.google.com/',
    cta: 'Ouvrir Gemini',
    accent: 'blue',
    badgeText: '✦'
  },
  'google-flow': {
    id: 'google-flow',
    name: 'Google Flow (Veo 3.1)',
    tag: 'Gratuit • Navigateur Mobile',
    role: 'Anime vos photos en clips vidéo parlants verticaux 9:16 avec le modèle Veo 3.1 - Lite.',
    url: 'https://flow.google',
    cta: 'Ouvrir Google Flow',
    accent: 'violet',
    badgeText: 'FLOW'
  },
  'ajouter-texte': {
    id: 'ajouter-texte',
    name: 'Ajouter du texte (+T)',
    tag: 'Gratuit • Play Store Android',
    role: 'L’application simple et rapide pour placer vos bulles de BD, textes, logo et vignettes.',
    url: 'https://play.google.com/store/apps/details?id=com.nand.addtext',
    cta: 'Télécharger (+T)',
    accent: 'sky',
    badgeText: '+T'
  },
  pixellab: {
    id: 'pixellab',
    name: 'PixelLab',
    tag: 'Gratuit • Play Store Android',
    role: 'Excellente alternative avancée sur Android pour des textes et bulles sur mesure.',
    url: 'https://play.google.com/store/apps/details?id=com.imaginstudio.imagetools.pixellab',
    cta: 'Voir sur Play Store',
    accent: 'indigo',
    badgeText: 'Px'
  },
  'bulles-png': {
    id: 'bulles-png',
    name: 'Bulles PNG Transparentes',
    tag: 'Gratuit • Google Images',
    role: 'Des dizaines de formes de bulles BD/Manga gratuites à télécharger sans fond.',
    url: 'https://www.google.com/search?tbm=isch&q=bulle+de+dialogue+PNG+transparent',
    cta: 'Chercher des bulles',
    accent: 'amber',
    badgeText: '💬'
  },
  capcut: {
    id: 'capcut',
    name: 'CapCut',
    tag: 'Gratuit • Android & iPhone',
    role: 'L’application complète pour assembler vos clips vidéo, poser votre signature et exporter en 1080p.',
    url: 'https://play.google.com/store/apps/details?id=com.lemon.lvoverseas',
    cta: 'Ouvrir CapCut',
    accent: 'slate',
    badgeText: 'CC'
  },
  youcut: {
    id: 'youcut',
    name: 'YouCut',
    tag: 'Gratuit • Ultra-léger Android',
    role: 'Ultra-simple et rapide : assemblez vos clips en 2 minutes sans aucun menu compliqué.',
    url: 'https://play.google.com/store/apps/details?id=com.camerasideas.trimmer',
    cta: 'Télécharger YouCut',
    accent: 'rose',
    badgeText: 'YC'
  }
};

function AppBrandEmblem({ appId, badgeText }) {
  if (appId === 'chatgpt') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3a4.5 4.5 0 0 1 4.2 2.9 4.5 4.5 0 0 1 2.9 7.1 4.5 4.5 0 0 1-4.8 6.4A4.5 4.5 0 0 1 7.8 18.1a4.5 4.5 0 0 1-2.9-7.1 4.5 4.5 0 0 1 4.8-6.4A4.5 4.5 0 0 1 12 3Z" />
        <circle cx="12" cy="12" r="2.2" />
      </svg>
    );
  }
  if (appId === 'gemini') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
        <path d="M12 2C12.8 7.5 16.5 11.2 22 12C16.5 12.8 12.8 16.5 12 22C11.2 16.5 7.5 12.8 2 12C7.5 11.2 11.2 7.5 12 2Z" />
      </svg>
    );
  }
  if (appId === 'google-flow') {
    return <Film size={16} />;
  }
  if (appId === 'ajouter-texte') {
    return <span className="lv-emblem-text">+T</span>;
  }
  if (appId === 'capcut' || appId === 'youcut') {
    return <Wand2 size={15} />;
  }
  return <span className="lv-emblem-text">{badgeText}</span>;
}

export function AppLauncherGrid({ appIds = [], title = "Accès direct aux outils (cliquez pour ouvrir)" }) {
  const apps = appIds.map(id => APP_CATALOG[id]).filter(Boolean);
  if (apps.length === 0) return null;

  return (
    <div className="lv-apps-wrapper">
      <div className="lv-section-kicker">
        <Smartphone size={13} />
        <span>{title}</span>
      </div>
      <div className="lv-apps-grid">
        {apps.map((app) => (
          <a
            key={app.id}
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`lv-app-card accent-${app.accent}`}
          >
            <div className="lv-app-top">
              <div className={`lv-app-icon-box accent-${app.accent}`}>
                <AppBrandEmblem appId={app.id} badgeText={app.badgeText} />
              </div>
              <div className="lv-app-meta">
                <strong className="lv-app-name">{app.name}</strong>
                <span className="lv-app-tag">{app.tag}</span>
              </div>
            </div>
            <p className="lv-app-role">{app.role}</p>
            <span className="lv-app-cta">
              <span>{app.cta}</span>
              <ExternalLink size={11} />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// PARCOURS VISUEL ÉTAPE PAR ÉTAPE (POUR LES TUTORIELS CAPTURE PAR CAPTURE)
// =============================================================================

export function VisualStepsList({ steps = [], title = "Guide visuel pas à pas", onZoomImage }) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="lv-steps-container">
      {title && (
        <div className="lv-section-kicker">
          <Sparkles size={14} />
          <span>{title} ({steps.length} étapes)</span>
        </div>
      )}
      <div className="lv-steps-list">
        {steps.map((step, idx) => (
          <div key={idx} className="lv-step-card">
            <div className="lv-step-header">
              <span className="lv-step-pill">Étape {idx + 1}/{steps.length}</span>
              <h4 className="lv-step-title">{step.title}</h4>
            </div>

            <div className="lv-step-body">
              {step.image && (
                <div
                  className="lv-step-thumb-wrap"
                  onClick={() => onZoomImage && onZoomImage({ src: step.image, caption: `Étape ${idx + 1} : ${step.title}` })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && onZoomImage) {
                      e.preventDefault();
                      onZoomImage({ src: step.image, caption: `Étape ${idx + 1} : ${step.title}` });
                    }
                  }}
                  title="Touchez pour agrandir la capture"
                >
                  <img src={step.image} alt={step.title} className="lv-step-img" loading="lazy" />
                  <span className="lv-zoom-badge">
                    <ZoomIn size={12} />
                    <span>Agrandir</span>
                  </span>
                </div>
              )}

              <div className="lv-step-text">
                {step.badges && step.badges.length > 0 && (
                  <div className="lv-step-badges">
                    {step.badges.map((b, bIdx) => (
                      <span key={bIdx} className="lv-mini-setting-chip">{b}</span>
                    ))}
                  </div>
                )}
                <p
                  className="lv-step-desc"
                  dangerouslySetInnerHTML={{ __html: formatInlineStepSafe(step.desc) }}
                />
                {step.hint && (
                  <div
                    className="lv-step-hint"
                    dangerouslySetInnerHTML={{ __html: `💡 ${formatInlineStepSafe(step.hint)}` }}
                  />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// SCHÉMAS, GRAPHIQUES & INFOGRAPHIES PÉDAGOGIQUES SUR MESURE
// =============================================================================

function CopyMiniBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    await copyToClipboard(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" className="lv-mini-copy-btn" onClick={onCopy}>
      {copied ? <Check size={12} className="lv-green" /> : <Copy size={12} />}
      <span>{copied ? 'Copié !' : 'Copier'}</span>
    </button>
  );
}

export function LessonDiagram({ type, onZoomImage }) {
  if (!type) return null;

  const zoom = (src, caption) => {
    if (onZoomImage) onZoomImage({ src, caption });
  };

  switch (type) {
    // 1. LIVRE 1 - PAGE 1 : Vue d'ensemble du parcours BD en 4 étapes
    case 'bd-roadmap':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🗺️ Résumé visuel du parcours en 4 étapes</div>
          <div className="lv-pipeline-grid four-cols">
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">1</span>
              <span className="lv-pipe-emoji">💡</span>
              <strong>Scénario</strong>
              <small>Idée forte + suspense</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">2</span>
              <span className="lv-pipe-emoji">🤖</span>
              <strong>ChatGPT</strong>
              <small>Rédige le Master Prompt</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">3</span>
              <span className="lv-pipe-emoji">🎨</span>
              <strong>Gemini</strong>
              <small>Génère vos images 1:1</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">4</span>
              <span className="lv-pipe-emoji">💬</span>
              <strong>Bulles & Post</strong>
              <small>Dialogues + publication</small>
            </div>
          </div>

          <div className="lv-result-preview-bar">
            <img
              src="/images/formation/bd-scene-2-espoir.jpg"
              alt="Exemple de planche BD terminée"
              className="lv-result-thumb"
              onClick={() => zoom('/images/formation/bd-scene-2-espoir.jpg', 'Exemple concret de planche BD que vous saurez produire depuis votre smartphone')}
            />
            <div className="lv-result-text">
              <span className="lv-result-tag">🎯 RÉSULTAT VISÉ</span>
              <strong>Voici le niveau de rendu que vous allez atteindre</strong>
              <p>Des planches propres, cohérentes, avec des dialogues numérotés <code>1-</code> et <code>2-</code> — conçues entièrement depuis votre smartphone.</p>
            </div>
          </div>
        </div>
      );

    // 2. LIVRE 1 - PAGE 2 : Formule d'une histoire captivante
    case 'story-formula':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🧪 La formule magique d’une bonne histoire</div>
          <div className="lv-equation-row">
            <div className="lv-eq-box">
              <span>👤</span>
              <strong>1 Héros attachant</strong>
              <small>Quelqu’un de vrai (étudiant, maman, voisin…)</small>
            </div>
            <span className="lv-eq-op">+</span>
            <div className="lv-eq-box">
              <span>🔥</span>
              <strong>1 Secret / Désir</strong>
              <small>Un problème urgent ou une attente</small>
            </div>
            <span className="lv-eq-op">+</span>
            <div className="lv-eq-box">
              <span>⚡</span>
              <strong>1 Imprévu</strong>
              <small>Un coup de fil, une visite tardive, une lettre</small>
            </div>
          </div>

          <div className="lv-themes-strip">
            <span className="lv-theme-chip">🏠 Secrets de famille</span>
            <span className="lv-theme-chip">🚪 Histoires de voisinage</span>
            <span className="lv-theme-chip">💔 Amours difficiles</span>
            <span className="lv-theme-chip">⚖️ Dilemmes du quotidien</span>
          </div>
        </div>
      );

    // 3. LIVRE 1 - PAGE 3 : Les 3 piliers d'une planche qui frappe l'œil
    case 'three-pillars':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🏛️ Exemple concret : les 3 piliers réunis sur 1 seule image</div>
          <div className="lv-split-visual">
            <div
              className="lv-clickable-photo-box"
              onClick={() => zoom('/images/formation/scene-1-la-porte.jpg', 'Exemple réunissant les 3 piliers : ambiance nocturne pluvieuse, regards choqués et enveloppe mystérieuse')}
            >
              <img src="/images/formation/scene-1-la-porte.jpg" alt="Exemple des 3 piliers visuels" className="lv-square-img" />
              <span className="lv-zoom-badge"><ZoomIn size={12} /> Agrandir</span>
            </div>
            <div className="lv-pillars-stack">
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">1</span>
                <div>
                  <strong>Le Décor & la Lumière</strong>
                  <p>Pluie dehors, ampoule chaude dedans → on sent immédiatement la tension nocturne.</p>
                </div>
              </div>
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">2</span>
                <div>
                  <strong>La Vérité des Regards</strong>
                  <p>Yeux écarquillés, larmes, posture surprise → l’émotion se lit sans même avoir de texte.</p>
                </div>
              </div>
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">3</span>
                <div>
                  <strong>La Question en Suspens</strong>
                  <p>Que contient cette enveloppe jaune qu’elle serre contre elle ? Le lecteur veut la suite !</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    // 4. LIVRE 1 - PAGE 4 : Frise illustrée du Ralenti Narratif (3 scènes réelles!)
    case 'slow-motion-timeline':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🎞️ Exemple visuel : 5 minutes de discussion = 3 épisodes complets</div>
          <div className="lv-storyboard-3">
            <div className="lv-story-frame">
              <span className="lv-ep-badge">Épisode 1</span>
              <div
                className="lv-clickable-photo-box"
                onClick={() => zoom('/images/formation/scene-1-la-porte.jpg', 'Épisode 1 : Elle frappe tard sous la pluie avec une enveloppe mystérieuse')}
              >
                <img src="/images/formation/scene-1-la-porte.jpg" alt="Épisode 1 - La porte" />
                <span className="lv-zoom-badge"><ZoomIn size={11} /></span>
              </div>
              <strong>L’Arrivée Surprise</strong>
              <p>On ne révèle rien : juste la peur dans son regard et l’enveloppe fermée.</p>
            </div>

            <div className="lv-story-frame">
              <span className="lv-ep-badge">Épisode 2</span>
              <div
                className="lv-clickable-photo-box"
                onClick={() => zoom('/images/formation/scene-2-la-remise.jpg', 'Épisode 2 : Elle lui remet la lettre avec hésitation')}
              >
                <img src="/images/formation/scene-2-la-remise.jpg" alt="Épisode 2 - La remise" />
                <span className="lv-zoom-badge"><ZoomIn size={11} /></span>
              </div>
              <strong>La Remise de l’Indice</strong>
              <p>La tension monte doucement : elle lui tend enfin la lettre en tremblant.</p>
            </div>

            <div className="lv-story-frame">
              <span className="lv-ep-badge gold">Épisode 3 • Choc</span>
              <div
                className="lv-clickable-photo-box"
                onClick={() => zoom('/images/formation/scene-3-la-revelation.jpg', 'Épisode 3 : Il lit la lettre, sous le choc — suspense maximal !')}
              >
                <img src="/images/formation/scene-3-la-revelation.jpg" alt="Épisode 3 - La révélation" />
                <span className="lv-zoom-badge"><ZoomIn size={11} /></span>
              </div>
              <strong>Le Choc (Cliffhanger)</strong>
              <p>Il découvre le contenu, figé… mais le lecteur ne saura le secret qu’à l’épisode 4 !</p>
            </div>
          </div>
        </div>
      );

    // 5. LIVRE 1 - PAGE 5 : Modèles de questions Cliffhanger prêts à copier
    case 'cliffhanger-types': {
      const examples = [
        {
          tag: '⚖️ Dilemme Moral',
          text: "Si vous étiez à sa place, auriez-vous ouvert la porte à cette heure-là ? Donnez votre avis sincère en commentaire 👇"
        },
        {
          tag: '🕵️ Théorie / Intuition',
          text: "D'après vous, que cache vraiment cette lettre ? Les meilleures théories en commentaire ! 🔥"
        },
        {
          tag: '⏰ Rendez-vous Programmé',
          text: "La suite arrive demain à 20h pile ! Abonnez-vous et commentez « SUITE » pour ne rien rater 👀"
        }
      ];
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">💬 3 modèles de légendes prêtes à copier sous vos posts</div>
          <div className="lv-caption-cards">
            {examples.map((ex, idx) => (
              <div key={idx} className="lv-caption-item">
                <div className="lv-caption-top">
                  <span className="lv-caption-tag">{ex.tag}</span>
                  <CopyMiniBtn text={ex.text} />
                </div>
                <p>« {ex.text} »</p>
              </div>
            ))}
          </div>
          <div className="lv-algo-bar">
            <Clock size={15} />
            <span><strong>Règle des 15 minutes :</strong> répondez aux premiers commentaires juste après avoir publié → l’algorithme montre votre post à 10× plus de monde !</span>
          </div>
        </div>
      );
    }

    // 6. LIVRE 1 - PAGE 6 : Duo ChatGPT -> Gemini + Comparaison Visuelle Avant / Après
    case 'ai-duo-flow':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">⚙️ Comment fonctionnent ChatGPT et Gemini ensemble</div>
          <div className="lv-duo-flow-row">
            <div className="lv-duo-box emerald">
              <span className="lv-duo-step">ÉTAPE A • L’ARCHITECTE</span>
              <strong>ChatGPT</strong>
              <p>Vous écrivez votre idée simple <strong>en français</strong> → il rédige le Master Prompt <strong>en anglais</strong>.</p>
            </div>
            <div className="lv-duo-arrow">
              <Copy size={13} />
              <span>Copier</span>
              <ArrowRight size={15} />
            </div>
            <div className="lv-duo-box blue">
              <span className="lv-duo-step">ÉTAPE B • LE PEINTRE</span>
              <strong>Google Gemini</strong>
              <p>Vous <strong>collez</strong> le Master Prompt → Gemini génère l’image finale de qualité cinéma !</p>
            </div>
          </div>

          <div className="lv-compare-title">👀 Différence visuelle : prompt court de 2 lignes vs Master Prompt structuré</div>
          <div className="lv-compare-grid">
            <div className="lv-compare-card bad">
              <div className="lv-compare-head bad">
                <XCircle size={14} />
                <span>Prompt court (2 lignes)</span>
              </div>
              <div
                className="lv-clickable-photo-box"
                onClick={() => zoom('/images/formation/prompt-court-plat.jpg', 'Résultat plat et figé obtenu avec un prompt trop court de 2 lignes')}
              >
                <img src="/images/formation/prompt-court-plat.jpg" alt="Mauvais résultat prompt court" />
                <span className="lv-zoom-badge"><ZoomIn size={10} /></span>
              </div>
              <p>Visages figés comme des mannequins, lumière plate, décor vide, aucune émotion.</p>
            </div>

            <div className="lv-compare-card good">
              <div className="lv-compare-head good">
                <CheckCircle2 size={14} />
                <span>Master Prompt structuré</span>
              </div>
              <div
                className="lv-clickable-photo-box"
                onClick={() => zoom('/images/formation/ariel-voisine-scene-1.jpg', 'Résultat cinématographique obtenu sur Gemini avec le Master Prompt complet')}
              >
                <img src="/images/formation/ariel-voisine-scene-1.jpg" alt="Résultat magnifique Master Prompt" />
                <span className="lv-zoom-badge"><ZoomIn size={10} /></span>
              </div>
              <p>Lumière chaude nocturne, visages expressifs, décor réaliste d’Abomey-Calavi, rendu cinéma.</p>
            </div>
          </div>
        </div>
      );

    // 7. LIVRE 1 - PAGE 7 : ADN Visuel Verrouillé
    case 'dna-lock':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🧬 Le secret des mêmes visages : l’ADN Visuel Verrouillé</div>
          <div className="lv-dna-grid">
            <div className="lv-dna-card">
              <div className="lv-dna-head">
                <Lock size={13} />
                <strong>ADN d’Ariel (Verrouillé)</strong>
              </div>
              <ul>
                <li><strong>Âge & visage :</strong> 21 ans, traits fins, yeux légèrement verts</li>
                <li><strong>Coiffure :</strong> coupe courte noire bien soignée</li>
                <li><strong>Tenue :</strong> short blanc simple et propre</li>
              </ul>
            </div>

            <div className="lv-dna-card purple">
              <div className="lv-dna-head">
                <Lock size={13} />
                <strong>ADN de la Voisine (Verrouillé)</strong>
              </div>
              <ul>
                <li><strong>Visage :</strong> teint bronzé, petit piercing au nez</li>
                <li><strong>Coiffure signature :</strong> très longues tresses bleues</li>
                <li><strong>Tenue :</strong> débardeur blanc + mini-jupe noire + chaînes de cheville</li>
              </ul>
            </div>
          </div>
          <div className="lv-algo-bar">
            <Sparkles size={14} />
            <span><strong>Règle d’or :</strong> conservez <strong>une seule discussion ChatGPT</strong> pour toute votre série. Ne créez pas un nouveau chat entre l’épisode 1 et l’épisode 2.</span>
          </div>
        </div>
      );

    // 8. LIVRE 1 - PAGE 9 : Bonnes vs Mauvaises Bulles + Galerie Planches Finies
    case 'bubble-rules':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">💬 Bien placer ses bulles : ce qu’il faut faire vs éviter</div>
          <div className="lv-compare-grid">
            <div className="lv-compare-card bad">
              <div className="lv-compare-head bad">
                <XCircle size={15} />
                <span>À ÉVITER</span>
              </div>
              <div className="lv-bubble-demo-box">
                <img src="/images/formation/ariel-voisine-scene-1.jpg" alt="Exemple mauvaise bulle" />
                <div className="lv-demo-bubble demo-bad">
                  Bonjour Ariel je suis venue te parler parce que tout à l'heure j'ai entendu un bruit bizarre dans la cour...
                </div>
              </div>
              <p>Texte trop long + bulle posée sur le visage → on ne voit plus les expressions !</p>
            </div>

            <div className="lv-compare-card good">
              <div className="lv-compare-head good">
                <CheckCircle2 size={15} />
                <span>LA BONNE MÉTHODE</span>
              </div>
              <div className="lv-bubble-demo-box">
                <img src="/images/formation/ariel-voisine-scene-1.jpg" alt="Exemple bonne bulle" />
                <div className="lv-demo-bubble demo-good-1">1- Ariel, ouvre vite ! 😰</div>
                <div className="lv-demo-bubble demo-good-2">2- Que se passe-t-il ?</div>
              </div>
              <p>Bulles compactes, placées au-dessus, numérotées <code>1-</code> et <code>2-</code> pour guider la lecture !</p>
            </div>
          </div>

          <div className="lv-compare-title">✨ Exemples réels de planches BD terminées (touchez pour agrandir) :</div>
          <div className="lv-bd-gallery-3">
            {[
              { src: '/images/formation/bd-scene-1-pleurs.jpg', label: 'Planche 1 : Émotion & numérotation 1- / 2-' },
              { src: '/images/formation/bd-scene-2-espoir.jpg', label: 'Planche 2 : Bulles aérées au-dessus des têtes' },
              { src: '/images/formation/bd-scene-3-action.jpg', label: 'Planche 3 : Lecture claire en 2 secondes' }
            ].map((item, i) => (
              <div
                key={i}
                className="lv-clickable-photo-box lv-bd-gallery-card"
                onClick={() => zoom(item.src, item.label)}
              >
                <img src={item.src} alt={item.label} className="lv-bd-gallery-img" loading="lazy" />
                <span className="lv-zoom-badge"><ZoomIn size={10} /></span>
              </div>
            ))}
          </div>
        </div>
      );

    // 9. LIVRE 1 - PAGE 11 : Planning Quotidien BD
    case 'bd-schedule':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">📅 Votre planning gagnant de publication quotidienne</div>
          <div className="lv-schedule-grid">
            <div className="lv-sched-slot">
              <span className="lv-sched-time">☀️ 12h00 – 13h00</span>
              <strong>Post n°1 • Pause de midi</strong>
              <p>Un épisode de votre feuilleton BD ou une publication d’animation (dilemme / devinette).</p>
            </div>
            <div className="lv-sched-slot gold">
              <span className="lv-sched-time">🌙 18h00 – 21h00</span>
              <strong>Post n°2 • Grand Pic du Soir</strong>
              <p>L’épisode principal du jour avec un fort cliffhanger + question en commentaire.</p>
            </div>
          </div>
          <div className="lv-metrics-strip">
            <div className="lv-metric-pill"><strong>2 à 4</strong><span>posts / jour</span></div>
            <div className="lv-metric-pill"><strong>7j / 7</strong><span>constance</span></div>
            <div className="lv-metric-pill"><strong>30 min</strong><span>réponses directes</span></div>
          </div>
        </div>
      );

    // 10. LIVRE 2 - PAGE 1 : Parcours Vidéo IA en 4 étapes + aperçu smartphone
    case 'video-roadmap':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🎬 Résumé visuel : comment naît votre vidéo virale IA en 4 étapes</div>
          <div className="lv-pipeline-grid four-cols">
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">1</span>
              <span className="lv-pipe-emoji">🖼️</span>
              <strong>Image 9:16</strong>
              <small>Une image verticale nette</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">2</span>
              <span className="lv-pipe-emoji">✨</span>
              <strong>Gemini</strong>
              <small>Rédige le prompt vidéo</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">3</span>
              <span className="lv-pipe-emoji">🎥</span>
              <strong>Google Flow</strong>
              <small>Génère le clip parlant 8s</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">4</span>
              <span className="lv-pipe-emoji">📱</span>
              <strong>CapCut / YouCut</strong>
              <small>Assemble + logo + 1080p</small>
            </div>
          </div>

          <div className="lv-result-preview-bar">
            <img
              src="/images/formation/video-story-preview.jpg"
              alt="Aperçu feuilleton vidéo 9:16"
              className="lv-result-thumb portrait"
              onClick={() => zoom('/images/formation/video-story-preview.jpg', 'Exemple de format vidéo vertical 9:16 conçu pour TikTok, Facebook Reels et YouTube Shorts')}
            />
            <div className="lv-result-text">
              <span className="lv-result-tag sky">🎯 FORMAT PLEIN ÉCRAN 9:16</span>
              <strong>Zéro micro, zéro studio, 100 % sur smartphone</strong>
              <p>L’intelligence artificielle génère à la fois le <strong>mouvement des personnages</strong> et leurs <strong>voix parlées en français</strong> directement depuis vos images.</p>
            </div>
          </div>
        </div>
      );

    // 11. LIVRE 2 - PAGE 2 : Rappel visuel Format 1:1 vs 9:16
    case 'video-916-prep':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">📐 Le bon format d’image avant de commencer</div>
          <div className="lv-ratio-compare">
            <div className="lv-ratio-item bad">
              <div className="lv-ratio-frame square">1:1</div>
              <strong>Carré (BD Facebook)</strong>
              <small>Laisse des bandes noires sur TikTok / Reels ❌</small>
            </div>
            <div className="lv-ratio-item good">
              <div className="lv-ratio-frame vertical">9:16</div>
              <strong>Vertical Plein Écran</strong>
              <small>Obligatoire pour TikTok, Reels & Shorts ✅</small>
            </div>
          </div>
        </div>
      );

    // 12. LIVRE 2 - PAGE 3 : Photo en premier + Jauge 6s vs 8s
    case 'photo-first-rule':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">📸 Schéma récapitulatif : photo en premier + dosage des paroles</div>
          <div className="lv-split-visual">
            <div
              className="lv-clickable-photo-box lv-portrait-box"
              onClick={() => zoom('/images/formation/scene-video-koffi-amina.jpg', 'Image 9:16 de départ : Amina (robe wax jaune/verte + dossier rouge) face à Koffi (costume noir)')}
            >
              <img src="/images/formation/scene-video-koffi-amina.jpg" alt="Koffi et Amina format 9:16" className="lv-portrait-img" />
              <span className="lv-zoom-badge"><ZoomIn size={10} /> Agrandir</span>
            </div>
            <div className="lv-pillars-stack">
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">1</span>
                <div>
                  <strong>Vous envoyez d’abord l’image</strong>
                  <p>Gemini identifie <strong>la robe jaune d’Amina</strong> et <strong>le costume noir de Koffi</strong>.</p>
                </div>
              </div>
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">2</span>
                <div>
                  <strong>Gemini relie chaque voix à sa tenue</strong>
                  <p>Il précise en anglais : <em>« the woman in the yellow wax dress speaks… »</em>.</p>
                </div>
              </div>
              <div className="lv-pillar-item">
                <span className="lv-pillar-num">3</span>
                <div>
                  <strong>Zéro inversion de lèvres sur Google Flow</strong>
                  <p>C’est bien Amina qui parle, pendant que Koffi reste figé et silencieux.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lv-compare-title">⏱️ Jauge Durée du Clip vs Longueur des Paroles :</div>
          <div className="lv-gauge-stack">
            <div className="lv-gauge-row good">
              <div className="lv-gauge-meta">
                <strong>Clip de 6 secondes</strong>
                <span className="lv-gauge-badge ok">✅ 4 à 6 mots max (1 courte réplique)</span>
              </div>
              <div className="lv-gauge-track"><div className="lv-gauge-fill ok" style={{ width: '55%' }} /></div>
            </div>
            <div className="lv-gauge-row good">
              <div className="lv-gauge-meta">
                <strong>Clip de 8 secondes (Veo 3.1 Lite)</strong>
                <span className="lv-gauge-badge ok">✅ 10 à 12 mots max (1 à 2 courtes répliques)</span>
              </div>
              <div className="lv-gauge-track"><div className="lv-gauge-fill ok" style={{ width: '82%' }} /></div>
            </div>
            <div className="lv-gauge-row bad">
              <div className="lv-gauge-meta">
                <strong>Trop de paroles (15+ mots)</strong>
                <span className="lv-gauge-badge err">❌ Voix accélérée & phrase coupée net avant la fin</span>
              </div>
              <div className="lv-gauge-track"><div className="lv-gauge-fill err" style={{ width: '100%' }} /></div>
            </div>
          </div>
        </div>
      );

    // 13. LIVRE 2 - PAGE 4 : Astuce Crédits Illimités + Illustration Montage Mobile
    case 'credits-trick':
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">♾️ Synthèse visuelle : crédits gratuits illimités & montage mobile</div>
          <div className="lv-pipeline-grid three-cols">
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">1</span>
              <span className="lv-pipe-emoji">🔋</span>
              <strong>Compte Google #1</strong>
              <small>Générez vos clips (10 crédits / clip de 8s) jusqu’à 0.</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">2</span>
              <span className="lv-pipe-emoji">🔄</span>
              <strong>Déconnexion rapide</strong>
              <small>Photo de profil en haut à droite → Déconnexion.</small>
            </div>
            <div className="lv-pipe-step">
              <span className="lv-pipe-num">3</span>
              <span className="lv-pipe-emoji">⚡</span>
              <strong>Compte Google #2</strong>
              <small>Nouveau pack de crédits gratuits prêt aussitôt.</small>
            </div>
          </div>

          <div className="lv-result-preview-bar" style={{ marginTop: '0.55rem' }}>
            <img
              src="/images/formation/montage-capcut-mobile.jpg"
              alt="Assemblage des clips vidéo sur smartphone"
              className="lv-result-thumb wide"
              onClick={() => zoom('/images/formation/montage-capcut-mobile.jpg', 'Assemblage chronologique de vos clips MP4 sur CapCut ou YouCut directement sur smartphone')}
            />
            <div className="lv-result-text">
              <span className="lv-result-tag sky">🎞️ ASSEMBLAGE SUR SMARTPHONE</span>
              <strong>3 clips de 8s assemblés = 1 épisode viral de 24s</strong>
              <p>Alignez vos fichiers MP4 dans <strong>CapCut</strong> ou <strong>YouCut</strong>, ajoutez votre signature <code>@VotreChaine</code> en haut et exportez en <code>9:16 — 1080p</code>.</p>
            </div>
          </div>
        </div>
      );

    // 14. LIVRE 2 - PAGE 5 : Kit Croissance Vidéo (Créneaux d'Or + Hashtags + 3s/15m)
    case 'video-growth-kit': {
      const hashtagTemplate = "#NomDeVotreChaine #HistoireVraie #Suspense #AnimationIA #PourToi";
      return (
        <div className="lv-diagram-card">
          <div className="lv-diagram-title">🚀 Tableau de bord viral : Horaires, Hashtags & Formats</div>

          <div className="lv-schedule-grid">
            <div className="lv-sched-slot">
              <span className="lv-sched-time">☀️ 08h00 – 13h00</span>
              <strong>Créneau Journée</strong>
              <p>Réveil, trajets et pause midi : l’algorithme teste votre vidéo toute la journée jusqu’au soir.</p>
            </div>
            <div className="lv-sched-slot gold">
              <span className="lv-sched-time">🌙 20h00 – 22h00</span>
              <strong>Grand Pic du Soir</strong>
              <p>Public posé à la maison : pic maximal de commentaires, partages et abonnements.</p>
            </div>
          </div>

          <div className="lv-hashtag-box">
            <div className="lv-caption-top">
              <span className="lv-caption-tag"><Hash size={12} /> Formule exacte : 4 à 5 hashtags ciblés (jamais 20)</span>
              <CopyMiniBtn text={hashtagTemplate} />
            </div>
            <div className="lv-hashtag-pills">
              <span className="lv-hpill c1">1. Signature <em>#VotreChaine</em></span>
              <span className="lv-hpill c2">2. Émotion <em>#HistoireVraie #Suspense</em></span>
              <span className="lv-hpill c3">3. Niche IA <em>#AnimationIA</em></span>
              <span className="lv-hpill c4">4. Découverte <em>#PourToi</em></span>
            </div>
          </div>

          <div className="lv-metrics-strip">
            <div className="lv-metric-pill"><strong>1+ / jour</strong><span>minimum vital</span></div>
            <div className="lv-metric-pill"><strong>3 sec</strong><span>accroche choc</span></div>
            <div className="lv-metric-pill"><strong>15 min</strong><span>réponses live</span></div>
          </div>

          <div className="lv-schedule-grid" style={{ marginTop: '0.5rem' }}>
            <div className="lv-sched-slot compact">
              <span className="lv-sched-time">🎭 20 à 45 sec</span>
              <strong>Épisode Feuilleton</strong>
              <p>Histoire intense + fin sur un cliffhanger qui incite à s’abonner pour la suite.</p>
            </div>
            <div className="lv-sched-slot compact">
              <span className="lv-sched-time">⚡ 10 à 15 sec</span>
              <strong>Pépite Courte</strong>
              <p>Action vive ou réplique forte pour déclencher un maximum de commentaires.</p>
            </div>
          </div>
        </div>
      );
    }

    default:
      return null;
  }
}
