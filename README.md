# 🎯 Quiz Battle

Un quiz multijoueur en ligne « comme Kahoot » : chacun joue sur son propre téléphone,
rejoint une partie avec un pseudo et un avatar emoji, et s'affronte sur 30 questions.

- **Aucun compte nécessaire** pour les joueurs — juste un pseudo.
- 5 types de questions : QCM, Vrai/Faux, Image/emoji à deviner, Mettre dans l'ordre, Réponse à taper.
- Score : **10 pts** par bonne réponse + **bonus de vitesse** + **bonus de série**.
- Thèmes au choix ou **Mélangé**.
- Liste des parties ouvertes à rejoindre d'un clic, ou code à 4 lettres.

Technos : site statique (HTML/CSS/JS) sur **GitHub Pages** + **Firebase Realtime Database**
(synchronisation temps réel) avec **authentification anonyme**.

---

## ⚙️ Configuration Firebase (à faire une seule fois, ~5 min)

1. Va sur **https://console.firebase.google.com** → **Ajouter un projet** (ou « Create a project »).
   Donne-lui un nom (ex. `quiz-battle`), tu peux désactiver Google Analytics. Crée le projet.

2. **Realtime Database** : menu de gauche → **Créer** / Build → **Realtime Database** →
   **Créer une base de données** → choisis l'emplacement **europe-west1 (Belgique)** →
   démarre en **mode test** (« Start in test mode »). On remplacera les règles juste après.

3. **Règles de sécurité** : onglet **Règles** de la Realtime Database, remplace tout par :

   ```json
   {
     "rules": {
       "games":   { ".read": "auth != null", ".write": "auth != null" },
       "lobbies": { ".read": "auth != null", ".write": "auth != null" }
     }
   }
   ```
   Clique **Publier**. (Lecture/écriture réservées aux visiteurs connectés — ici en anonyme.)

4. **Authentification anonyme** : menu → **Authentication** → **Commencer** →
   onglet **Sign-in method** → active **Anonyme** (Anonymous) → Enregistrer.

5. **Récupère la config** : ⚙️ (en haut à gauche) → **Paramètres du projet** →
   onglet **Général** → section **Vos applications** → clique l'icône **Web `</>`** →
   donne un surnom, enregistre. Firebase affiche un bloc `const firebaseConfig = { ... }`.
   **Copie ces valeurs** dans [`js/firebase-config.js`](js/firebase-config.js).

   > ⚠️ Vérifie que `databaseURL` est bien présent (il ressemble à
   > `https://TON-PROJET-default-rtdb.europe-west1.firebasedatabase.app`).
   > S'il manque, ajoute-le à la main (visible dans l'onglet Realtime Database, en haut).

Ces clés **ne sont pas secrètes** : elles identifient le projet côté navigateur.
La sécurité vient des règles ci-dessus.

---

## 🚀 Déploiement (GitHub Pages)

Le site est déjà publié automatiquement depuis la branche `main`
(**Settings → Pages → Source : branch `main` / root**).

Après chaque modification :
```bash
git add -A && git commit -m "maj" && git push
```
La nouvelle version est en ligne ~1 minute plus tard.

---

## 🎮 Comment jouer

1. Ouvre l'URL du site, saisis un **pseudo** et choisis un **avatar**.
2. **Créer une partie** : choisis un thème → tu obtiens un **code à 4 lettres**. Partage-le.
3. Les autres ouvrent le site, cliquent **Rejoindre**, voient ta partie dans la liste
   (ou tapent le code), et te rejoignent dans le **salon**.
4. L'hôte clique **Démarrer**. Tout le monde répond en même temps, le plus vite possible.
5. Classement entre chaque question, **podium** à la fin !

---

## 📁 Structure

```
index.html              page unique (tous les écrans)
css/style.css           style
js/firebase-config.js   TA config Firebase (à remplir)
js/questions.js         banque de questions + types
js/app.js               logique de jeu + synchro Firebase
```

### Ajouter des questions
Ouvre `js/questions.js` et ajoute des entrées dans la catégorie voulue. Formats :
- QCM : `{ type:"qcm", q:"…", choices:["a","b","c","d"], answer:0 }`
- Vrai/Faux : `{ type:"truefalse", q:"…", answer:true }`
- Image/emoji : `{ type:"image", q:"…", visual:"🇫🇷", choices:[…], answer:1 }`
- Dans l'ordre : `{ type:"order", q:"…", items:["1er","2e","3e","4e"] }` (ordre correct)
- À taper : `{ type:"type", q:"…", accept:["réponse","variante"] }`

> Note : les thèmes seuls proposent autant de questions qu'ils en contiennent ;
> **Mélangé** atteint toujours 30 questions en piochant partout.
