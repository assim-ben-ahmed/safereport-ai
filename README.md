# SafeReport AI ✈️

> **Classification intelligente de comptes-rendus de sécurité aérienne**
> Propulsé par Mistral AI · FastAPI · SQLite · JavaScript vanilla

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111%2B-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Mistral AI](https://img.shields.io/badge/Mistral_AI-large--latest-ff7000?logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHJ4PSI0IiBmaWxsPSIjZmY3MDAwIi8+PC9zdmc+)](https://mistral.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Présentation

SafeReport AI est une application web complète qui analyse automatiquement des rapports d'incidents aériens (format texte ASRS/NASA) et les classifie en quelques secondes grâce à un LLM.

Inspiré du système **CRESIA** de la DGAC France, ce projet a été construit comme **projet portfolio** pour démontrer la mise en œuvre concrète d'un pipeline de classification NLP appliqué à un domaine métier réel.

---

## Fonctionnalités

### 🔍 Analyse unitaire
- Classifie un rapport en catégorie d'anomalie, sévérité, phase de vol, type d'aéronef
- Génère un **résumé automatique en français**
- Calcule un **score de risque 0–100** (sévérité × confiance)
- Met en évidence les **mots-clés** dans le texte original
- Effet typewriter sur le résumé — animation IA live

### 📂 Traitement par lot
- Import CSV avec **drag-and-drop**
- Parser CSV RFC-4180 entièrement côté navigateur (sans upload serveur)
- **Détection automatique** de la colonne narrative (ASRS, Narrative, text…)
- Barre de progression live, résultats ligne par ligne en temps réel
- Retry automatique sur rate-limit (5× avec backoff exponentiel)
- Export CSV enrichi avec tous les champs de classification

### 📊 Dashboard analytique
- KPI animés (compteur smooth au chargement)
- 4 graphiques Chart.js : répartition catégories, sévérité, phases de vol, activité temporelle
- **Nuage de mots-clés** pondéré par fréquence d'apparition

### 📋 Historique
- Recherche fulltext avec **surbrillance des termes** dans les résultats
- **Chips de filtre rapide** : 🔴 Haute / 🟡 Moyenne / 🟢 Faible / 🐦 Bird Strike…
- Modal de détail au clic sur une ligne : texte complet, mots-clés surlignés, badge sévérité
- Bouton **Ré-analyser** depuis le modal → repasse le rapport dans l'IA
- Pagination, export CSV complet

### UX / Qualité
- **Skeleton loaders** (shimmer) pendant le chargement
- **Toast notifications** pour chaque action (succès, erreur, info)
- **Barre de qualité de saisie** (rouge → vert selon la richesse du texte)
- **Raccourcis clavier** : `Ctrl+Enter` analyser · `Alt+1-4` changer d'onglet · `?` aide
- Thème **dark aérospatial** responsive mobile

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| **LLM / IA** | [Mistral AI](https://mistral.ai/) — `mistral-large-latest`, température 0, retry backoff |
| **Backend** | Python 3.10+ · FastAPI · SQLite (stdlib) · Uvicorn |
| **Frontend** | HTML5 · CSS3 (custom properties) · JavaScript ES2022 vanilla · Chart.js 4 |
| **Données** | NASA ASRS — Aviation Safety Reporting System (données publiques) |
| **Déploiement** | Single-process · `start.bat` pour Windows · health-check avant ouverture navigateur |

---

## Architecture

```
safereport-ai/
├── backend/
│   ├── main.py          # FastAPI : routes API + serving SPA statique
│   ├── classifier.py    # Appel Mistral AI + parsing JSON + retry backoff
│   ├── database.py      # SQLite CRUD : init, save, history, stats, export
│   └── requirements.txt
├── frontend/
│   └── static/
│       ├── index.html   # SPA 4 onglets (Analyser · Lot · Dashboard · Historique)
│       ├── style.css    # Thème dark + responsive + animations
│       ├── app.js       # Logic complète : fetch, Chart.js, CSV parser RFC-4180
│       └── chart.umd.min.js  # Chart.js local (fonctionne hors ligne)
├── scripts/
│   └── clean_data.py    # Nettoyage CSV ASRS (2 lignes d'en-tête, 126 colonnes)
├── .env.example         # Template de configuration
├── .gitignore
├── start.bat            # Lanceur Windows (poll /api/health avant ouverture navigateur)
└── README.md
```

---

## Installation

### Prérequis

- Python 3.10+
- Clé API Mistral AI gratuite → [console.mistral.ai](https://console.mistral.ai/)

### Démarrage rapide

```bash
# 1. Cloner
git clone https://github.com/<votre-username>/safereport-ai.git
cd safereport-ai

# 2. Environnement virtuel
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS / Linux

# 3. Dépendances
pip install -r backend/requirements.txt

# 4. Clé API
cp .env.example .env
# Éditez .env : MISTRAL_API_KEY=votre_clé_ici

# 5. Lancer
python -m uvicorn backend.main:app --port 8080
```

Ou double-cliquez sur **`start.bat`** (Windows) — le script attend que le serveur soit prêt avant d'ouvrir le navigateur.

Application disponible sur **[http://localhost:8080](http://localhost:8080)**

---

## API REST

Documentation interactive Swagger : **[http://localhost:8080/api/docs](http://localhost:8080/api/docs)**

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/health` | Statut du serveur |
| `POST` | `/api/classify` | Classifier un rapport `{"text": "..."}` |
| `GET` | `/api/history` | Historique paginé (search, category, severity, page) |
| `DELETE` | `/api/history/{id}` | Supprimer un rapport |
| `GET` | `/api/stats` | Statistiques agrégées + top keywords |
| `GET` | `/api/export` | Export CSV de l'historique complet |

### Exemple de réponse `/api/classify`

```json
{
  "anomaly_category": "bird_strike",
  "severity": "high",
  "phase_of_flight": "takeoff",
  "aircraft_type": "Boeing 737",
  "confidence": "high",
  "keywords": ["bird strike", "engine", "V1", "flameout", "mayday"],
  "summary": "Impact d'oiseaux lors du décollage ayant entraîné la perte d'un moteur et un atterrissage d'urgence.",
  "date": null,
  "id": 42
}
```

---

## Données

Les rapports de démonstration proviennent du programme public [NASA ASRS](https://asrs.arc.nasa.gov/search/database.html) — base de comptes-rendus volontaires et anonymisés d'incidents aériens.

- Tous les rapports ASRS sont anonymisés à la source
- Aucune donnée personnelle dans ce dépôt

---

## Raccourcis clavier

| Raccourci | Action |
|-----------|--------|
| `Ctrl + Enter` | Analyser le rapport |
| `Alt + 1` | Onglet Analyser |
| `Alt + 2` | Onglet Traitement par lot |
| `Alt + 3` | Onglet Dashboard |
| `Alt + 4` | Onglet Historique |
| `?` | Afficher l'aide raccourcis |
| `Esc` | Fermer modal / overlay |

---

## Auteur

**Assim Benchikh** — Étudiant en Data Science / IA à [Aivancity Paris-Cachan](https://aivancity.ai/)

En recherche d'alternance en Data Science / Machine Learning pour 2025.

---

## Licence

[MIT](LICENSE) — Projet personnel d'apprentissage, non affilié à la DGAC, la NASA ou tout autre organisme gouvernemental.
