# 🎯 Quiz Battle

Un quiz multijoueur en ligne « comme Kahoot » : chacun joue sur son propre téléphone,
rejoint une partie avec un pseudo et un avatar emoji, et s'affronte sur 30 questions.

**✨ Aucun compte, aucune installation, aucune limite d'âge — pour toi comme pour les joueurs.**

**🌐 Le site : https://chloeplanas34-creator.github.io/quiz-battle/**

- 5 types de questions : QCM, Vrai/Faux, Image/emoji à deviner, Mettre dans l'ordre, Réponse à taper.
- Score : **10 pts** par bonne réponse + **bonus de vitesse** + **bonus de série**.
- Thèmes au choix ou **Mélangé**.
- Liste des parties ouvertes à rejoindre d'un clic, ou code à 4 lettres.

## 🔧 Comment ça marche (technique)

- Site **100 % statique** (HTML/CSS/JS) hébergé gratuitement sur **GitHub Pages**.
- La synchronisation temps réel entre les téléphones passe par **[ntfy.sh](https://ntfy.sh)**,
  un service de messagerie public, gratuit et **sans compte**. Les messages voyagent en HTTPS,
  donc ça marche sur tous les réseaux (wifi, 4G…).
- **L'hôte** (celui qui crée la partie) fait autorité : il tient le score, valide les réponses
  et diffuse l'état du jeu. Les joueurs envoient leurs réponses.

> 🔒 **Vie privée** : les « topics » ntfy sont publics. Pour un quiz entre amis/famille c'est
> sans importance, mais n'y fais pas passer d'informations sensibles. L'étiquette unique de
> l'app (`TAG` dans `js/config.js`) évite de croiser les parties d'autres personnes.

## 🚀 Déploiement (GitHub Pages)

Le site est publié automatiquement depuis la branche `main`
(**Settings → Pages → branch `main` / root**). Après une modification :
```bash
git add -A && git commit -m "maj" && git push
```
La nouvelle version est en ligne ~1 minute plus tard.

## 🎮 Comment jouer

1. Ouvre l'URL du site, saisis un **pseudo** et choisis un **avatar**.
2. **Créer une partie** : choisis un thème → tu obtiens un **code à 4 lettres**. Partage-le.
3. Les autres ouvrent le site, cliquent **Rejoindre**, voient ta partie dans la liste
   (ou tapent le code), et te rejoignent dans le **salon**.
4. L'hôte clique **Démarrer**. Tout le monde répond le plus vite possible.
5. Classement entre chaque question, **podium** à la fin !

> ℹ️ L'hôte doit garder son onglet ouvert pendant toute la partie (c'est lui le « moteur »).

## 📁 Structure

```
index.html            page unique (tous les écrans)
css/style.css         style
js/config.js          réglages réseau (service ntfy + étiquette unique)
js/net.js             petit client ntfy (publier / s'abonner)
js/questions.js       banque de questions + types
js/app.js             logique de jeu + synchro temps réel
```

### Ajouter des questions
Ouvre `js/questions.js` et ajoute des entrées dans la catégorie voulue :
- QCM : `{ type:"qcm", q:"…", choices:["a","b","c","d"], answer:0 }`
- Vrai/Faux : `{ type:"truefalse", q:"…", answer:true }`
- Image/emoji : `{ type:"image", q:"…", visual:"🇫🇷", choices:[…], answer:1 }`
- Dans l'ordre : `{ type:"order", q:"…", items:["1er","2e","3e","4e"] }` (ordre correct)
- À taper : `{ type:"type", q:"…", accept:["réponse","variante"] }`

> **Mélangé** atteint toujours 30 questions en piochant dans tous les thèmes ;
> un thème seul propose autant de questions qu'il en contient.
