// Données officielles des formations interactives de Mr Ben

export const BOOKS_DATA = [
  {
    id: "livre-bd-storytelling",
    type: "bd",
    title: "L'Art du Storytelling & Bandes Dessinées avec l'IA",
    subtitle: "La méthode complète de Mr Ben pour créer des histoires captivantes",
    coverTag: "FORMATION 1",
    price: 2500,
    originalPrice: 5000,
    currency: "FCFA",
    badge: "Best-seller",
    description: "Apprenez pas à pas la méthode de Mr Ben pour concevoir des bandes dessinées captivantes et des histoires virales sur les réseaux sociaux.",
    freePreviewPages: 1, // Page 1 en lecture libre pour découvrir le résumé et la méthode
    chapters: [
      {
        id: "ch1",
        chapterNumber: 1,
        title: "Étape 1 : Le Scénario & Le Suspense",
        locked: false,
        pages: [
          {
            pageNumber: 1,
            title: "Vue d'ensemble : Ce que résume cette formation",
            heroImage: "/images/formation/lessons/bd_etape1_vue_ensemble.jpg",
            type: "intro",
            content: `### Bienvenue dans la méthode complète de Mr Ben

Aujourd'hui, des millions de personnes parcourent chaque soir leur fil d'actualité sur Facebook, TikTok ou Instagram. Une simple jolie image attire le regard deux secondes, puis disparaît aussitôt dans l'oubli.

Ce qui fait toute la différence — ce qui bâtit une véritable communauté de milliers d'abonnés fidèles qui attendent impatiemment votre publication du soir — c'est **l'art de raconter un feuilleton visuel**, épisode après épisode, avec des personnages reconnaissables, des émotions sincères et un suspense bien dosé.

Dans cette formation, nous n'allons pas simplement vous apprendre à taper quelques mots dans une intelligence artificielle. Je vais vous transmettre **ma méthode complète de A à Z**, exactement telle que je l'applique au quotidien, afin que vous puissiez imaginer vos propres histoires, générer des visuels d'une qualité remarquable et les transformer en véritables bandes dessinées professionnelles depuis votre téléphone.

---

#### Ce que vous allez découvrir et mettre en pratique

Cette formation a été pensée comme un livre pratique progressif, divisé en **4 grandes étapes complémentaires**. Vous n'avez rien à deviner : chaque étape s'appuie sur la précédente et vous trouverez à l'intérieur des **modèles de prompts complets prêts à copier**, des **captures d'écran réelles** et un **cas pratique intégral** :

* **Étape 1 : Le Scénario & Le Suspense (Pages 2 à 5)**
  Vous apprendrez comment trouver des idées d'histoires inspirées de la vie réelle qui touchent immédiatement votre public, quels sont les 3 piliers visuels d'une planche réussie, comment utiliser le *ralenti narratif* pour tenir sur 50 à 100 épisodes, et comment écrire des questions *cliffhangers* qui déclenchent des centaines de commentaires.

* **Étape 2 : Le Duo ChatGPT & Google Gemini + Cohérence des Personnages (Pages 6 à 8)**
  Vous découvrirez pourquoi il faut séparer l'outil qui rédige (ChatGPT) de l'outil qui crée l'image (Google Gemini). Je vous fournis mon **message de cadrage officiel** ainsi que mon **Master Prompt de référence** pour verrouiller l'ADN visuel de vos héros. Nous suivrons ensuite un **cas pratique complet en 3 scènes enchaînées** (*Ariel et sa voisine à Abomey-Calavi*) pour vous montrer concrètement comment garder exactement les mêmes visages d'un épisode à l'autre.

* **Étape 3 : L'Incrustation des Textes & Bulles de Dialogue (Pages 9 à 10)**
  Une image sans texte reste muette. Vous apprendrez toutes les règles professionnelles pour poser vos bulles sans jamais cacher les visages, utiliser la numérotation de lecture (\`1-\`, \`2-\`), puis suivre un **tutoriel guidé en 13 étapes avec captures d'écran** sur l'application mobile gratuite *« Ajouter du texte »* jusqu'à l'exportation finale en haute qualité.

* **Étape 4 : La Stratégie de Publication & Croissance sur les Réseaux (Page 11)**
  Créer de belles planches ne suffit pas si personne ne les voit. Vous saurez exactement combien de fois publier chaque jour, comment alterner vos épisodes de feuilleton et vos publications d'animation, et comment activer l'algorithme dès les premières minutes pour faire grandir votre page.

---

#### Comment suivre cette formation efficacement ?

Vous n'avez besoin **ni de savoir dessiner, ni d'ordinateur, ni d'abonnement payant**. Un simple smartphone, une connexion internet et les outils gratuits présentés au fil des chapitres suffisent largement.

Prenez le temps de lire les chapitres dans l'ordre, sans sauter d'étape : dans chaque leçon, je vous explique d'abord le principe clairement, je vous montre ensuite un schéma ou une démonstration concrète, et vous n'aurez plus qu'à appliquer tranquillement à votre rythme.

[[DIAGRAM:bd-roadmap]]`,
            tip: "Prenez le temps d'assimiler chaque étape dans l'ordre. La beauté d'une planche BD commence toujours par la clarté de l'histoire que vous voulez raconter."
          },
          {
            pageNumber: 2,
            title: "1.1 Trouver une histoire qui captive votre audience",
            heroImage: "/images/formation/lessons/bd_etape1_vue_ensemble.jpg",
            type: "step",
            content: `### Où trouver des idées qui touchent vraiment les gens ?

Beaucoup de débutants restent bloqués dès le premier jour parce qu'ils pensent qu'il faut inventer des scénarios compliqués de science-fiction, de super-héros ou de films hollywoodiens. C'est une erreur très courante qui fatigue vite l'imagination.

Sur les réseaux sociaux africains et francophones, les histoires qui déclenchent le plus d'émotions, de débats et de partages sont celles qui s'inspirent directement **de la vie quotidienne et des sentiments humains** : les secrets de famille, les histoires de voisinage, les rivalités silencieuses, les amours contrariées, les trahisons ou les dilemmes d'argent et de dignité.

Lorsqu'un lecteur tombe sur votre planche et se dit intérieurement : *« Attends, ça me rappelle exactement une situation que j'ai vécue »* ou *« Je connais quelqu'un dans ce cas ! »*, vous venez de gagner son attention — et très souvent son abonnement.

---

#### Les 3 ingrédients simples pour amorcer votre intrigue

Vous n'avez pas besoin d'écrire un roman entier avant de commencer. Pour lancer un feuilleton solide, il suffit de réunir **trois éléments de départ** :

* **1. Un personnage central attachant** : quelqu'un de crédible auquel le public peut s'identifier facilement *(un étudiant sérieux, une jeune commerçante, une mère courageuse, un voisin discret…)*.
* **2. Un désir ou un secret immédiat** : votre personnage poursuit un objectif précis, cache une vérité importante ou attend une nouvelle qui peut changer sa vie.
* **3. Un obstacle ou un imprévu soudain** : un événement vient casser brusquement son calme *(une visite inattendue tard le soir, un appel suspect, une lettre mystérieuse ou une rencontre imprévue)*.

Dès que cet imprévu survient, votre histoire est lancée. Ne cherchez surtout pas à tout expliquer dès la première image : votre objectif au démarrage est simplement de **planter la première graine de curiosité**.

Voici la formule visuelle résumant cet équilibre ainsi que les thèmes qui fonctionnent le mieux :

[[DIAGRAM:story-formula]]`,
            actionSummary: "Ouvrez le bloc-notes de votre téléphone et notez en **3 lignes simples** : l'identité de votre héros, sa situation normale, et l'imprévu qui vient tout bousculer.",
            tip: "Gardez toujours l'habitude de noter les petites anecdotes et situations insolites entendues au quotidien dans votre téléphone : ce sont les meilleures matières premières pour vos futurs feuilletons."
          },
          {
            pageNumber: 3,
            title: "1.2 Les 3 piliers indispensables d'un épisode réussi",
            heroImage: "/images/formation/lessons/bd_etape1_vue_ensemble.jpg",
            type: "step",
            content: `### Comment concevoir une planche qui frappe immédiatement l'œil ?

Lorsque vous publiez un épisode sur Facebook ou TikTok, votre image ne doit pas être une simple illustration décorative. Elle doit porter **toute la tension dramatique de la scène**, au point que le lecteur ressente l'ambiance avant même d'avoir lu la première bulle de dialogue.

Pour réussir cet impact visuel à chaque épisode, assurez-vous toujours de réunir **trois piliers fondamentaux** dans votre scène :

#### 1. Le Décor et l'Ambiance Visuelle
L'arrière-plan installe instantanément le climat émotionnel. Que votre scène se déroule dans une cour commune le soir, dans un salon éclairé par une lampe chaude ou devant une porte sous la pluie, les ombres et la lumière racontent déjà la solitude, le secret ou l'inquiétude avant qu'un seul mot ne soit prononcé.

#### 2. L'Émotion et la Vérité des Regards
C'est le point le plus important. Si vous ne donnez pas d'indications précises, l'intelligence artificielle produit souvent des personnages rigides, figés comme des mannequins sans vie. Demandez toujours des expressions humaines nuancées et sincères : un regard surpris, des larmes retenues, une main crispée, un sourire gêné ou un froncement de sourcils.

#### 3. La Question en Suspens
Chaque planche doit apporter un nouvel élément concret tout en laissant une interrogation ouverte. Ne donnez jamais toute la réponse dans la même image : un objet mystérieux *(une enveloppe fermée, un téléphone qui sonne, une porte entrouverte)* ou une réaction choquée suffit à pousser le lecteur à réclamer la suite.

Observez sur cette illustration réelle comment les **3 piliers** se combinent sur une seule image (touchez la photo pour l'agrandir) :

[[DIAGRAM:three-pillars]]`,
            actionSummary: "Avant de créer votre première scène, vérifiez mentalement ces 3 questions : *« Quel est le décor et la lumière ? Quelle émotion voit-on sur les visages ? Quel mystère reste ouvert ? »*",
            checklist: [
              "Le décor situe clairement le lieu, l'ambiance et le moment de la journée",
              "Les expressions des personnages se comprennent même sans lire les bulles",
              "La scène laisse un point d'interrogation qui donne envie de découvrir la suite"
            ]
          },
          {
            pageNumber: 4,
            title: "1.3 La méthode du ralenti narratif pour tenir sur la durée",
            heroImage: "/images/formation/lessons/bd_etape1_vue_ensemble.jpg",
            type: "strategy",
            content: `### Le secret pour bâtir des feuilletons de 50 à 100 épisodes

L'erreur numéro un des créateurs qui débutent consiste à **vouloir tout raconter beaucoup trop vite**. Au bout de deux ou trois publications, le secret est déjà dévoilé, le conflit est réglé et l'histoire s'arrête net. Conséquence : le public n'a plus aucune raison de revenir le lendemain et votre audience se disperse.

Pour construire une véritable communauté fidèle semaine après semaine, les créateurs expérimentés appliquent **la méthode du ralenti narratif**.

---

#### Qu'est-ce que le ralenti narratif ?

Le ralenti narratif consiste à **étirer un moment fort dans le temps** en le découpant en plusieurs étapes émotionnelles distinctes. Une conversation qui ne durerait que cinq minutes dans la vraie vie peut ainsi devenir la matière de trois ou quatre épisodes captivants :

* **Épisode 1 — L'Arrivée inattendue** : quelqu'un frappe tard le soir sous la pluie, tendu, avec un objet intrigant à la main. On installe le trouble et l'échange de regards, sans encore rien expliquer.
* **Épisode 2 — La Remise de l'indice** : la tension monte d'un cran ; la personne hésite, prononce quelques mots lourds de sens et remet enfin la lettre ou révèle un premier indice partiel.
* **Épisode 3 — Le Choc et la Coupure** : le personnage principal découvre le contenu et reste figé de stupeur… et c'est précisément à cet instant que vous **coupez l'épisode** ! Le lecteur devra attendre l'épisode 4 pour découvrir ce qui était écrit.

En avançant à ce rythme maîtrisé, vous laissez à chaque scène le temps de respirer et vous donnez à vos abonnés l'occasion de spéculer et de débattre entre eux en commentaires.

Voici un exemple concret montrant comment une seule arrivée nocturne se découpe naturellement en **3 épisodes complets** :

[[DIAGRAM:slow-motion-timeline]]`,
            actionSummary: "Reprenez l'imprévu imaginé à la page 2 et découpez-le en **3 petits moments séparés** (Arrivée → Indice → Choc) au lieu de tout raconter sur une seule image.",
            tip: "Pensez comme un réalisateur de série télévisée : ce qui rend le spectateur fidèle, ce n'est pas d'avoir la réponse immédiatement, c'est le suspense de l'attente."
          },
          {
            pageNumber: 5,
            title: "1.4 L'art du cliffhanger et le secret de l'engagement",
            heroImage: "/images/formation/lessons/bd_etape1_vue_ensemble.jpg",
            type: "strategy",
            content: `### Transformer vos lecteurs silencieux en commentateurs passionnés

Sur Facebook, TikTok et Instagram, les algorithmes analysent une donnée capitale : **les conversations sous votre publication**. Plus les gens écrivent, débattent et répondent sous votre épisode, plus la plateforme considère votre contenu comme passionnant et le montre gratuitement à des milliers de nouveaux lecteurs.

La légende qui accompagne votre planche BD ne doit donc jamais être une simple phrase plate du type *« Épisode 3, bonne lecture »*. Elle doit impérativement se terminer par un **cliffhanger** — une question courte et directe qui donne envie à chacun de donner son avis.

---

#### Les 3 grandes familles de questions qui déclenchent les commentaires

* **1. Le Dilemme Moral** : vous mettez vos lecteurs à la place du héros face à un choix délicat. Comme tout le monde n'a pas le même avis, un débat bienveillant se crée naturellement dans les commentaires.
* **2. La Théorie ou l'Intuition** : vous invitez votre communauté à jouer au détective et à deviner le secret caché derrière un indice ou un comportement suspect.
* **3. Le Rendez-vous Programmé** : vous annoncez l'heure précise de la suite pour créer une habitude quotidienne chez vos abonnés et les inciter à commenter ou activer les notifications.

Enfin, retenez **la règle des 15 premières minutes** : juste après avoir publié votre épisode, prenez un quart d'heure pour répondre chaleureusement aux premiers commentaires. Chaque réponse relance la discussion et amplifie la diffusion de votre post.

Voici **3 modèles de légendes prêtes à l'emploi** que vous pouvez copier et adapter directement sous vos publications :

[[DIAGRAM:cliffhanger-types]]`,
            actionSummary: "Choisissez l'un des 3 modèles de légendes ci-dessus (bouton **Copier**) et préparez la question exacte que vous poserez sous votre tout premier épisode.",
            tip: "Pendant les 15 premières minutes suivant votre publication, répondez personnellement aux premiers commentaires : c'est le signal le plus fort que vous puissiez envoyer à l'algorithme."
          }
        ]
      },
      {
        id: "ch2",
        chapterNumber: 2,
        title: "Étape 2 : L'Art du Master Prompt & La Cohérence des Personnages",
        locked: false,
        pages: [
          {
            pageNumber: 6,
            title: "2.1 Le Duo Indispensable : ChatGPT l'Architecte & Gemini le Peintre",
            heroImage: "/images/formation/lessons/bd_etape2_master_prompt.jpg",
            type: "step",
            content: `### Ne confondez jamais l'outil qui rédige et l'outil qui peint

Beaucoup de débutants commettent la même erreur : ils essaient de tout faire dans une seule application, en écrivant simplement deux phrases rapides pour demander une image. Résultat : les visages changent à chaque scène, les décors paraissent artificiels et les personnages manquent totalement d'âme.

Dans la méthode officielle de Mr Ben, nous travaillons toujours avec **un duo de deux outils gratuits complémentaires**, où chacun a un rôle **strictement défini** :

* **ChatGPT (L'Architecte du Prompt)** : c'est votre assistant réalisateur. Vous lui parlez simplement **en français**, avec vos propres mots. Son rôle exclusif consiste à comprendre votre scène et à rédiger un **Master Prompt long, précis et cinématographique en anglais**, prêt à être copié.
* **Google Gemini (Le Peintre Officiel)** : c'est l'outil dans lequel vous collez le Master Prompt préparé par ChatGPT pour générer vos images finales. Pourquoi Gemini ? Parce qu'il produit un rendu exceptionnel des **peaux africaines**, des **lumières chaudes de nuit** et des **expressions faciales naturelles** dans un style peinture numérique très doux.

---

#### Pourquoi un prompt court de deux lignes échoue-t-il toujours ?

Si vous écrivez seulement *« Un bel homme et une femme qui parlent la nuit dans une maison »*, vous laissez l'intelligence artificielle deviner 90 % de la scène. Elle comble alors le vide avec des visages figés, une lumière plate sans contraste et un décor sans personnalité.

À l'inverse, un **Master Prompt long et structuré en plusieurs paragraphes** décrit précisément le style artistique, la distance de caméra, la posture, les tenues, l'expression des regards et l'éclairage. C'est cette richesse de détails qui donne à vos planches l'allure d'une série Netflix africaine.

Observez ci-dessous le fonctionnement du duo et la différence flagrante entre un prompt court et un Master Prompt complet :

[[DIAGRAM:ai-duo-flow]]

[[APPS:chatgpt,gemini|Accès direct aux 2 outils gratuits du duo]]`,
            actionSummary: "Retenez bien ce principe avant de passer à la page suivante : **vous rédigez toujours le prompt en français dans ChatGPT, puis vous copiez le Master Prompt anglais dans Google Gemini pour créer l'image.**",
            tip: "Vous n'avez absolument pas besoin de parler anglais : ChatGPT traduit et enrichit automatiquement tout ce que vous lui décrivez en français."
          },
          {
            pageNumber: 7,
            title: "2.2 Apprêter le Fil de Discussion & Verrouiller l'ADN des Personnages",
            heroImage: "/images/formation/lessons/bd_etape2_master_prompt.jpg",
            type: "step",
            content: `### Pourquoi devez-vous apprêter ChatGPT dès le tout premier message ?

Avant de demander la moindre scène de votre feuilleton, il existe une étape incontournable : **conditionner votre fil de discussion dans ChatGPT dès le premier message**.

Si vous arrivez dans un nouveau chat et que vous décrivez directement votre scène 1, ChatGPT risque de s'éparpiller : il peut inventer de longs dialogues inutiles, essayer de dessiner une image directement dans la conversation ou vous proposer un petit texte trop court qui donnera un résultat médiocre dans Gemini.

En envoyant d'abord notre **message de cadrage complet** — qui inclut directement notre **Exemplaire Officiel de Référence** — vous imposez à ChatGPT des règles strictes : le style exact, la structure longue en paragraphes, le niveau de qualité visuelle et l'interdiction de générer des images lui-même.

---

#### Le secret pour garder exactement les mêmes visages sur toute la série

L'autre rôle majeur de cet exemplaire initial est de verrouiller **l'ADN Visuel Fixe** de vos héros. Au lieu de redécrire vos personnages à l'aveugle dans chaque épisode, vous définissez une bonne fois pour toutes leurs repères physiques reconnaissables *(âge, traits du visage, couleur des yeux, coiffure signature, tenue et accessoires)*.

Dans notre exemple officiel :
* **Ariel** : 21 ans, traits fins, yeux légèrement verts, peau lumineuse, courte coupe noire soignée et short blanc propre.
* **La voisine** : teint bronzé, petit piercing au nez, très longues tresses bleues caractéristiques, débardeur blanc, mini-jupe noire et chaînes de cheville.

Tant que vous continuez vos demandes dans **cette même conversation ChatGPT**, l'IA reprend automatiquement ces repères précis à chaque nouvelle scène. Pour vos propres séries, il vous suffira simplement de remplacer la fiche d'Ariel et de la voisine par les traits fixes de vos propres personnages !

[[DIAGRAM:dna-lock]]

---

#### Le message de cadrage complet à envoyer 1 seule fois dans un NOUVEAU fil ChatGPT

Cliquez sur **« Copier le prompt »** sur la carte ci-dessous (même si l'aperçu est replié, tout le texte est copié automatiquement), puis collez-le dans une nouvelle discussion ChatGPT :

\`\`\`chatgpt_cadrage
Bonjour. Nous allons concevoir ensemble un feuilleton visuel africain par épisodes.
Ton rôle unique dans cette discussion est d'être mon assistant réalisateur et expert en prompts cinématographiques.

Règles que tu dois respecter strictement :
1. Ne cherche JAMAIS à générer d'images directement dans le chat.
2. Ne rédige pas de dialogues ni de longs récits inutiles.
3. À chaque scène que je te décrirai, ton travail est UNIQUEMENT de me fournir un Master Prompt en anglais, ultra détaillé, long, structuré en plusieurs paragraphes et prêt à copier pour mon générateur d'images Gemini.
4. Tu dois t'assurer que le rendu final soit absolument magnifique, élégant, cinématographique et digne d'un drama africain premium Netflix.

Voici l'exemplaire officiel de référence que tu dois suivre comme modèle absolu de structure, de style et de niveau de détail pour chaque scène :

---
Ultra realistic African digital painting style, extremely soft stylized rendering, beautiful cinematic Netflix-style African drama, 1:1 square composition, exceptionally beautiful characters, elegant intimate nighttime atmosphere.

A beautiful quiet night inside a modest shared rental compound in Abomey-Calavi, Benin. Ariel is standing just inside his small studio room while his beautiful adult female neighbor has come to speak with him late at night. The wooden door is slightly ajar, only partially open, creating a soft and intimate visual separation between the warmly lit interior and the quiet outdoor walkway.

Professional cinematic medium-wide composition, camera approximately 3 meters in front of them at eye level, positioned outside the doorway so both characters are beautifully framed together. The slightly open door is clearly visible, with Ariel naturally standing just inside and the neighbor standing immediately outside, facing him.

Ariel, 21 years old, extraordinarily handsome, with exceptionally refined youthful facial features, charming slightly green eyes, smooth luminous skin, short simple perfectly groomed black hair and a naturally attractive masculine appearance. He is wearing only clean simple white shorts, standing naturally inside his room. His posture is relaxed and casual, while his expression is calm and slightly surprised, as though he did not expect his beautiful neighbor to come talk to him at night.

The neighbor is a stunning adult African woman with a warm sun-kissed bronzed complexion, exceptionally beautiful facial features, a delicate nose piercing and very long elegant blue braids cascading beautifully down her back. She has a graceful feminine silhouette and an effortlessly attractive presence. She wears a stylish sexy fitted black mini-skirt and a clean fitted white sleeveless tank top, creating a striking black-and-white nighttime outfit. Delicate ankle chains remain visible. She stands naturally just outside Ariel’s slightly open door, speaking to him with a soft friendly smile and relaxed confident body language.

The interaction should feel natural and subtle: the neighbor has simply come to talk to Ariel, while Ariel listens attentively. Their faces and expressions remain the emotional focus of the scene. No exaggerated poses; both characters should look naturally comfortable and beautiful.

The shared rental compound is clean, modest and realistic, with several aligned studio entrances, warm cream-colored walls, a neat paved walkway and a small carefully trimmed green lawn. Soft exterior lights illuminate the walkway while the warm light from Ariel’s room gently escapes through the partially open door. The dark blue night sky and soft surrounding shadows create a beautiful cinematic contrast.

Soft luminous nighttime lighting, warm gentle interior light mixed with subtle cool night ambience, beautiful natural highlights on their faces and hair, realistic skin texture, detailed blue braids, delicate fabric textures, natural shadows, refined depth of field and sophisticated cinematic color grading.

The image must be exceptionally beautiful, soft, clean, polished and artistic. Both characters must look extraordinarily attractive, with flawless but realistic facial features, natural proportions, elegant posture and highly detailed skin and hair. The overall feeling should be romantic, calm, visually captivating and sophisticated, like a beautiful scene from a premium African Netflix drama.

No nudity, no explicit sexual activity, no exaggerated poses, no distorted anatomy, no distorted hands, no artificial yellow tint, no excessive saturation, no clutter, no comic-book effect.

Ultra-detailed African digital painting, extremely soft stylized rendering, extraordinarily handsome Ariel in clean white shorts standing inside his slightly open doorway, exceptionally beautiful adult neighbor in a sexy fitted black mini-skirt and fitted white sleeveless tank top, very long blue braids, warm bronzed complexion, elegant ankle chains, beautiful nighttime rental compound, soft warm doorway light, delicate cinematic shadows, exceptionally beautiful characters, premium Netflix-style African drama aesthetic, pristine 8K quality.
---

As-tu bien compris ta mission et le niveau d'exigence ?
\`\`\`

ChatGPT vous répond alors : *« Parfaitement compris ! Je suis votre directeur artistique. Je respecterai scrupuleusement la structure longue, le style de peinture numérique africaine douce et le niveau d'excellence de votre exemplaire. Décrivez-moi votre première scène. »*

Dès que vous recevez cette validation, votre fil de création est officiellement prêt !`,
            actionSummary: "Copiez le **Message de cadrage** ci-dessus, cliquez sur **« Ouvrir ChatGPT »**, ouvrez une **nouvelle conversation** et envoyez-le pour préparer votre studio de création.",
            checklist: [
              "Le fil de discussion dans ChatGPT est dédié uniquement à votre feuilleton",
              "L'exemplaire officiel de référence a bien été inclus dès le premier message",
              "L'ADN visuel fixe de vos personnages (traits, coiffure signature, tenues) est posé",
              "ChatGPT a confirmé son rôle avant de passer à la scène 1"
            ]
          },
          {
            pageNumber: 8,
            title: "2.3 Cas Pratique : Les 3 Scènes Enchaînées avec l'Exemplaire Officiel",
            heroImage: "/images/formation/lessons/bd_etape2_master_prompt.jpg",
            type: "step",
            content: `### Du dialogue en français dans ChatGPT à l'image finale dans Google Gemini

Passons maintenant à la pratique concrète. Nous allons créer **les 3 premières scènes enchaînées d'un feuilleton**, toujours dans le **même fil de discussion ChatGPT**, avec nos deux personnages **Ariel** et sa belle voisine aux tresses bleues dans une concession à Abomey-Calavi (Bénin).

L'objectif de cette démonstration est de vous montrer exactement quoi écrire à chaque étape, ce que ChatGPT vous renvoie, et le résultat visuel obtenu lorsque vous collez le prompt dans Google Gemini.

---

### Scène 1 : La Rencontre Nocturne à la Porte Entrouverte

#### 1. Ce que vous écrivez simplement à ChatGPT (en français) :

Dans votre fil ChatGPT fraîchement cadré, décrivez calmement le lieu, les personnages et l'ambiance de la première scène :

\`\`\`bd_consigne
Scène 1 : C'est une belle nuit calme dans une cour commune modeste à Abomey-Calavi au Bénin. Ariel (21 ans), très séduisant, en short blanc simple, est à l'intérieur de sa chambre studio. Sa voisine, une magnifique femme africaine avec de longues tresses bleues, un débardeur blanc et une mini-jupe noire ajustée, est venue lui parler tard dans la nuit. La porte en bois est entrouverte, créant une séparation intime. Lumière chaude de la chambre, ciel nocturne bleu. Rédige le Master Prompt complet en suivant notre exemplaire officiel.
\`\`\`

#### 2. Ce qui s'affiche concrètement sur votre écran dans ChatGPT :

Regardez cette capture réelle (touchez l'image pour l'agrandir) : votre consigne apparaît en haut, et ChatGPT répond directement avec le Master Prompt dans un bloc doté d'un bouton de copie rapide en haut à droite :

![Capture réelle de l'échange dans ChatGPT — La consigne envoyée et le Master Prompt généré avec le bouton Copier encadré](/images/formation/chatgpt-ariel-scene-exchange.jpg)

* 🟢 **Votre message en haut** : une simple description naturelle en français.
* 🟢 **La réponse de ChatGPT** : le Master Prompt cinématographique complet en anglais.
* 🟢 **Le bouton Copier (encadré en rouge)** : un seul clic suffit pour récupérer tout le texte sans rien sélectionner à la main.

#### 3. Le Master Prompt Officiel n°1 généré (à coller dans Google Gemini) :

\`\`\`bd_master_prompt
Ultra realistic African digital painting style, extremely soft stylized rendering, beautiful cinematic Netflix-style African drama, 1:1 square composition, exceptionally beautiful characters, elegant intimate nighttime atmosphere.

A beautiful quiet night inside a modest shared rental compound in Abomey-Calavi, Benin. Ariel is standing just inside his small studio room while his beautiful adult female neighbor has come to speak with him late at night. The wooden door is slightly ajar, only partially open, creating a soft and intimate visual separation between the warmly lit interior and the quiet outdoor walkway.

Professional cinematic medium-wide composition, camera approximately 3 meters in front of them at eye level, positioned outside the doorway so both characters are beautifully framed together. The slightly open door is clearly visible, with Ariel naturally standing just inside and the neighbor standing immediately outside, facing him.

Ariel, 21 years old, extraordinarily handsome, with exceptionally refined youthful facial features, charming slightly green eyes, smooth luminous skin, short simple perfectly groomed black hair and a naturally attractive masculine appearance. He is wearing only clean simple white shorts, standing naturally inside his room. His posture is relaxed and casual, while his expression is calm and slightly surprised, as though he did not expect his beautiful neighbor to come talk to him at night.

The neighbor is a stunning adult African woman with a warm sun-kissed bronzed complexion, exceptionally beautiful facial features, a delicate nose piercing and very long elegant blue braids cascading beautifully down her back. She has a graceful feminine silhouette and an effortlessly attractive presence. She wears a stylish sexy fitted black mini-skirt and a clean fitted white sleeveless tank top, creating a striking black-and-white nighttime outfit. Delicate ankle chains remain visible. She stands naturally just outside Ariel’s slightly open door, speaking to him with a soft friendly smile and relaxed confident body language.

The interaction should feel natural and subtle: the neighbor has simply come to talk to Ariel, while Ariel listens attentively. Their faces and expressions remain the emotional focus of the scene. No exaggerated poses; both characters should look naturally comfortable and beautiful.

The shared rental compound is clean, modest and realistic, with several aligned studio entrances, warm cream-colored walls, a neat paved walkway and a small carefully trimmed green lawn. Soft exterior lights illuminate the walkway while the warm light from Ariel’s room gently escapes through the partially open door. The dark blue night sky and soft surrounding shadows create a beautiful cinematic contrast.

Soft luminous nighttime lighting, warm gentle interior light mixed with subtle cool night ambience, beautiful natural highlights on their faces and hair, realistic skin texture, detailed blue braids, delicate fabric textures, natural shadows, refined depth of field and sophisticated cinematic color grading.

The image must be exceptionally beautiful, soft, clean, polished and artistic. Both characters must look extraordinarily attractive, with flawless but realistic facial features, natural proportions, elegant posture and highly detailed skin and hair. The overall feeling should be romantic, calm, visually captivating and sophisticated, like a beautiful scene from a premium African Netflix drama.

No nudity, no explicit sexual activity, no exaggerated poses, no distorted anatomy, no distorted hands, no artificial yellow tint, no excessive saturation, no clutter, no comic-book effect.

Ultra-detailed African digital painting, extremely soft stylized rendering, extraordinarily handsome Ariel in clean white shorts standing inside his slightly open doorway, exceptionally beautiful adult neighbor in a sexy fitted black mini-skirt and fitted white sleeveless tank top, very long blue braids, warm bronzed complexion, elegant ankle chains, beautiful nighttime rental compound, soft warm doorway light, delicate cinematic shadows, exceptionally beautiful characters, premium Netflix-style African drama aesthetic, pristine 8K quality.
\`\`\`

#### 4. Le résultat généré dans Google Gemini (Scène 1) :

En collant ce prompt dans **Google Gemini**, voici la première planche qui apparaît immédiatement :

![Scène 1 : Ariel et sa voisine aux tresses bleues à la porte entrouverte à Abomey-Calavi](/images/formation/ariel-voisine-scene-1.jpg)

---

### Scène 2 : La Suite dans la Même Discussion (À l'intérieur du Studio)

Pour garder exactement les mêmes personnages et le même style artistique, **ne créez pas de nouveau fil de discussion**. Restez dans le même chat ChatGPT et décrivez la suite immédiate de l'action :

#### Ce que vous envoyez à ChatGPT :

\`\`\`bd_consigne
Superbe ! On passe à la suite immédiate : Ariel a invité sa voisine à entrer pour continuer la discussion. Ariel est assis sur le bord de son lit en bois, vêtu de ses shorts blancs, écoutant avec attention et un sourire sincère. Sa voisine aux longues tresses bleues, en débardeur blanc et mini-jupe noire, est assise en face de lui sur une chaise en bois, parlant avec vivacité et émotion. Même style de peinture numérique africaine douce, même éclairage intime chaleureux. Génère le Master Prompt de cette suite en gardant exactement les mêmes personnages.
\`\`\`

#### Le Master Prompt n°2 généré (à coller dans Google Gemini) :

\`\`\`bd_master_prompt
Ultra realistic African digital painting style, extremely soft stylized rendering, beautiful cinematic Netflix-style African drama, 1:1 square composition, exceptionally beautiful characters, elegant intimate nighttime atmosphere.

Inside Ariel's modest studio room in Abomey-Calavi, softly illuminated by warm ambient lighting. Ariel, 21 years old, extraordinarily handsome, refined youthful facial features, charming slightly green eyes, smooth luminous skin, short perfectly groomed black hair, wearing clean white shorts, is sitting on the edge of his wooden bed listening attentively with a warm sincere expression.

Next to him on a wooden chair sits his stunning neighbor, adult African woman with warm sun-kissed bronzed complexion, very long blue braids cascading down, wearing her fitted black mini-skirt and white sleeveless tank top, delicate nose piercing and ankle chains, speaking with earnest emotion and hand gestures.

Natural intimate interaction, soft cinematic shadows, romantic African drama aesthetic, highly detailed skin and hair textures, painterly digital art masterpiece, pristine 8K quality, 1:1 square format.
\`\`\`

#### Le rendu obtenu sur Google Gemini (Scène 2) :

![Scène 2 : Ariel et sa voisine discutant à l'intérieur du studio — mêmes visages et mêmes tenues](/images/formation/ariel-voisine-scene-2.jpg)

---

### Scène 3 : La Révélation et le Choc (Le Cliffhanger)

Toujours dans la même discussion ChatGPT, vous commandez enfin le moment fort qui va clore l'épisode sur un suspense intense :

#### Ce que vous envoyez à ChatGPT :

\`\`\`bd_consigne
Suite de la scène pour clore l'épisode sur un suspense insoutenable : la voisine s'est approchée tout près d'Ariel, lui a pris la main avec une grande vulnérabilité et lui murmure une révélation bouleversante à l'oreille. Ariel est figé par le choc et la stupéfaction, les yeux écarquillés. Cadrage rapproché intime sur leurs deux visages. Génère le Master Prompt cinématique de ce moment intense.
\`\`\`

#### Le Master Prompt n°3 généré (à coller dans Google Gemini) :

\`\`\`bd_master_prompt
Ultra realistic African digital painting style, extremely soft stylized rendering, beautiful cinematic Netflix-style African drama, 1:1 square composition, exceptionally beautiful characters, elegant intimate nighttime atmosphere.

Close cinematic two-shot inside the warm studio room. Ariel, 21 years old, extraordinarily handsome, refined facial features, smooth skin, short black hair, is looking at his neighbor with an intense, surprised and emotionally touched expression, eyes wide.

His beautiful adult female neighbor with warm bronzed skin, delicate nose piercing, very long blue braids, white sleeveless tank top, leans in closer, holding his hand with sincere vulnerability, whispering a shocking revelation.

Warm golden ambient lamp lighting, deep soft cinematic shadows, emotional cliffhanger intensity, African Netflix drama masterpiece, flawless skin and facial proportions, pristine 8K quality, 1:1 square format.
\`\`\`

#### Le rendu obtenu sur Google Gemini (Scène 3) :

![Scène 3 : La révélation murmurée et le choc dans le regard d'Ariel](/images/formation/ariel-voisine-scene-3.jpg)

---

### Pourquoi cette méthode fonctionne-t-elle à tous les coups ?

* **ChatGPT s'occupe de toute la complexité technique** : vous écrivez en français simple, il vous restitue un prompt cinématique en anglais irréprochable.
* **Google Gemini délivre un rendu propre et chaleureux** : teints lumineux, éclairage nocturne réaliste et expressions humaines crédibles.
* **La continuité visuelle est préservée** : Ariel et sa voisine aux tresses bleues restent immédiatement reconnaissables sur les 3 scènes.

Dans l'étape suivante, nous allons apprendre comment habiller ces images de **bulles de dialogue propres** directement depuis votre smartphone.`,
            actionSummary: "Testez dès maintenant le **Master Prompt n°1** (carte bleue) : cliquez sur **« Copier le prompt »**, ouvrez **Google Gemini**, collez-le et téléchargez votre première image générée.",
            tip: "Sur toutes les cartes de prompt de la formation, le bouton « Copier le prompt » copie toujours 100 % du texte complet, même lorsque l'aperçu est replié."
          }
        ]
      },
      {
        id: "ch3",
        chapterNumber: 3,
        title: "Étape 3 : L'Incrustation des Textes & Bulles de Dialogue sur vos Images",
        locked: false,
        pages: [
          {
            pageNumber: 9,
            title: "3.1 L'Art du Dialogue Visuel & Les Outils Disponibles",
            heroImage: "/images/formation/lessons/bd_etape3_bulles_dialogue.jpg",
            type: "step",
            content: `### Donner de la voix à vos personnages sans gâcher la beauté du dessin

Une belle image générée dans Gemini attire l'œil, mais c'est **le dialogue posé directement sur l'image** qui transforme votre publication en véritable bande dessinée vivante. Lorsque vos abonnés parcourent leur fil d'actualité, la bulle de dialogue capte immédiatement leur lecture et les plonge au cœur de l'intrigue.

---

#### Les 4 règles d'or pour réussir vos bulles de dialogue

Beaucoup de débutants commettent l'erreur de poser des bulles immenses qui étouffent l'image ou recouvrent les visages. Respectez simplement ces quatre principes :

* **1. Ce qui est permis vs strictement interdit** : votre bulle peut légèrement effleurer une épaule ou un coin du décor si la scène est serrée, mais ne masquez **jamais** les visages, les yeux ni les expressions des personnages.
* **2. Numérotez toujours vos bulles (\`1-\` puis \`2-\`)** : lorsqu'un personnage parle et qu'un second lui répond sur la même image, placer \`1-\` devant la première réplique et \`2-\` devant la seconde indique instantanément l'ordre de lecture sur smartphone.
* **3. Privilégiez les répliques courtes** : visez **4 à 8 mots** par bulle. Un lecteur sur mobile doit comprendre toute votre planche en deux secondes sans plisser les yeux.
* **4. Contraste maximal** : une bulle **blanche à 100 % d'opacité** avec une écriture **noire nette** reste parfaitement lisible sur tous les écrans.

Observez ci-dessous la comparaison entre une bulle mal placée et la bonne méthode, ainsi que 3 exemples réels de planches BD terminées (touchez une image pour l'agrandir) :

[[DIAGRAM:bubble-rules]]

---

#### L'astuce pro : Télécharger des bulles PNG transparentes sur Google

Vous n'êtes pas limité aux formes de base intégrées dans votre application. Vous pouvez taper *« bulle de dialogue PNG transparent »* sur Google Images, télécharger gratuitement le style de bulle que vous aimez (ovale, pensée, cri, style manga) et l'importer ensuite comme une simple photo par-dessus votre scène.

#### Quelles applications gratuites utiliser sur votre téléphone ?

Sur le Google Play Store, vous pouvez utiliser **PixelLab** (très complet), ou encore plus simple et rapide au quotidien : **« Ajouter du texte (+T) »**, qui est l'application officielle que nous allons suivre pas à pas à la page suivante.

[[APPS:ajouter-texte,pixellab,bulles-png|Applications gratuites et ressources recommandées]]`,
            actionSummary: "Installez l'application gratuite **« Ajouter du texte (+T) »** grâce à la carte ci-dessus afin de suivre tranquillement le tutoriel illustré de la page suivante.",
            checklist: [
              "Aucune bulle ne cache le visage ni le regard des personnages",
              "L'ordre de lecture est clair grâce aux repères 1- et 2-",
              "Chaque réplique est courte (4 à 8 mots) et lisible en 2 secondes",
              "La bulle est blanche avec une écriture noire bien contrastée"
            ]
          },
          {
            pageNumber: 10,
            title: "3.2 Cas Pratique : Tutoriel Pas-à-Pas avec « Ajouter du texte »",
            heroImage: "/images/formation/lessons/bd_etape3_bulles_dialogue.jpg",
            type: "step",
            content: `### De l'image brute Gemini à la planche BD terminée sur votre smartphone

Nous allons maintenant habiller concrètement une scène du début à la fin avec l'application gratuite **« Ajouter du texte (+T) »**. Pour que vous ne soyez jamais perdu, le parcours se déroule en **3 petits temps simples** :

1. **Étapes 1 à 7** : vous importez votre image, vous placez votre bulle blanche et vous centrez proprement votre texte numéroté en noir.
2. **Étapes 8 à 11** : vous apposez votre signature de page en bas à droite et, si votre scène le demande *(optionnel)*, vous apprenez comment incruster une petite **vignette ronde de flashback** dans le coin bas-gauche.
3. **Étapes 12 à 13** : vous exportez votre planche finale en format carré haute qualité (**1024 × 1024 — PNG 90 %**), prête à être publiée !

> **Astuce de lecture :** Touchez n'importe quelle capture d'écran ci-dessous pour l'agrandir en plein écran sur votre téléphone.

[[APPS:ajouter-texte|Télécharger ou ouvrir « Ajouter du texte (+T) »]]

[[STEPS]]`,
            visualStepsTitle: "Tutoriel illustré « Ajouter du texte (+T) »",
            visualSteps: [
              {
                title: "Télécharger et ouvrir l'application",
                image: "/images/formation/bulles/bulle-step-1-icone-app.png",
                badges: ["Icône bleue +T", "Importer photo"],
                desc: "Téléchargez l'application **« Ajouter du texte »** (icône bleue +T) sur le Play Store, ouvrez-la et touchez l'écran pour charger l'image de votre scène générée dans Gemini."
              },
              {
                title: "Ouvrir le catalogue des formes",
                image: "/images/formation/bulles/bulle-step-2-menu-forme.png",
                badges: ["Ajouter Calque", "Forme"],
                desc: "Dans la barre d'outils inférieure sous *Ajouter Calque*, appuyez sur **Forme** (flèche verte) afin d'ouvrir la bibliothèque de formes et de bulles."
              },
              {
                title: "Choisir la bulle de dialogue ovale",
                image: "/images/formation/bulles/bulle-step-3-choix-bulle.png",
                badges: ["Bulle ovale"],
                desc: "Sélectionnez la **bulle de dialogue ovale** avec la pointe orientée vers le bas (entourée en vert). Elle s'insère aussitôt au centre de votre scène."
              },
              {
                title: "Mettre la bulle en blanc et bien la placer",
                image: "/images/formation/bulles/bulle-step-4-ajustement-bulle.png",
                badges: ["Couleur : Blanc", "Opacité : 100 %"],
                desc: "Choisissez la couleur **blanche** et conservez l'opacité à **100 %**. Déplacez la bulle au-dessus de votre personnage, pointe dirigée vers lui, sans jamais masquer son visage."
              },
              {
                title: "Saisir votre réplique de dialogue",
                image: "/images/formation/bulles/bulle-step-5-saisie-texte.png",
                badges: ["+T Ajouter du texte", "Numéro 1-"],
                desc: "Appuyez sur **Ajouter du texte (+T)** puis saisissez votre réplique courte (exemple : *« 1- S'il te plaît aide moi »*). Validez avec la coche ✓ en haut à droite.",
                hint: "Pensez à numéroter « 1- » puis « 2- » dès que deux personnages dialoguent sur la même image."
              },
              {
                title: "Choisir une police nette et la couleur noire",
                image: "/images/formation/bulles/bulle-step-6-style-police.png",
                badges: ["Onglet Police", "Texte Noir"],
                desc: "Ouvrez l'onglet **Police** en bas pour sélectionner une écriture lisible sur mobile, puis appliquez la couleur **noire** afin d'obtenir un contraste net sur le fond blanc."
              },
              {
                title: "Centrer le texte dans la bulle",
                image: "/images/formation/bulles/bulle-step-7-texte-dans-bulle.png",
                badges: ["Marges blanches", "Centré"],
                desc: "Ajustez la taille du texte et glissez-le au centre exact de la bulle en laissant un espace blanc régulier tout autour."
              },
              {
                title: "Apposer votre signature ou logo de page",
                image: "/images/formation/bulles/bulle-step-8-signature-mr-ben.png",
                badges: ["Coin bas-droit", "Signature"],
                desc: "Ajoutez un petit encart discret avec le nom de votre page (ici le badge *« Mr Ben TV »*) dans le coin inférieur droit pour signer votre création et la protéger contre la copie."
              },
              {
                title: "Bonus Flashback : créer le cercle blanc",
                image: "/images/formation/bulles/bulle-step-9-deuxieme-forme.png",
                badges: ["Forme → Cercle blanc", "Optionnel"],
                desc: "Si vous souhaitez ajouter une vignette de rappel dans le coin bas-gauche, retournez dans **Forme** et posez un cercle blanc qui servira de bordure propre."
              },
              {
                title: "Découper la seconde photo en rond",
                image: "/images/formation/bulles/bulle-step-10-recadrage-format.png",
                badges: ["Photo → Recadrer", "Cercle ○"],
                desc: "Importez la seconde image via **Photo**, appuyez sur **Recadrer** en bas, sélectionnez la découpe circulaire **○** puis validez en haut à droite."
              },
              {
                title: "Ajuster la vignette et lancer l'export",
                image: "/images/formation/bulles/bulle-step-11-vignette-ronde.png",
                badges: ["Flèche ➔ en haut à droite"],
                desc: "Superposez votre photo ronde sur le cercle blanc. Une fois votre planche prête, touchez la **flèche noire (➔)** tout en haut à droite."
              },
              {
                title: "Choisir le type de sauvegarde « Image »",
                image: "/images/formation/bulles/bulle-step-12-menu-sauvegarde.png",
                badges: ["Format 1024 × 1024", "Enregistrer → Image"],
                desc: "Sur l'écran récapitulatif **1024 × 1024**, appuyez sur **Image** dans la rubrique Enregistrer.",
                hint: "Enregistrez également en « Projet » si vous souhaitez pouvoir corriger un mot plus tard sans tout refaire."
              },
              {
                title: "Exporter en PNG qualité 90 %",
                image: "/images/formation/bulles/bulle-step-13-export-final.png",
                badges: ["PNG", "Qualité 90 %", "ENREGISTRER"],
                desc: "Cochez le format **PNG** (ou JPEG), laissez la qualité à **90 %**, puis cliquez sur **ENREGISTRER**. Votre planche BD finale est sauvegardée dans votre galerie !"
              }
            ],
            actionSummary: "Prenez l'image générée à l'Étape 2, ouvrez **Ajouter du texte (+T)** et réalisez les étapes 1 à 8 (les étapes 9 à 11 sont un bonus optionnel pour les vignettes de rappel).",
            tip: "Sauvegardez toujours votre composition au format « Projet » avant d'exporter l'image finale : vous pourrez ainsi modifier un texte en quelques secondes si besoin."
          }
        ]
      },
      {
        id: "ch4",
        chapterNumber: 4,
        title: "Étape 4 : La Stratégie de Publication & Croissance sur les Réseaux",
        locked: false,
        pages: [
          {
            pageNumber: 11,
            title: "4.1 Le Rythme Quotidien, l'Animation de la Page & Le Tremplin Vidéo IA",
            heroImage: "/images/formation/lessons/bd_etape4_croissance_reseaux.jpg",
            type: "step",
            content: `### La méthode pour faire grandir votre audience et fidéliser vos abonnés

Créer de belles planches avec des dialogues soignés est indispensable, mais ce qui transforme une jeune page en une grande communauté active, c'est **votre rigueur de publication** jour après jour.

---

#### 1. Combien de fois devez-vous publier par jour ?

La régularité est le premier levier qui pousse les algorithmes de Facebook, TikTok et Instagram à recommander gratuitement vos créations :

* **Le minimum indispensable** : publiez **au moins 2 fois par jour** — par exemple une première fois vers la pause de midi (\`12h–13h\`) et une seconde fois en soirée (\`18h–21h\`), aux heures où votre public est connecté.
* **Pour accélérer la croissance** : si vous avez le temps et l'inspiration, vous pouvez monter **jusqu'à 4 publications par jour**.
* **La règle d'or de la constance** : mieux vaut tenir **2 publications par jour, 7 jours sur 7**, que d'en poster 5 le dimanche puis de disparaître toute la semaine. La constance habitue vos abonnés à venir chercher votre rendez-vous quotidien.

#### 2. Alternez deux types de publications complémentaires

Pour éviter la monotonie et garder un fort taux d'interaction sur votre page :

* **Les publications de feuilleton BD** : vos épisodes principaux avec suspense et question finale en légende pour faire débattre et réagir votre communauté.
* **Les publications d'animation de galerie** : entre deux épisodes majeurs, partagez une image amusante, un petit dilemme ou une devinette autour d'un personnage pour faire sourire et maintenir votre page vivante.

#### 3. Activez l'algorithme dès les 30 premières minutes

Juste après la mise en ligne, restez présent pendant **30 minutes** pour répondre aux premiers commentaires avec chaleur et simplicité. Les répliques qui touchent au quotidien et font sourire sont celles qui génèrent le plus de partages spontanés.

Voici la synthèse visuelle de votre planning gagnant au quotidien :

[[DIAGRAM:bd-schedule]]

---

#### Pour aller plus loin : La Création de Vidéos Virales avec l'IA

Les planches de bande dessinée sont idéales pour fidéliser profondément vos lecteurs. Pour toucher une audience encore plus large sur **TikTok, Facebook Reels et YouTube Shorts**, la vidéo animée parlante au format vertical est le format roi. Si vous souhaitez apprendre à donner vie à vos personnages gratuitement depuis votre téléphone, découvrez la Formation 2 ci-dessous :`,
            promoButton: {
              text: "Découvrir la Formation Vidéos IA",
              bookId: "livre-videos-ia"
            },
            actionSummary: "Planifiez dès aujourd'hui vos **2 premières publications de demain** (midi et soir) : sur les réseaux sociaux, la régularité dès le premier épisode compte plus que la recherche de perfection.",
            checklist: [
              "Publier au minimum 2 fois par jour (jusqu'à 4 fois selon votre disponibilité)",
              "Alterner entre épisodes scénarisés et petites publications d'animation",
              "Terminer chaque légende par une question ouverte qui incite à commenter",
              "Répondre activement aux premiers commentaires dans les 30 premières minutes"
            ],
            tip: "La régularité bat le talent : publiez chaque jour à heures fixes et vos abonnés prendront vite l'habitude d'attendre votre épisode du soir."
          }
        ]
      }
    ]
  },
  {
    id: "livre-videos-ia",
    type: "video",
    title: "Création de Vidéos Virales avec l'IA",
    subtitle: "La méthode officielle de Mr Ben",
    coverTag: "FORMATION 2",
    price: 3100,
    originalPrice: 6000,
    currency: "FCFA",
    badge: "Formation 2",
    description: "La méthode pas à pas de Mr Ben pour créer des histoires en vidéos animées percutantes et virales avec l'intelligence artificielle.",
    freePreviewPages: 1,
    chapters: [
      {
        id: "vch1",
        chapterNumber: 1,
        title: "Étape 1 : Le Rôle de Google Gemini — De l'Image au Prompt Vidéo Court",
        locked: false,
        pages: [
          {
            pageNumber: 1,
            title: "Vue d'ensemble : Ce que résume cette formation",
            heroImage: "/images/formation/lessons/video_etape1_gemini_prompt.jpg",
            type: "intro",
            content: `### Bienvenue dans ma méthode de création de vidéos virales avec l'IA

Aujourd'hui sur les réseaux sociaux, la vidéo courte au format vertical plein écran (\`9:16\`) est devenue le moyen le plus rapide et le plus puissant au monde pour capter l'attention et faire exploser une communauté sur **TikTok, Facebook Reels et YouTube Shorts**.

Une simple image fixe retient le regard deux secondes, mais une courte scène animée où vos personnages bougent, expriment de vraies émotions et **parlent directement en français** captive instantanément le spectateur et le pousse naturellement à s'abonner.

Pourtant, la majorité des débutants hésitent à se lancer parce qu'ils imaginent qu'il faut un studio, un micro professionnel, enregistrer sa propre voix ou payer des logiciels de montage complexes. C'est totalement faux.

Dans cette formation, je vais vous transmettre **ma méthode complète, directe et 100 % accessible sur smartphone** pour transformer de simples images verticales en véritables feuilletons vidéo animés et parlants, sans dépenser un centime en logiciels.

---

#### Ce que contient concrètement cette formation (en 3 étapes progressives)

Chaque chapitre a été conçu pour vous guider pas à pas, avec des **explications claires**, des **prompts prêts à copier**, des **captures d'écran réelles** et un **cas pratique complet** :

* **Étape 1 : Google Gemini — De l'Image 9:16 au Prompt Vidéo Court (Pages 2 à 3)**
  Vous comprendrez pourquoi le format vertical \`9:16\` est indispensable *(avec un modèle bonus prêt à copier si vous n'avez pas encore votre première image verticale)*. Je vous donne mon **message de cadrage officiel** pour transformer Google Gemini en scénariste vidéo, puis nous étudierons en détail le cas pratique **Koffi & Amina** : pourquoi envoyer la photo en premier évite les inversions de voix, et comment doser vos paroles pour des clips de 6 ou 8 secondes.

* **Étape 2 : Google Flow, Crédits Gratuits Illimités & Montage Mobile (Page 4)**
  Vous suivrez un **tutoriel complet en 10 étapes illustrées par des captures réelles** sur **Google Flow** avec le modèle \`Veo 3.1 - Lite\` pour animer votre photo et télécharger votre fichier MP4. Je vous partage ensuite **mon astuce des crédits gratuits illimités** pour ne jamais être bloqué, puis la méthode simple pour assembler vos séquences, poser votre signature de chaîne et exporter en 1080p sur **CapCut** ou **YouCut**.

* **Étape 3 : La Stratégie de Publication & Croissance Virale (Page 5)**
  Vous aurez entre les mains mon plan complet de publication : le rythme minimum d'une vidéo par jour, les **2 créneaux horaires d'or**, la formule précise des **4 à 5 hashtags ciblés** sous la description, la règle des 3 premières secondes et l'engagement des 15 premières minutes.

---

#### De quoi avez-vous besoin pour suivre ce livre ?

Aucune compétence technique particulière n'est requise. Il vous suffit simplement de votre **smartphone**, d'un **compte Google gratuit** et de suivre les étapes tranquillement dans l'ordre. Tout ce que vous aurez à faire sera expliqué clairement avant chaque démonstration.

[[DIAGRAM:video-roadmap]]`,
            tip: "Prenez le temps de lire chaque étape dans l'ordre. La qualité d'une vidéo IA réussie repose autant sur la précision du prompt court que sur la régularité de vos publications."
          },
          {
            pageNumber: 2,
            title: "1.1 Préparer votre Image 9:16 & Apprêter Google Gemini",
            heroImage: "/images/formation/lessons/video_etape1_gemini_prompt.jpg",
            type: "step",
            content: `### 1. Pourquoi votre image de départ doit-elle être au format vertical 9:16 ?

Avant même d'écrire votre premier prompt vidéo, vérifiez toujours les proportions de votre image de base. Les planches BD classiques pour Facebook sont carrées (\`1:1\`), mais sur **TikTok, Facebook Reels et YouTube Shorts**, le spectateur tient son téléphone verticalement.

Si vous animez une image carrée, votre vidéo s'affichera avec de grandes bandes noires en haut et en bas, ce qui fait chuter l'attention et pénalise votre portée. Il vous faut donc impérativement une **image verticale plein écran au format \`9:16\`** :

[[DIAGRAM:video-916-prep]]

#### Bonus Débutant : Vous n'avez pas encore d'image verticale 9:16 ?

Si vous commencez directement par cette Formation 2 et que vous n'avez pas encore d'image verticale dans votre galerie, vous pouvez en générer une en quelques secondes dans **Google Gemini** *(dans une conversation séparée)* en copiant ce modèle de base que vous pouvez modifier à volonté :

\`\`\`video_image_prompt
Vertical 9:16 portrait composition, ultra realistic African digital painting style, soft cinematic Netflix-style African drama. Inside a warm African family living room with dramatic evening lamp lighting. A young African woman wearing a yellow and green wax print dress with neat braids holds a red confidential folder tightly against her chest, emotional eyes looking intensely at an African man in a black suit and open white collar shirt who looks stunned with tears in his eyes. High detail, expressive faces, vertical 9:16 full-screen mobile framing, 8K quality, no text, no watermark.
\`\`\`

---

### 2. Comment conditionner Google Gemini pour devenir votre scénariste vidéo ?

Une fois votre image verticale \`9:16\` enregistrée dans votre téléphone, ouvrez **un nouveau fil de discussion dans Google Gemini** qui servira uniquement à rédiger vos prompts vidéo.

Si vous lui demandez directement *« Fais-moi un prompt vidéo »* sans cadrage, Gemini risque de vous écrire des pavés trop longs, d'oublier le format \`9:16\` ou d'essayer de générer une image à la place du texte.

Pour obtenir un résultat propre à chaque scène, envoyez-lui **une seule fois** ce message de cadrage initial qui fixe toutes ses règles de travail :

\`\`\`gemini_cadrage
Tu es mon assistant réalisateur et scénariste vidéo spécialisé dans la création de feuilletons courts pour les réseaux sociaux.

Voici les règles absolues que tu dois respecter pour chaque scène :
1. Je vais t'envoyer les images de mes scènes de feuilleton au fur et à mesure, accompagnées d'une brève description en français de ce que font les personnages et de leurs paroles.
2. Ton rôle unique est de rédiger un prompt vidéo court, concis et cinématographique en anglais, destiné à un outil de génération vidéo (Google Flow).
3. Le prompt doit TOUJOURS être calibré pour le format vertical 9:16 (format plein écran pour TikTok, Facebook Reels et YouTube Shorts).
4. Le prompt doit rester TRÈS COURT (3 à 5 lignes maximum). Il doit décrire le mouvement subtil de caméra, l'émotion du personnage, l'ambiance lumineuse, et intégrer les répliques exactes à prononcer en français entre parenthèses et guillemets : ("paroles du personnage").
5. Tu ne dois JAMAIS générer d'image toi-même. Fournis-moi uniquement le prompt vidéo final dans un bloc de texte propre, prêt à être copié.

Réponds simplement "C'est bien compris réalisateur, envoie-moi ta première image et ton action !" pour valider.
\`\`\`

#### Pourquoi Google Gemini est l'outil idéal pour cette étape ?

**Google Gemini** est 100 % gratuit avec votre compte Google habituel et dispose d'une vision artificielle particulièrement fine : dès que vous lui montrez une photo, il reconnaît immédiatement les tenues, les couleurs, les expressions et les accessoires afin d'écrire des prompts vidéo courts parfaitement calibrés pour Google Flow.

[[APPS:gemini|Accès direct à Google Gemini]]`,
            actionSummary: "Ouvrez **Google Gemini**, démarrez une **nouvelle discussion dédiée**, collez le **Message de cadrage** ci-dessus et attendez sa confirmation avant d'envoyer votre première image.",
            checklist: [
              "Vous disposez d'au moins une image verticale 9:16 dans votre galerie",
              "Votre fil de discussion dans Gemini est dédié exclusivement aux prompts vidéo",
              "Le format vertical 9:16 et l'interdiction de générer des images sont bien verrouillés"
            ],
            tip: "Ne mélangez jamais vos recherches personnelles dans ce fil Gemini : gardez cette conversation propre pour toute la durée de votre feuilleton."
          },
          {
            pageNumber: 3,
            title: "1.2 La méthode d'envoi scène par scène & L'Exemplaire de Prompt",
            heroImage: "/images/formation/lessons/video_etape1_gemini_prompt.jpg",
            type: "step",
            content: `### Le déroulement concret sur un exemple réel : Koffi & Amina

Pour bien comprendre comment faire bouger et parler vos personnages sans la moindre erreur de voix, prenons une scène concrète de confrontation dramatique : **Amina** *(robe wax jaune et verte, tenant un dossier rouge contre sa poitrine)* vient demander la vérité à **Koffi** *(costume noir, chemise blanche entrouverte, les larmes aux yeux)* dans le salon familial.

---

#### 1. Pourquoi devez-vous TOUJOURS envoyer la photo à Gemini en premier ?

C'est la règle d'or de cette étape : **importez toujours l'image de votre scène dans Google Gemini avant de décrire les gestes et les paroles.**

Lorsque votre scène met en présence deux personnages, l'outil de génération vidéo (Google Flow) doit savoir avec précision **qui parle et qui reste silencieux**. Si vous écrivez seulement un texte sans montrer la photo *(« Elle lui crie dessus pendant qu'il se tait »)*, l'IA peut facilement s'emmêler : elle risque de faire bouger les lèvres de l'homme sur la voix de la femme, ou de faire parler les deux en même temps.

En envoyant d'abord la photo à Gemini, celui-ci repère la robe wax jaune d'Amina et le costume noir de Koffi, puis relie explicitement chaque parole à la bonne tenue dans le prompt en anglais. **Résultat : zéro inversion de voix sur Google Flow.**

---

#### 2. Le dosage des paroles selon la durée du clip (6 secondes vs 8 secondes)

Une scène vidéo peut contenir un monologue ou un court échange à deux, mais **la longueur du texte doit strictement respecter la durée de votre clip** :

* **Pour un clip de 6 secondes** : limitez-vous à **une seule réplique courte de 4 à 6 mots maximum**.
* **Pour un clip de 8 secondes (durée standard de Veo 3.1 - Lite)** : vous pouvez placer **une belle réplique expressive ou deux très courtes répliques (10 à 12 mots au total)**.

> **Deux pièges à éviter absolument :**
> 1. **Trop de paroles** : si vous écrivez une phrase trop longue, la voix va accélérer anormalement et le clip va se couper net avant la fin de la réplique.
> 2. **Ne mettez pas de \`1-\` devant les dialogues vidéo** : contrairement aux bulles de BD écrites où l'on numérote \`1-\` et \`2-\`, en vidéo parlante écrivez uniquement les mots à prononcer *(ex : \`("Dis-moi la vérité Koffi !")\`)* pour que la voix IA ne lise pas le chiffre « Un ».

Voici le schéma visuel qui récapitule la règle de la photo en premier ainsi que la jauge de longueur des paroles :

[[DIAGRAM:photo-first-rule]]

---

#### 3. L'échange réel dans Google Gemini (touchez la capture pour l'agrandir)

![Capture réelle dans Google Gemini — Image 9:16 importée en premier, consigne en français, puis prompt vidéo court prêt à copier](/images/formation/gemini-video-prompt-exchange.jpg)

#### Ce que vous envoyez à Gemini juste après avoir attaché votre photo :

\`\`\`video_consigne
Voici l'image de ma scène. Pour un clip de 6 à 8 secondes sur Google Flow, décris l'action et les vêtements pour qu'Amina (la femme en robe wax jaune) parle avec émotion en disant : ("Dis-moi la vérité Koffi !"), pendant que Koffi (l'homme en costume noir) reste silencieux et bouleversé. Prompt vertical 9:16 très court.
\`\`\`

#### Le Prompt Vidéo Court renvoyé par Gemini (prêt pour Google Flow) :

\`\`\`video_prompt
Vertical 9:16 cinematic video. Slow dramatic push-in on the African man in the black suit and white shirt, and the young African woman in the yellow and green wax print dress holding a red folder. Tear-streaked faces with intense emotion. The woman in the yellow wax print dress speaks firmly with a trembling desperate voice: ("Dis-moi la vérité Koffi !"). The man in the black suit looks down stunned and silent. Dramatic cinematic living room lighting. Ultra-realistic African drama.
\`\`\`

Pour la scène suivante de votre feuilleton, restez simplement dans la même discussion Gemini : importez votre image n°2 et décrivez l'action n°2 pour obtenir immédiatement le prompt vidéo suivant.

[[APPS:gemini,google-flow|Préparez votre prompt sur Gemini puis ouvrez Google Flow]]`,
            actionSummary: "Importez votre photo `9:16` dans votre fil **Google Gemini**, envoyez votre consigne courte sur le modèle ci-dessus, puis copiez le prompt anglais obtenu pour le coller dans **Google Flow** à la page suivante.",
            checklist: [
              "La photo 9:16 est bien envoyée en premier dans Google Gemini",
              "La longueur des paroles respecte la jauge (4–6 mots pour 6s, 10–12 mots max pour 8s)",
              "Les paroles sont entre parenthèses et guillemets (\"...\") sans numéro devant"
            ],
            tip: "Avec Veo 3.1 - Lite sur Google Flow, vos clips durent 8 secondes : profitez-en pour laisser une seconde de respiration émotionnelle sur les regards avant ou après la réplique."
          }
        ]
      },
      {
        id: "vch2",
        chapterNumber: 2,
        title: "Étape 2 : Google Flow & L'Assemblage — Génération des Clips, Secrets des Crédits & Montage",
        locked: false,
        pages: [
          {
            pageNumber: 4,
            title: "2.1 Génération sur Google Flow (10 Étapes) & Montage Rapide",
            heroImage: "/images/formation/lessons/video_etape2_google_flow.jpg",
            type: "step",
            content: `### 1. Du Prompt au Clip Vidéo Parlant : Guide Pas-à-Pas sur Google Flow

Une fois votre prompt vidéo court copié depuis Google Gemini, ouvrez **Google Flow** (\`flow.google\`) directement dans le navigateur de votre smartphone. Google Flow utilise le modèle **\`Veo 3.1 - Lite\`** qui génère des clips verticaux parlants de **8 secondes en 720p** pour seulement **10 crédits gratuits**.

Suivez attentivement ces **10 gestes exacts** (touchez n'importe quelle capture pour l'agrandir en plein écran) :

[[APPS:google-flow|Accès direct à Google Flow]]

[[STEPS]]

---

### 2. Le Secret des Crédits Gratuits Illimités de Mr Ben

Sur Google Flow, chaque génération de clip de 8 secondes consomme **10 crédits** sur votre solde gratuit. Une question revient souvent : *« Que faire lorsque mes crédits gratuits arrivent à zéro ? »*

La solution est très simple et ne vous coûte rien : appuyez simplement sur votre photo de profil en haut à droite de Google Flow, cliquez sur **Déconnexion**, puis reconnectez-vous avec un **autre compte Google** *(vous pouvez créer gratuitement autant d'adresses Gmail que nécessaire)*. Vous disposez aussitôt d'un nouveau solde complet de crédits gratuits pour continuer vos épisodes sans interruption.

---

### 3. L'Assemblage de vos Clips & Votre Signature de Chaîne (CapCut ou YouCut)

Une fois que vous avez téléchargé vos différents extraits MP4 dans la galerie de votre smartphone *(par exemple 3 ou 4 clips de 8 secondes pour former un épisode complet de 24 à 32 secondes)*, il ne reste plus qu'à les réunir en une seule vidéo fluide.

Deux applications gratuites sur mobile font cela parfaitement selon votre préférence :

* **CapCut — La plus complète** : idéale si vous aimez ajouter des transitions fines, des effets sonores, des sous-titres stylisés ou retoucher précisément les couleurs.
* **YouCut — La plus légère et rapide** : parfaite si vous débutez et que vous voulez simplement aligner vos clips, poser votre nom de chaîne et exporter en deux minutes sans aucun menu compliqué.

#### Les 4 gestes d'assemblage à suivre dans l'ordre :

1. **Créer un nouveau projet** dans CapCut ou YouCut.
2. **Importer vos clips MP4 dans l'ordre chronologique** *(Scène 1, Scène 2, Scène 3…)*.
3. **Poser votre signature de chaîne** : avec l'outil *Texte*, placez discrètement votre pseudo *(ex : \`@VotreChaine\`)* dans un coin supérieur de l'écran. Cela protège votre travail contre le vol de vidéos et permet aux nouveaux spectateurs de retrouver votre page pour s'abonner.
4. **Exporter en haute qualité** : vérifiez le format **vertical \`9:16\`**, choisissez **\`1080p\`** et lancez l'exportation.

Voici la synthèse visuelle de l'astuce des crédits gratuits et du montage sur smartphone :

[[DIAGRAM:credits-trick]]

[[APPS:capcut,youcut|Choisissez votre application de montage gratuite]]`,
            visualStepsTitle: "Parcours illustré sur Google Flow",
            visualSteps: [
              {
                title: "Créer votre espace de travail",
                image: "/images/formation/google-flow/01-accueil-nouveau-projet.png",
                badges: ["flow.google", "+ Nouveau projet"],
                desc: "Rendez-vous sur `flow.google` avec votre compte Google puis appuyez sur le bouton **+ Nouveau projet**."
              },
              {
                title: "Découvrir le canevas vierge",
                image: "/images/formation/google-flow/02-espace-projet-vierge.png",
                badges: ["Espace de travail"],
                desc: "Vous arrivez sur votre plan de travail vierge. C'est ici que vos photos et vos clips vidéo générés s'afficheront."
              },
              {
                title: "Configurer Vidéo + Format 9:16 + Veo 3.1 - Lite",
                image: "/images/formation/google-flow/03-configuration-video-9-16.png",
                badges: ["Vidéo", "9:16", "Veo 3.1 - Lite (8s • 10 crédits)"],
                desc: "Ouvrez le panneau de réglages en bas et activez impérativement ces 3 options : **Vidéo** (au lieu d'Image), format vertical **9:16** et modèle **Veo 3.1 - Lite**.",
                hint: "Vérifiez toujours ces 3 réglages avant de lancer afin de ne pas gaspiller de crédits sur le mauvais format."
              },
              {
                title: "Ouvrir le menu d'importation",
                image: "/images/formation/google-flow/04-menu-importer-image.png",
                badges: ["Icône +", "Importer"],
                desc: "En haut de l'écran, appuyez sur l'icône **+**, puis sélectionnez **Importer**."
              },
              {
                title: "Téléverser votre photo 9:16 depuis la galerie",
                image: "/images/formation/google-flow/05-chargement-image-galerie.png",
                badges: ["Galerie mobile", "Chargement 100 %"],
                desc: "Sélectionnez votre image verticale 9:16 dans la galerie de votre téléphone et attendez que le chargement atteigne 100 %."
              },
              {
                title: "Vérifier la photo sur le canevas",
                image: "/images/formation/google-flow/06-image-prete-canevas.png",
                badges: ["Photo chargée"],
                desc: "Votre photo source apparaît désormais sous forme de vignette directement sur votre espace de travail."
              },
              {
                title: "Attacher l'image, coller le prompt et générer",
                image: "/images/formation/google-flow/07-coller-prompt-generer.png",
                badges: ["Photo attachée", "Coller le prompt", "Flèche ➔"],
                desc: "Touchez votre image pour l'accrocher dans la barre inférieure (petite vignette avec une croix), collez votre prompt anglais issu de Gemini, puis appuyez sur la **flèche d'envoi (➔)**."
              },
              {
                title: "Réceptionner votre clip généré",
                image: "/images/formation/google-flow/08-video-generee-canevas.png",
                badges: ["Bouton Play ▶"],
                desc: "Après quelques instants de calcul, votre clip vidéo animé apparaît à côté de l'image source avec l'icône **Play (▶)**."
              },
              {
                title: "Contrôler le mouvement et le son en plein écran",
                image: "/images/formation/google-flow/09-lecteur-video-plein-ecran.png",
                badges: ["Plein écran", "Vérification audio"],
                desc: "Ouvrez la vidéo en plein écran et lancez la lecture pour vérifier que les expressions, les mouvements et la voix parlée sont propres sur toute la durée des 8 secondes."
              },
              {
                title: "Télécharger la vidéo MP4 sur votre téléphone",
                image: "/images/formation/google-flow/10-telecharger-video-mp4.png",
                badges: ["Menu ⋮", "Télécharger la vidéo"],
                desc: "Touchez l'icône d'options en haut à droite du lecteur puis choisissez **Télécharger la vidéo**. Votre fichier MP4 est immédiatement enregistré dans votre galerie."
              }
            ],
            actionSummary: "Générez vos **3 premiers clips de 8 secondes** sur Google Flow, téléchargez-les en MP4 puis assemblez-les sur **CapCut** ou **YouCut** avec votre signature de chaîne en `9:16 — 1080p`.",
            checklist: [
              "Google Flow bien réglé sur Vidéo, format 9:16 et Veo 3.1 - Lite",
              "Photo source bien rattachée dans la barre du bas avant d'envoyer le prompt",
              "Tous les clips MP4 de votre épisode sont vérifiés et enregistrés",
              "Assemblage final exporté en 9:16 (1080p) avec votre signature discrète en haut"
            ],
            tip: "Placez toujours votre signature de chaîne dans un coin supérieur : le bas de l'écran est souvent recouvert par la description et les boutons sur TikTok et Reels."
          }
        ]
      },
      {
        id: "vch3",
        chapterNumber: 3,
        title: "Étape 3 : La Stratégie de Publication & Croissance sur les Réseaux",
        locked: false,
        pages: [
          {
            pageNumber: 5,
            title: "3.1 Le Rythme Quotidien, les Hashtags Stratégiques & Le Tremplin Storytelling",
            heroImage: "/images/formation/lessons/video_etape3_croissance_reseaux.jpg",
            type: "step",
            content: `### La méthode pour propulser vos vidéos et bâtir une audience solide

Même la vidéo la plus réussie passera inaperçue si elle est publiée sans méthode. Pour que les algorithmes de **TikTok, Facebook Reels et YouTube Shorts** mettent vos créations en avant auprès de centaines de milliers de spectateurs, vous devez combiner **régularité, bons horaires et descriptions propres**.

---

#### 1. Le rythme indispensable : au minimum 1 vidéo par jour

Ne laissez jamais votre chaîne s'endormir. Publier **au moins une vidéo chaque jour** envoie un signal clair à l'algorithme prouvant que votre compte est sérieux et dynamique. Mieux vaut tenir **1 vidéo par jour tous les jours** que d'en publier 3 en un week-end puis de disparaître pendant une semaine.

#### 2. Les 2 créneaux horaires d'or

Pour maximiser vos chances dès la mise en ligne, privilégiez l'une de ces deux plages horaires :

* **Le créneau de la journée (\`08h00 à 13h00\`)** : temps fort du réveil, des trajets et de la pause de midi ; l'algorithme dispose ensuite de toute la journée pour diffuser votre vidéo jusqu'au pic du soir.
* **Le grand pic du soir (\`20h00 à 22h00\`)** : les spectateurs sont posés et détendus chez eux, disponibles pour regarder des feuilletons jusqu'au bout, commenter et s'abonner.

#### 3. L'art des 4 à 5 hashtags ciblés sous votre description

Sous votre description, **les hashtags servent de boussole à l'algorithme** pour comprendre exactement à quel public présenter votre vidéo. Mais évitez le piège classique de coller 20 à 30 hashtags dans tous les sens : cela brouille la plateforme. Limitez-vous toujours à **4 ou 5 hashtags précis** :

1. **Votre hashtag signature** *(ex : \`#NomDeVotreChaine\`)* pour relier tous vos épisodes entre eux.
2. **Un ou deux hashtags d'émotion et de thème** *(ex : \`#HistoireVraie\`, \`#Suspense\`, \`#Drame\`)*.
3. **Un hashtag de niche technologique** *(ex : \`#AnimationIA\` ou \`#VideoIA\`)* très recherché actuellement.
4. **Un hashtag de découverte** *(ex : \`#PourToi\` ou \`#ReelsViral\`)* pour favoriser la diffusion globale.

#### 4. La règle des 3 secondes et des 15 premières minutes

* **Les 3 premières secondes** : aucune introduction lente ni logo immobile au début ! Entrez immédiatement dans le vif de l'émotion ou d'une réplique forte afin de garder le spectateur jusqu'à la fin (*watch time*).
* **Les 15 premières minutes** : juste après la mise en ligne, répondez avec chaleur aux premiers commentaires. Cela relance les notifications et indique aux algorithmes que votre vidéo suscite un vif intérêt.

#### 5. Alternez deux formats vidéo complémentaires

* **L'Épisode Feuilleton (20 à 45 secondes)** : une vraie scène dramatique qui se termine sur un *cliffhanger* pour inciter à s'abonner.
* **La Pépite Courte (10 à 15 secondes)** : une action rapide ou une réplique qui claque pour déclencher facilement de nombreux commentaires et partages.

Retrouvez ci-dessous votre tableau de bord récapitulatif avec **la formule de hashtags prête à copier** :

[[DIAGRAM:video-growth-kit]]

---

#### Pour aller plus loin : La Bande Dessinée & le Storytelling

Une belle vidéo attire immédiatement l'attention, mais ce sont **des scénarios solides, le ralenti narratif et la cohérence parfaite de vos personnages** qui créent une véritable communauté passionnée sur le long terme. Si vous souhaitez maîtriser toute la méthode complète du storytelling et des bandes dessinées illustrées, découvrez la Formation 1 ci-dessous :`,
            promoButton: {
              text: "Découvrir la Formation BD",
              bookId: "livre-bd-storytelling"
            },
            actionSummary: "Publiez votre **première vidéo 9:16** dès le prochain créneau d'or (`08h–13h` ou `20h–22h`) accompagnée de vos 4 à 5 hashtags ciblés, puis restez disponible 15 minutes pour répondre aux premiers commentaires.",
            checklist: [
              "Publier au minimum 1 vidéo par jour sans casser votre régularité",
              "Choisir l'un des 2 créneaux horaires d'or (08h–13h ou 20h–22h)",
              "Placer sous la description exactement 4 à 5 hashtags ciblés (jamais 20+)",
              "Captiver dès les 3 premières secondes et répondre aux commentaires pendant 15 minutes"
            ],
            tip: "La constance et la précision bâtissent les plus grandes pages : une vidéo quotidienne publiée aux bonnes heures avec des hashtags propres finit toujours par décoller."
          }
        ]
      }
    ]
  }
];

export const DUO_PACK = {
  id: "pack-duo-mr-ben",
  title: "Pack VIP Duo : BD Storytelling + Vidéos IA",
  subtitle: "L'intégrale des deux méthodes complètes de Mr Ben",
  price: 4600,
  originalPrice: 5600,
  discount: "1 000 FCFA d'économie",
  badge: "Offre Duo",
  includes: [
    "Accès complet à la Formation 1 (BD & Storytelling)",
    "Accès complet à la Formation 2 (Vidéos Virales avec l'IA)",
    "Tous les Prompts Masters et ressources officielles de Mr Ben"
  ]
};
