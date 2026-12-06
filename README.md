# 🏢 INNOVA SYSTÈME
## Plateforme d'Entreprise de Gestion du Cycle Client, Workflow & Collaboration Interne

**Version** : V1.0 — Professional Production Specification  
**Société** : INNOVA SÉCURITÉ & SYSTÈMES (Algérie)

---

## 🌟 Vue d'ensemble du Projet

**INNOVA SYSTÈME** est une solution d'entreprise intégrée assurant le suivi rigoureux et complet du cycle de vie des clients professionnels : du premier contact commercial jusqu'à l'étude technique sur site, la proposition chiffrée, l'attachement, les travaux, la garantie active et les interventions de maintenance SAV.

### Cibles de Déploiement :
1. **Application Web & PWA** (React + TypeScript + Vite + Tailwind CSS)
2. **Application Mobile Android (APK)** (React + Capacitor)
3. **Application Desktop Windows** (Electron + Preload sécurisé contextBridge)

Toutes les plateformes partagent le **même backend FastAPI**, la **même base de données relationnelle**, les **mêmes identifiants** et le **même moteur de notifications temps réel**.

---

## 🏗️ Architecture Technique

```
┌────────────────────────────────────────────────────────────────────────┐
│                        INTERFACES CLIENTS                              │
│                                                                        │
│   TABLETTE / MOBILE ANDROID       POSTE DE BUREAU DESKTOP      PORTAIL WEB & PWA │
│     (Capacitor Touch UI)            (Electron Preload IPC)     (React 19 + Vite)  │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │ HTTPS / REST API / Bearer JWT
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      SERVEUR BACKEND (FASTAPI)                         │
│                                                                        │
│   • Auth & Sécurité (Bcrypt, JWT Tokens, Contrôle RBAC Granulaire)     │
│   • Moteur de Workflow Central (Gestion des 10 étapes du cycle client) │
│   • Moteur de Rappels & Relances (Relance 1h, Escalation Manager 24h)  │
│   • Système d'Ignorance des Notifications par Client                   │
│   • Centre Documentaire & Fichiers (MIME vérifié, soft-delete)         │
│   • Générateur de Rapports (Exports Excel CSV UTF-8 BOM & PDF A4)       │
│   • Journal d'Audit & Chronologie Immuable                             │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │ SQLAlchemy 2.0 ORM
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     BASE DE DONNÉES RELATIONNELLE                      │
│                  (PostgreSQL / SQLite WAL Production)                  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🔐 Comptes de Démonstration (Prêts à l'Emploi)

Tous les comptes de test sont initialisés avec le mot de passe : **`password123`**  
*(Un sélecteur 1-clic est disponible sur l'écran de connexion)*

| Rôle | Identifiant / Username | Email | Accès & Prérogatives |
|---|---|---|---|
| 👑 **Super Admin** | `admin` | `admin@innova.dz` | Accès absolu, audit trail, paramètres et backups |
| 📊 **Manager** | `karim` | `karim.manager@innova.dz` | Supervision opérationnelle, workflow, reporting |
| 💼 **Commercial** | `mohamed` | `mohamed.commercial@innova.dz` | Clients, prospection, devis, relances |
| 🔧 **Technicien Chef** | `salim` | `salim.tech@innova.dz` | Études techniques, métrés, attachements, garantie |
| 🛠️ **Technicien SAV** | `yacine` | `yacine.tech@innova.dz` | Fiches d'intervention SAV, maintenance préventive/curative |

---

## ⚙️ Les 10 Étapes du Moteur de Workflow

Conformément à la règle métier fondamentale :
> **« L'application sait toujours à tout instant : Quel est l'état actuel de ce dossier et quelle est la prochaine action requise ? »**

1. **`CLIENT` (Nouveau Client)** : Dossier créé (`CL-2026-XXXX`), initialisation du projet. *Prochaine action : Réaliser l'étude technique.*
2. **`ETUDE` (Étude Technique)** : Cahier des charges, métrés, matériel préconisé, notes d'ingénierie illimitées. *Prochaine action : Établir le devis chiffré.*
3. **`DEVIS` (Proposition Chiffrée)** : Numérotation (`DEV-2026-XXXX`), gestion des versions, téléversement PDF.
4. **`DECISION` (Validation Client)** :
   - Si **ACCEPTÉ** : Passage automatique à l'étape Attachement.
   - Si **REFUSÉ** : **Motif de refus obligatoire** consigné de manière immuable (Prix trop élevé, choix d'un concurrent, etc.).
5. **`ATTACHEMENT` (Engagement des Travaux)** : Numéro officiel (`ATT-2026-XXXX`), montant validé, document signé.
6. **`DEVIS_FINAL` (Devis Final Exécution)** : Ajustement des quantités et validation finale.
7. **`TRAVAUX` (Exécution sur Site)** : Déroulement du chantier et installation des équipements.
8. **`GARANTIE` (Couverture Contractuelle)** : Calcul dynamique et en direct du nombre de **jours restants** avec badges *Active*, *Expire bientôt*, *Expirée*.
9. **`MAINTENANCE` (SAV & Visites Périodiques)** : Fiches d'intervention (`MAINT-2026-XXXX`), pièces remplacées, avant/après.
10. **`TERMINE` (Cycle Clôturé)** : Archivage et traçabilité complète.

---

## 🔔 Système d'Ignorance des Notifications (Section 20)

Chaque utilisateur peut cliquer sur **« Ignorer ce client »** depuis une notification ou le profil client :
- Le système cesse de lui envoyer des alertes pour ce client spécifique.
- L'historique et les données du client restent strictement intacts.
- L'utilisateur peut réactiver les alertes à tout moment dans **Paramètres > Clients Ignorés > [Réactiver]**.

---

## 🚀 Démarrage Rapide

### 1. Lancement en 1 Clic
Double-cliquez sur :
```powershell
.\run.bat
```
Ce script démarre automatiquement :
- **Backend FastAPI** : `http://127.0.0.1:8000` (Documentation Swagger : `/api/v1/docs`)
- **Application Web / POS** : `http://localhost:5173`

### 2. Validation & Tests Automatisés
```powershell
.\test.bat
```
Exécute la suite de tests unitaires Pytest (Cycle de vie workflow, calculs de garantie, règles de notifications ignorées) et la compilation de production TypeScript.

### 3. Compilation de Production
```powershell
.\build.bat
```
Génère les artefacts optimisés dans `frontend/dist/`.

