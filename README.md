# MD-to-PDF Stylist

Outil web **100 % local** qui convertit un fichier Markdown en document HTML/CSS soigné à l'aide d'un modèle de langage exécuté en local via **Ollama**, avec aperçu en direct et export PDF. Aucune donnée ne quitte la machine.

Direction artistique de l'interface : **néo-brutalisme** (bordures noires épaisses, ombres dures décalées, aplats saturés, typographie bold).

---

## Lancer le projet

**Prérequis :** [Ollama](https://ollama.com) installé avec au moins un modèle.

```bash
ollama pull qwen2.5      # modèle conseillé (ou mistral / llama3.2)
```

**Démarrage :**

```bash
# dans le dossier du projet
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000`.

> Important : lancer l'application via un serveur local (et non en ouvrant le fichier en `file://`), sinon Ollama refuse la requête (CORS). Au besoin : `OLLAMA_ORIGINS="*" ollama serve`.

---

## Fonctionnalités demandées (énoncé)

Les quatre étapes du sujet sont couvertes :

1. **Dropzone & UI** — zone de glisser-déposer pour un fichier `.md` (ou clic pour parcourir), plus le choix du style des tableaux : cinq thèmes professionnels prédéfinis (Corporate, Minimal, Éditorial, Classique, Élégant) et un champ libre d'instructions de style.
2. **Lecture & Prompting** — le fichier est lu en texte brut avec l'API JavaScript `FileReader`. Un prompt système demande ensuite au modèle de convertir ce Markdown en **HTML sémantique** (`<table>`, `<thead>`, `<tbody>`, `<th>`, `<td>`) en intégrant tout le CSS dans une balise `<style>`.
3. **Aperçu dynamique** — la réponse de l'IA est injectée dans la zone `#preview` (via une `<iframe>` isolée, pour éviter toute fuite de styles vers l'interface) afin d'obtenir un rendu visuel immédiat.
4. **Génération PDF** — un bouton déclenche l'export PDF depuis le JavaScript (voir la note technique en fin de document).

---

## Fonctionnalités ajoutées

Au-delà de l'énoncé, plusieurs fonctionnalités ont été développées :

- **Comparateur de modèles** — un menu déroulant permet de choisir le modèle Ollama utilisé (`qwen2.5`, `mistral`, `llama3.2`). On peut ainsi générer le même document avec plusieurs modèles et comparer les rendus. Le modèle utilisé est tracé dans l'historique.
- **Bouton « Variante »** — repart du document déjà généré et demande au modèle une déclinaison de style (palette, bordures, densité) en conservant exactement le même contenu et la même structure de tableaux. Concrétise une démarche d'itération.
- **Édition par instruction** — un champ de texte permet de modifier le document en langage naturel (ex. « agrandis les titres », « mets les totaux en gras »). Le modèle applique la modification demandée et garde le reste identique. Les éditions s'enchaînent.
- **Historique (`localStorage`)** — chaque génération réussie est sauvegardée (nom du fichier, modèle, thème ou type, instructions de style, latence, date) et persiste après fermeture du navigateur. Un clic sur une entrée recharge le rendu **et restaure les options choisies** (modèle, thème, instructions). Suppression unitaire ou vidage complet possibles.
- **Affichage de la latence** — le temps de réponse du modèle est affiché après chaque génération.

---

## Architecture

Le code est organisé de façon modulaire, **une fonctionnalité par fichier**, autour d'un namespace global partagé `App` :

| Fichier        | Rôle |
|----------------|------|
| `index.html`   | Structure de la page |
| `styles.css`   | Direction artistique néo-brutaliste |
| `core.js`      | Tronc commun : état partagé, lecture du fichier, thèmes, moteur de génération, aperçu, export |
| `models.js`    | Comparateur de modèles (liste + menu déroulant) |
| `variant.js`   | Bouton « Variante » |
| `edit.js`      | Édition du document par instruction |
| `history.js`   | Historique en `localStorage` |

Les fichiers de fonctionnalité s'enregistrent sur `App` ; le tronc commun les appelle au moment voulu. Retirer un module ne casse pas le reste de l'application.

---

## Note technique sur l'export PDF

L'énoncé suggérait `html2pdf.js`. Cette piste a été implémentée et testée, mais `html2canvas` (le moteur de rasterisation derrière `html2pdf`) produisait des pages blanches ou mal rendues sur le CSS généré dynamiquement par l'IA.

L'export a donc été basculé sur **l'impression native du navigateur** : le document stylé est ouvert dans un nouvel onglet puis envoyé à l'impression, avec « Enregistrer au format PDF » comme destination. Avantages :

- rendu **fiable** et **identique à l'aperçu** (c'est le moteur du navigateur qui rend la page) ;
- PDF en **texte vectoriel** (sélectionnable, net), et non une image rasterisée.

L'export reste bien déclenché depuis le JavaScript, conformément à l'objectif de l'étape 4.