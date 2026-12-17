# Déploiement INSÛR sur OVH Startup

Ce paquet est destiné à l’hébergement web mutualisé PHP d’OVH, sans Node.js ni SSH.
Il contient un export HTML/CSS/JavaScript du site existant et une API PHP pour les
formulaires. La version Vinext/Cloudflare du projet reste disponible séparément.

## Préparation et contenu

Depuis le projet, utiliser `npm run build:ovh` (Node.js >= 22.13, dépendances installées,
PHP 8.2+ pour les contrôles et `zip` pour l’archive). Le paquet est généré dans
`outputs/insur-ovh.zip`. Le script utilise un répertoire de compilation isolé et
n’embarque ni le code source, ni les dépendances, ni les secrets du projet.

Par défaut, le site reste en `noindex`, comme l’aperçu existant. Lorsque les contenus
et le lancement public sont validés, reconstruire avec :

```sh
SEO_INDEXABLE=true npm run build:ovh
```

## Connexion et transfert

- Hôte : `ftp.cluster130.hosting.ovh.net`
- Utilisateur : `uebznic`
- Mot de passe : celui du compte FTP, à saisir uniquement dans le client FTP.
- Répertoire distant : `www` (à l’intérieur du répertoire personnel OVH).
- L’offre Startup ne comprend pas de terminal SSH, mais permet SFTP sur le port 22.
  Dans FTP-SSH, descendre à « Utilisateurs FTP et SSH », modifier `uebznic`, choisir
  « FTP et SFTP », puis valider. Utiliser SFTP pour le transfert chiffré.
  Voir [la procédure OVH](https://docs.ovhcloud.com/fr/guides/web-cloud/web-hosting/enable-sftp).

## Déploiement automatique avec GitHub Actions

Le workflow `.github/workflows/deploy-ovh.yml` construit et vérifie le site à chaque
push sur la branche `prod` du dépôt `mamandie/insur-site`. Il transfère ensuite
uniquement les fichiers compilés dans le dossier distant `www`, en SFTP.

Configuration à réaliser une seule fois :

1. Activer « FTP et SFTP » pour l’utilisateur `uebznic` dans OVH, comme indiqué ci-dessus.
2. Sur GitHub, ouvrir le dépôt, puis Settings → Secrets and variables → Actions.
3. Choisir « New repository secret » et créer **`OVH_SFTP_PASSWORD`** avec le mot
   de passe FTP/SFTP OVH. Ne pas utiliser le mot de passe du compte client OVH.
4. Ouvrir Actions → « Déployer INSÛR sur OVH » → Run workflow, choisir `prod`, lancer.
5. Contrôler le résultat du workflow et le site sur `https://insur.sn`.

Ensuite, un push sur `prod` lance automatiquement les contrôles et le transfert.
Un lancement manuel depuis une autre branche ne publie rien. Le workflow ne
transmet aucun secret au processus de compilation et utilise des actions
officielles épinglées à leur commit. La clé publique SFTP est épinglée dans
`ovh/known_hosts` (relevée sans authentification le 17 décembre 2026, confiance
initiale à vérifier auprès d’OVH si nécessaire). Un changement de clé bloque le
transfert ; ne pas désactiver sa vérification pour le contourner.

Le transfert met à jour les fichiers du site sans supprimer les autres fichiers
distants ni les anciens fichiers de ressources. Une page supprimée du projet
doit donc être retirée séparément du serveur. Le fichier privé des formulaires,
placé hors de `www`, n’est pas géré par ce workflow.

Les formulaires restent à configurer selon la section ci-dessous. L’indexation
Google reste désactivée tant que la variable GitHub Actions `SEO_INDEXABLE` n’a
pas la valeur `true` lors d’une nouvelle compilation et d’un nouveau déploiement.

## Transfert manuel facultatif

1. Décompresser l’archive sur l’ordinateur.
2. Sauvegarder le contenu actuel du dossier distant `www` avant remplacement.
3. Transférer **le contenu du dossier local `www`**, y compris le fichier caché
   `.htaccess`, dans le dossier distant `www`. Ne pas imbriquer `www/www`.
4. Si une page d’attente `index.php` existe, la renommer en sauvegarde hors `www`
   après l’avoir conservée : la page d’accueil de ce paquet est `index.html`.
5. Ne pas transférer `LISEZ-MOI.md` ni `insur-config.php.example` dans `www`.

Les domaines `insur.sn` et `www.insur.sn` doivent tous deux pointer vers ce dossier,
avec un certificat SSL actif pour chacun. Apache redirige HTTP et `www` vers
`https://insur.sn` et sert les pages sans extension. Aucun module WordPress n’est requis.

## Formulaires

Sans configuration, les formulaires renvoient une erreur 503 explicite et proposent
de conserver la demande sur l’appareil. Aucun faux succès n’est affiché.

Pour activer l’envoi réel :

1. Confirmer l’adresse professionnelle destinataire et le domaine expéditeur chez Resend.
2. Copier `insur-config.php.example` vers `insur-config.php` sur l’ordinateur.
3. Renseigner la clé API, le destinataire et l’expéditeur vérifié.
4. Transférer `insur-config.php` **à côté du dossier distant `www`, jamais dedans**.
5. Régler ses permissions sur `600` si le client le permet.
6. Vérifier PHP 8.2 ou supérieur, les extensions cURL et mbstring, et le droit
   d’écriture dans le répertoire personnel pour la limitation de fréquence.
7. Envoyer une vraie demande de test et vérifier sa réception, une fois autorisé.

La limitation de fréquence conserve pendant un jour environ des empreintes HMAC
d’adresses IP et des horodatages, hors de `www`, sans le contenu des demandes.

## Contrôles après transfert

Vérifier l’accueil, les 16 pages, les images et la vidéo, les thèmes, le menu mobile,
le choix d’expertise dans le devis et une URL inexistante (statut 404).
Vérifier `http://insur.sn` et `https://www.insur.sn` : ils doivent rediriger vers
`https://insur.sn`, en conservant le chemin et les paramètres.
Depuis le projet, lancer `npm run audit:seo -- https://insur.sn` pour le paquet par
défaut, ou ajouter `--public-metadata` pour un paquet compilé avec indexation active.

Les informations professionnelles, les pages juridiques et l’envoi réel restent à
finaliser comme indiqué dans le README du projet. Ce paquet n’invente aucune
coordonnée. Les contrôles locaux ne prouvent pas qu’un transfert a eu lieu : la
configuration Apache, HTTPS et la livraison des e-mails doivent être vérifiées sur OVH.
