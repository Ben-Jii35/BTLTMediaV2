# BTLTMedia

Site vitrine de BTLTMedia, en HTML, CSS et JavaScript, sans installation ni compilation. Ouvrir `index.html` dans un navigateur suffit pour le prévisualiser.

## Fichiers

- `index.html` : la page d'accueil et tous ses textes.
- `assets/css/site.css` : tous les styles. La couleur du logo est la variable `--y`, en haut du fichier : la changer suffit, l'objectif 3D compris.
- `assets/js/site.js` : lien actif de la barre de navigation, menu mobile et place de l'image de l'objectif.
- `assets/js/objectif.js` : l'objectif 3D de l'accueil, qui se démonte puis s'ouvre sur la suite de la page.
- `assets/js/bagues.js` : l'objectif vu de côté, dont les bagues tournent pour présenter les vidéos, la publicité et les quatre étapes. `PL` donne la part du défilement de chaque bloc de texte.
- `assets/js/vendor/three-r160.min.js` : bibliothèque 3D three.js (licence MIT).
- `assets/fonts/` : police Archivo (licence SIL OFL).

L'image `assets/img/objectif.webp` montre l'objectif dès l'arrivée. La 3D se prépare pendant ce temps, puis prend sa place. Si l'objectif change dans `objectif.js`, refaire cette image.

Après un changement dans un fichier CSS ou JavaScript, augmenter le numéro `?v=` de ce fichier dans `index.html` : les visiteurs reçoivent la nouvelle version tout de suite.

Le site ne charge aucun fichier depuis un service tiers. Sans WebGL, ou si le visiteur a demandé moins d'animations, la page s'affiche en version simple, sans 3D.

## Vidéo de présentation

La vidéo n'est téléchargée qu'au clic, elle ne ralentit donc pas l'arrivée sur la page. Pour la changer (par exemple avec une autre voix), remplacer ces fichiers en gardant leurs noms :

- `assets/video/presentation.mp4` : la vidéo, compressée pour le web.
- `assets/video/presentation-telephone.mp4` : la version verticale, lue sur les téléphones tenus droits.
- `assets/img/video-affiche.webp` et `video-affiche-telephone.webp` : les images affichées avant la lecture.

Compression utilisée, à partir du fichier d'origine :

```
ffmpeg -i original.mp4 -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart presentation.mp4
ffmpeg -i original-vertical.mp4 -vf scale=810:-2 -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart presentation-telephone.mp4
```

Les paroles sont incrustées dans l'image, il n'y a donc pas de fichier de sous-titres. Les deux versions doivent garder les mêmes repères de temps : si le téléphone est tourné, la lecture reprend au même moment dans l'autre format.

Dans `index.html`, augmenter aussi le numéro `?v=3` après les noms des fichiers, pour que les visiteurs ne gardent pas l'ancienne vidéo en mémoire. Si la durée change, corriger aussi « 50 s » dans `index.html`.

## Contact

Il n'y a pas de formulaire : les visiteurs écrivent à `contact@btlt-media.fr` ou sur Instagram. La boîte `contact@btlt-media.fr` doit exister et être relevée.

## À compléter avant la mise en ligne définitive

- `mentions-legales.html` : SIREN / RNE, crédits des visuels, médiateur si des particuliers sont clients.
- `politique-de-confidentialite.html` : durée de conservation des journaux de connexion chez l'hébergeur.
- `conditions-generales-de-vente.html` : modèle à compléter et à faire relire. Aucune page n'y renvoie pour l'instant.

## Référencement

Le domaine canonique est `https://btlt-media.fr/`. Après publication sur ce domaine, vérifier que `/robots.txt` et `/sitemap.xml` répondent, puis envoyer le sitemap dans Google Search Console.
