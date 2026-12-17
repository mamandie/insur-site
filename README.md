# INSÛR Sécurité Privée

Site vitrine français responsive, avec vidéo d’accueil, thème sombre/clair persistant, sept pages métiers, secteurs, présentation, engagements, contact et devis.

## Développement

```sh
npm install
npm run dev
npm run build
npm start
```

Stack : React / TypeScript / Vinext / Vite, Cloudflare Worker. Le dossier `public` de CE projet ne contient que les ressources destinées au site. Ne jamais copier le business plan qui se trouve dans le dossier `../public` du workspace.

## Déploiement sur l’hébergement web OVH

Le mode OVH utilise un export statique Next.js et une API PHP, sans serveur Node.js.
Il préserve les sources et le mode de compilation Vinext de l’aperçu existant.

```sh
npm run build:ovh
npm run check:ovh
```

Le paquet `outputs/insur-ovh.zip` contient un dossier `www` à transférer sur OVH,
un exemple de configuration privée des formulaires et les instructions de transfert.
Voir [le guide OVH](ovh/DEPLOIEMENT.md). L’envoi réel et l’indexation restent désactivés
par défaut, comme dans l’aperçu. Le guide explique leur activation séparée.

Le workflow GitHub Actions `deploy-ovh.yml` automatise ces étapes puis le transfert
SFTP lors d’un push sur `prod` ou d’un lancement manuel depuis cette branche.
Activer SFTP sur OVH et ajouter le secret GitHub `OVH_SFTP_PASSWORD` pour le mettre
en service ; voir le guide ci-dessus. Aucun mot de passe ne doit être commité.

## Activer l’envoi des formulaires

Le Worker valide la saisie côté serveur, le consentement, l’origine, la taille des données et un champ antispam. Il limite également les envois par IP en mémoire (protection indicative par instance, pas une limite globale persistante).

Configurer les variables d’environnement Sites avant le déploiement :

- `RESEND_API_KEY` : secret de l’API Resend.
- `CONTACT_TO` : adresse professionnelle destinataire confirmée.
- `CONTACT_FROM` : expéditeur vérifié chez Resend.

Ne jamais placer de secret dans les fichiers, le navigateur ou Git. Sans cette configuration, l’API retourne explicitement 503, le site ne prétend pas avoir envoyé de message et propose d’enregistrer la demande sur l’appareil. Tester ensuite une livraison réelle à l’adresse validée. Pour une protection antispam à grande échelle, ajouter une limite durable et un challenge adapté avant ouverture publique.

## À valider avant publication publique

- Coordonnées professionnelles (e-mail, téléphone et siège), immatriculation et responsable de publication.
- Logo officiel du document graphique : le PDF « logo et carte professionnel(1).pdf » n’était pas présent. Le logo PNG fourni est conservé sans modification de sa forme ni de ses couleurs.
- Prestations et éventuelles autorisations, notamment protection rapprochée et transport de fonds.
- Harmonisation de la palette et distinction des signatures institutionnelles.
- Mentions légales, politique de confidentialité, prestataire d’envoi et durée de conservation.
- Droits sur les visuels et la vidéo fournis. Les photos sont présentées comme des illustrations, pas comme des références clients ou une preuve de moyens détenus.

## Référencement naturel (SEO)

Le domaine officiel prévu est `https://insur.sn`. Cette configuration ne déploie pas le site et ne modifie pas les DNS. L’aperçu ChatGPT Sites reste privé.

Le catalogue `lib/page-catalog.ts` décrit les 16 pages ; il alimente la navigation, les métadonnées, les fils d’Ariane et le sitemap. Les responsabilités SEO sont séparées dans `lib/seo/` : configuration, métadonnées, données structurées, découverte et règles HTTP. Les composants de présentation réutilisent les styles et tokens du design system.

Chaque page possède un titre et une description uniques, une URL canonique, des balises Open Graph et Twitter. Les graphes JSON-LD décrivent l’organisation, le site, la page, les fils d’Ariane et les sept prestations. Aucune note, qualification, adresse détaillée, coordonnée ou plage horaire non confirmée n’a été ajoutée. Le type `Organization` est utilisé tant que les informations nécessaires à une fiche locale complète ne sont pas confirmées.

Les images WebP disposent de variantes 480, 800 et 1200 pixels, de dimensions intrinsèques, d’un texte alternatif et d’un chargement différé hors du premier écran. Les bannières sont prioritaires ; le titre animé reste lisible sans JavaScript. La carte de partage utilise le logo fourni et la palette existante.

### Configuration d’indexation

Deux variables publiques sont lues à la compilation (shell ou fichiers `.env` de Vite). Voir `.env.example` :

- `SITE_URL=https://insur.sn` : origine officielle HTTPS, sans chemin.
- `SEO_INDEXABLE=false` : valeur par défaut pour l’aperçu privé.

Pour le lancement sur le domaine public, compiler avec :

```sh
SITE_URL=https://insur.sn SEO_INDEXABLE=true npm run build
```

En mode public, `/sitemap.xml` contient les 14 pages indexables et `/robots.txt` annonce ce sitemap. Les mentions légales et la confidentialité restent exclues car leur contenu est préparatoire. Modifier leur indicateur `indexable` dans le catalogue après validation. Aucun `lastmod` artificiel n’est généré.

En mode aperçu, toutes les pages portent `noindex, follow` et le sitemap est vide. Les moteurs peuvent lire la directive : `robots.txt` ne bloque pas les pages. Les API, pages d’erreur et domaines d’aperçu portent aussi un en-tête HTTP `X-Robots-Tag: noindex, follow`. Les pages connues avec une barre finale redirigent en 308 sans perdre les paramètres. Les variantes HTTP et `www.insur.sn` redirigent vers HTTPS sans `www` lorsque ces hôtes sont raccordés au Worker ; leur DNS et leur certificat restent à configurer chez l’hébergeur.

### Vérifications reproductibles

Node.js >= 22.13 est requis par le projet.

```sh
npm run typecheck
npm test
npm run build
npm start
# Dans un second terminal :
npm run audit:seo -- http://127.0.0.1:8787
```

Après une compilation avec `SEO_INDEXABLE=true`, utiliser :

```sh
npm run audit:seo -- http://127.0.0.1:8787 --public-metadata
```

L’audit examine le HTML réellement rendu des 16 pages : titres, descriptions, canoniques, partages sociaux, H1 unique, langue, images et JSON-LD. Il contrôle aussi robots.txt, sitemap.xml, ressources, redirections et réponses 404. Les tests couvrent les règles d’indexation, les domaines alternatifs, la cohérence des graphes et la sérialisation sûre du JSON-LD. `npm run assets:seo` régénère les variantes et les ressources de partage à partir des originaux.

### À effectuer lors du lancement public

Raccorder le domaine et HTTPS à l’hébergement choisi, publier la compilation publique, puis relancer l’audit contre `https://insur.sn`. Valider la propriété du domaine dans Google Search Console, soumettre `/sitemap.xml`, inspecter des URL représentatives et contrôler les données structurées avec les outils Google. Mesurer ensuite les Core Web Vitals sur le site accessible ; aucun score Lighthouse, résultat terrain, indexation ou classement Google n’est garanti par ces modifications.

Pour le référencement local, confirmer les coordonnées professionnelles et l’adresse avant de compléter une fiche Google Business Profile et son balisage. Les pages juridiques et l’envoi réel des formulaires doivent également être finalisés avant ouverture commerciale.

## Visuels générés

Outil intégré ImageGen utilisé pour les quatre visuels manquants. Fichiers livrés dans `public/images/` : `cynophile.webp`, `industrie.webp`, `port.webp`, `incendie.webp`.

Briefs utilisés (photographies éditoriales réalistes, contexte sénégalais, sans texte, logo ni armes) :
- Cynophile : agent de sécurité sénégalais en uniforme marine avec un berger allemand calme devant un immeuble professionnel à Dakar.
- Industrie : installation industrielle et minière au Sénégal, professionnel africain avec casque, lumière naturelle et palette gris/marine.
- Port : port commercial ouest-africain, grues, conteneurs, navire et agent africain vu de dos, palette marine/argentée.
- Incendie : professionnel africain de prévention incendie inspectant un extincteur rouge dans un bureau moderne de Dakar.

Les autres visuels et la vidéo proviennent des ressources fournies dans le workspace. Les images sont optimisées en WebP et le logo conserve son intégrité visuelle.
