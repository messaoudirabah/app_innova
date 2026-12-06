import os
import sys
from pathlib import Path
from datetime import datetime, timezone, timedelta, date

# Ensure backend root is in sys.path
backend_path = Path(__file__).resolve().parent.parent
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password
from app.models.user import Role, User
from app.models.client import Client, Project
from app.models.workflow import (
    Study, StudyNote, Quotation, QuotationDecision, AttachmentRecord, FinalQuotation, Warranty, MaintenanceIntervention
)
from app.models.task import Task
from app.models.notification import Notification, UserIgnoredClient
from app.models.audit import ActivityLog, AuditLog

def seed_database():
    print("Initialisation des tables en base de données...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Check if already seeded
        if db.query(Role).count() > 0:
            print("La base de données contient déjà des rôles. Ignorer le réensemencement initial.")
            return

        print("Création des rôles RBAC...")
        roles_data = [
            {
                "name": "Super Administrateur",
                "slug": "super_admin",
                "description": "Contrôle total sur l'ensemble du système et des utilisateurs",
                "permissions": ["*"]
            },
            {
                "name": "Administrateur",
                "slug": "admin",
                "description": "Gestion des utilisateurs, clients, documents et paramètres",
                "permissions": ["clients.*", "workflow.*", "documents.*", "users.*", "tasks.*", "reports.*"]
            },
            {
                "name": "Manager des Opérations",
                "slug": "manager",
                "description": "Supervision des workflows, validation des étapes, escalations",
                "permissions": ["clients.*", "workflow.*", "documents.view", "tasks.*", "reports.*"]
            },
            {
                "name": "Commercial",
                "slug": "commercial",
                "description": "Prospection, création client, devis et suivi des signatures",
                "permissions": ["clients.view", "clients.create", "clients.edit", "workflow.study", "workflow.quotation", "tasks.*"]
            },
            {
                "name": "Technicien / Ingénieur",
                "slug": "technician",
                "description": "Études techniques, exécution sur site, maintenance et SAV",
                "permissions": ["clients.view", "workflow.study", "workflow.attachment", "workflow.maintenance", "tasks.*"]
            },
            {
                "name": "Opérateur Terrain",
                "slug": "worker",
                "description": "Consultation des tâches assignées et mise à jour des statuts",
                "permissions": ["clients.view", "tasks.*"]
            },
            {
                "name": "Observateur",
                "slug": "viewer",
                "description": "Consultation seule sans droit d'édition",
                "permissions": ["clients.view", "reports.view"]
            }
        ]

        roles_dict = {}
        for r in roles_data:
            role = Role(**r)
            db.add(role)
            db.flush()
            roles_dict[role.slug] = role

        print("Création des utilisateurs d'entreprise (mot de passe par défaut : password123)...")
        default_pw = hash_password("password123")
        
        users_data = [
            {
                "first_name": "Noureddine",
                "last_name": "Directeur",
                "username": "admin",
                "email": "admin@innova.dz",
                "phone": "0550 12 34 56",
                "password_hash": default_pw,
                "role_id": roles_dict["super_admin"].id
            },
            {
                "first_name": "Karim",
                "last_name": "Brahimi",
                "username": "karim",
                "email": "karim.manager@innova.dz",
                "phone": "0661 22 33 44",
                "password_hash": default_pw,
                "role_id": roles_dict["manager"].id
            },
            {
                "first_name": "Mohamed",
                "last_name": "Mansouri",
                "username": "mohamed",
                "email": "mohamed.commercial@innova.dz",
                "phone": "0770 55 66 77",
                "password_hash": default_pw,
                "role_id": roles_dict["commercial"].id
            },
            {
                "first_name": "Salim",
                "last_name": "Khelifi",
                "username": "salim",
                "email": "salim.tech@innova.dz",
                "phone": "0555 88 99 00",
                "password_hash": default_pw,
                "role_id": roles_dict["technician"].id
            },
            {
                "first_name": "Yacine",
                "last_name": "Belkacem",
                "username": "yacine",
                "email": "yacine.tech@innova.dz",
                "phone": "0660 11 22 33",
                "password_hash": default_pw,
                "role_id": roles_dict["technician"].id
            }
        ]

        users_dict = {}
        for u in users_data:
            user = User(**u)
            db.add(user)
            db.flush()
            users_dict[user.username] = user

        print("Création de clients de démonstration sur différentes étapes de workflow...")
        now = datetime.now(timezone.utc)

        # -------------------------------------------------------------
        # Client 1 : SARL CONDOR LOGISTICS — Stage ETUDE
        # -------------------------------------------------------------
        c1 = Client(
            code="CL-2026-0001",
            company_name="SARL CONDOR LOGISTICS",
            contact_person="M. Amine Touati (Directeur des Opérations)",
            phone="023 45 67 89",
            secondary_phone="0550 99 88 77",
            email="logistics@condor-group.dz",
            address="Entrepôt Central Zone Industrielle Rouiba",
            city="Rouiba",
            wilaya="Alger",
            nif="001216098745123",
            nis="199216001245678",
            rc="16/00-0982345B12",
            business_activity="Logistique & Transport International",
            notes="Sécurisation complète du hub logistique (8000 m²). Nécessite caméras dôme et barrière infrarouge.",
            assigned_user_id=users_dict["mohamed"].id,
            status="En étude"
        )
        db.add(c1)
        db.flush()

        p1 = Project(
            code="PROJ-2026-0001",
            client_id=c1.id,
            title="Système de Vidéosurveillance & Contrôle d'accès Rouiba",
            description="Installation de 32 caméras IP 4K, 2 portails automatiques, supervision centrale",
            current_stage="ETUDE",
            stage_deadline=now + timedelta(days=2),
            status="EN_COURS",
            responsible_user_id=users_dict["salim"].id
        )
        db.add(p1)
        db.flush()

        s1 = Study(
            project_id=p1.id,
            client_id=c1.id,
            title="Étude d'ingénierie préliminaire hub Rouiba",
            responsible_user_id=users_dict["salim"].id,
            technical_info="Câblage fibre optique préexistant entre hangars A et B. Présence de perturbations électromagnétiques près des transformateurs.",
            client_requirements="Vision nocturne couleur, reconnaissance de plaques d'immatriculation aux 3 sas poids lourds.",
            problems_identified="Hauteur sous plafond de 11 mètres nécessitant nacelle articulée. Câblage cat6A blindé requis.",
            proposed_solution="32 caméras Hikvision ColorVu 4K, 4 NVR 16 canaux, switch PoE manageable 24 ports.",
            measurements="Périmètre clôture : 640 mètres. Surface couverte : 8 200 m².",
            equipment_required="32x Caméras IP 8MP, 4x Switch PoE+, 2x Onduleurs 3kVA, Baie informatique 42U.",
            estimated_duration="14 jours ouvrables",
            estimated_cost=2450000.0,
            status="EN_COURS"
        )
        db.add(s1)
        db.flush()

        n1_1 = StudyNote(study_id=s1.id, user_id=users_dict["salim"].id, content="Visite technique sur site effectuée le 04/11. Présence confirmée des points d'alimentation électrique 220V.")
        n1_2 = StudyNote(study_id=s1.id, user_id=users_dict["mohamed"].id, content="Le client demande l'ajout d'une garantie de 24 mois au lieu de 12 mois dans le chiffrage final.")
        db.add_all([n1_1, n1_2])

        db.add(ActivityLog(
            client_id=c1.id,
            project_id=p1.id,
            user_id=users_dict["mohamed"].id,
            user_name=users_dict["mohamed"].full_name,
            action="CLIENT_CREATED",
            description=f"Création du dossier client {c1.code} ({c1.company_name})."
        ))
        db.add(ActivityLog(
            client_id=c1.id,
            project_id=p1.id,
            user_id=users_dict["salim"].id,
            user_name=users_dict["salim"].full_name,
            action="STUDY_STARTED",
            description="Ouverture de l'étude technique préliminaire et relevé des métrés."
        ))

        # -------------------------------------------------------------
        # Client 2 : GROUPE CEVITAL AGRO — Stage DEVIS (En attente décision)
        # -------------------------------------------------------------
        c2 = Client(
            code="CL-2026-0002",
            company_name="GROUPE CEVITAL AGRO",
            contact_person="Mme. Lynda Benali (Resp. Achats & Travaux)",
            phone="034 11 22 33",
            email="achats@cevital-agro.dz",
            address="Quai Portuaire, Nouveau Quai",
            city="Béjaïa",
            wilaya="Béjaïa",
            nif="000206012457896",
            business_activity="Industrie Agroalimentaire & Silos",
            notes="Système d'alarme anti-intrusion certifié ATEX pour zone de stockage farine et céréales.",
            assigned_user_id=users_dict["mohamed"].id,
            status="Devis envoyé"
        )
        db.add(c2)
        db.flush()

        p2 = Project(
            code="PROJ-2026-0002",
            client_id=c2.id,
            title="Système Alarme & Détection Incendie Silos Béjaïa",
            description="Détecteurs de fumée optiques et barrières thermiques",
            current_stage="DEVIS",
            stage_deadline=now + timedelta(days=1),
            status="EN_COURS",
            responsible_user_id=users_dict["mohamed"].id
        )
        db.add(p2)
        db.flush()

        q2 = Quotation(
            quotation_number="DEV-2026-0001",
            project_id=p2.id,
            client_id=c2.id,
            responsible_user_id=users_dict["mohamed"].id,
            version=1,
            amount=890000.0,
            currency="DZD",
            notes="Proposition financière avec remise commerciale de 5% accordée pour paiement comptant.",
            status="EN_ATTENTE"
        )
        db.add(q2)
        db.flush()

        db.add(ActivityLog(
            client_id=c2.id,
            project_id=p2.id,
            user_id=users_dict["mohamed"].id,
            user_name=users_dict["mohamed"].full_name,
            action="QUOTATION_UPLOADED",
            description=f"Devis {q2.quotation_number} (v1) transmis au client pour un montant de 890 000,00 DZD."
        ))

        # -------------------------------------------------------------
        # Client 3 : HÔTEL EL-AURASSI — Stage ATTACHEMENT (Devis accepté)
        # -------------------------------------------------------------
        c3 = Client(
            code="CL-2026-0003",
            company_name="HÔTEL EL-AURASSI (EPE)",
            contact_person="M. Youssef Belhadj (Directeur Technique)",
            phone="021 74 82 52",
            email="tech@el-aurassi.dz",
            address="02 Boulevard Frantz Fanon, Les Tagarins",
            city="Alger-Centre",
            wilaya="Alger",
            nif="000516012458963",
            business_activity="Hôtellerie 5 Étoiles & Congrès",
            notes="Remplacement des serrures RFID et rénovation contrôle d'accès étages VIP.",
            assigned_user_id=users_dict["mohamed"].id,
            status="Devis accepté"
        )
        db.add(c3)
        db.flush()

        p3 = Project(
            code="PROJ-2026-0003",
            client_id=c3.id,
            title="Contrôle d'Accès RFID & Portiques Sécurisés VIP",
            description="Équipement de 48 suites de prestige et salle de conférence internationale",
            current_stage="ATTACHEMENT",
            stage_deadline=now + timedelta(days=2),
            status="EN_COURS",
            responsible_user_id=users_dict["karim"].id
        )
        db.add(p3)
        db.flush()

        q3 = Quotation(
            quotation_number="DEV-2026-0002",
            project_id=p3.id,
            client_id=c3.id,
            responsible_user_id=users_dict["mohamed"].id,
            version=1,
            amount=1650000.0,
            currency="DZD",
            status="ACCEPTE"
        )
        db.add(q3)
        db.flush()

        dec3 = QuotationDecision(
            quotation_id=q3.id,
            decision="ACCEPTE",
            user_id=users_dict["mohamed"].id,
            decided_at=now - timedelta(hours=3)
        )
        db.add(dec3)

        db.add(ActivityLog(
            client_id=c3.id,
            project_id=p3.id,
            user_id=users_dict["mohamed"].id,
            user_name=users_dict["mohamed"].full_name,
            action="QUOTATION_ACCEPTED",
            description="Le devis DEV-2026-0002 d'un montant de 1 650 000,00 DZD a été ACCEPTÉ par le client."
        ))

        # -------------------------------------------------------------
        # Client 4 : CLINIQUE DU VAL D'HYDRA — Stage GARANTIE (Active)
        # -------------------------------------------------------------
        c4 = Client(
            code="CL-2026-0004",
            company_name="CLINIQUE DU VAL D'HYDRA",
            contact_person="Dr. Sofiane Benaissa",
            phone="023 54 10 20",
            email="direction@valhydra-clinique.dz",
            address="Rue Djenane El Malik",
            city="Hydra",
            wilaya="Alger",
            nif="001416045123987",
            business_activity="Établissement Hospitalier Privé",
            notes="Installation achevée avec succès. Système sous garantie constructeur + installateur.",
            assigned_user_id=users_dict["salim"].id,
            status="Sous garantie"
        )
        db.add(c4)
        db.flush()

        p4 = Project(
            code="PROJ-2026-0004",
            client_id=c4.id,
            title="Système Alarme Anti-Intrusion & Appel Malade",
            description="Interphone médical IP et caméras haute fidélité blocs opératoires",
            current_stage="GARANTIE",
            stage_deadline=now + timedelta(days=280),
            status="TERMINE",
            responsible_user_id=users_dict["salim"].id
        )
        db.add(p4)
        db.flush()

        w4 = Warranty(
            project_id=p4.id,
            client_id=c4.id,
            responsible_user_id=users_dict["salim"].id,
            start_date=date.today() - timedelta(days=85),
            end_date=date.today() + timedelta(days=280),
            duration_months=12,
            conditions="Garantie pièces et main-d'œuvre 7j/7 avec délai d'intervention sous 4 heures en cas de panne critique.",
            notes="Certificat d'installation conforme délivré et archivé."
        )
        db.add(w4)

        db.add(ActivityLog(
            client_id=c4.id,
            project_id=p4.id,
            user_id=users_dict["salim"].id,
            user_name=users_dict["salim"].full_name,
            action="WARRANTY_ACTIVATED",
            description=f"Garantie active (280 jours restants). Fin de garantie : {w4.end_date}."
        ))

        # -------------------------------------------------------------
        # Client 5 : BANQUE NATIONALE D'ALGÉRIE (BNA) — Stage MAINTENANCE
        # -------------------------------------------------------------
        c5 = Client(
            code="CL-2026-0005",
            company_name="BANQUE NATIONALE D'ALGÉRIE (BNA)",
            contact_person="M. Rachid Hamidi (Direction Sécurité Réseau Ouest)",
            phone="041 33 44 55",
            email="securite.ouest@bna.dz",
            address="Boulevard Front de Mer",
            city="Oran",
            wilaya="Oran",
            nif="000131014569874",
            business_activity="Secteur Bancaire & Établissement Financier",
            notes="Contrat de maintenance préventive trimestrielle sur 6 agences régionales.",
            assigned_user_id=users_dict["yacine"].id,
            status="Maintenance"
        )
        db.add(c5)
        db.flush()

        p5 = Project(
            code="PROJ-2026-0005",
            client_id=c5.id,
            title="Maintenance & Supervision Vidéo Agences BNA Oran",
            description="Contrat annuel d'entretien des caméras, serveurs NVR et sas de sécurité",
            current_stage="MAINTENANCE",
            stage_deadline=now + timedelta(days=15),
            status="EN_COURS",
            responsible_user_id=users_dict["yacine"].id
        )
        db.add(p5)
        db.flush()

        m5_1 = MaintenanceIntervention(
            code="MAINT-2026-0001",
            project_id=p5.id,
            client_id=c5.id,
            technician_user_id=users_dict["yacine"].id,
            intervention_date=now - timedelta(days=20),
            intervention_type="Préventive",
            problem_reported="Visite trimestrielle programmée T3",
            diagnosis="Lentilles de caméras extérieures encrassées par la poussière marine.",
            work_performed="Nettoyage optique complet, resserrage fixations mâts, test bascule sur onduleur, vérification de l'enregistrement continu 30 jours.",
            equipment_affected="18 Caméras dôme et NVR 32 canaux",
            parts_replaced="Batterie 12V 7Ah d'onduleur auxiliaire remplacée.",
            materials_used="Kit nettoyant optique professionnel, bombe air sec, batterie Yuasa 12V.",
            duration_hours=3.5,
            status="TERMINEE",
            technician_notes="Système 100% opérationnel, sauvegarde validée.",
            next_maintenance_date=date.today() + timedelta(days=70)
        )
        m5_2 = MaintenanceIntervention(
            code="MAINT-2026-0002",
            project_id=p5.id,
            client_id=c5.id,
            technician_user_id=users_dict["yacine"].id,
            intervention_date=now + timedelta(days=2),
            intervention_type="Inspection",
            problem_reported="Contrôle pré-audit de la commission de sécurité bancaire",
            diagnosis="Vérification de conformité réglementaire",
            status="PLANIFIEE"
        )
        db.add_all([m5_1, m5_2])

        db.add(ActivityLog(
            client_id=c5.id,
            project_id=p5.id,
            user_id=users_dict["yacine"].id,
            user_name=users_dict["yacine"].full_name,
            action="MAINTENANCE_COMPLETED",
            description="Intervention préventive MAINT-2026-0001 clôturée avec succès."
        ))

        # -------------------------------------------------------------
        # Tasks & Notifications
        # -------------------------------------------------------------
        print("Création des tâches internes...")
        t1 = Task(
            title="Finaliser le relevé des cotes d'installation hub Condor",
            description="Mesurer l'écartement des traverses métalliques pour support de caméras thermiques.",
            client_id=c1.id,
            project_id=p1.id,
            assigned_user_id=users_dict["salim"].id,
            creator_user_id=users_dict["karim"].id,
            priority="HIGH",
            due_date=now + timedelta(days=1),
            status="EN_COURS"
        )
        t2 = Task(
            title="Relance décision devis Groupe Cevital",
            description="Contacter Mme Benali pour validation finale du devis DEV-2026-0001.",
            client_id=c2.id,
            project_id=p2.id,
            assigned_user_id=users_dict["mohamed"].id,
            creator_user_id=users_dict["admin"].id,
            priority="URGENT",
            due_date=now + timedelta(hours=5),
            status="A_FAIRE"
        )
        t3 = Task(
            title="Préparer le procès-verbal d'attachement Hôtel El-Aurassi",
            description="Rédiger l'attachement officiel après accord client pour déclenchement approvisionnement.",
            client_id=c3.id,
            project_id=p3.id,
            assigned_user_id=users_dict["karim"].id,
            creator_user_id=users_dict["admin"].id,
            priority="NORMAL",
            due_date=now + timedelta(days=2),
            status="A_FAIRE"
        )
        db.add_all([t1, t2, t3])

        print("Création des notifications initiales...")
        notifs = [
            Notification(
                title="RAPPEL WORKFLOW — SARL CONDOR LOGISTICS",
                message="Étape actuelle : Étude Technique\nAction requise : Finaliser l'étude et créer le devis chiffré.\nÉchéance dans 48h.",
                type="WORKFLOW",
                priority="IMPORTANT",
                client_id=c1.id,
                project_id=p1.id,
                recipient_user_id=users_dict["salim"].id,
                action_url=f"/clients/{c1.id}"
            ),
            Notification(
                title="DÉCISION ATTENDUE — GROUPE CEVITAL AGRO",
                message="Devis DEV-2026-0001 transmis. En attente de l'enregistrement de l'acceptation ou du refus avec motif.",
                type="WORKFLOW",
                priority="URGENT",
                client_id=c2.id,
                project_id=p2.id,
                recipient_user_id=users_dict["mohamed"].id,
                action_url=f"/clients/{c2.id}"
            ),
            Notification(
                title="DEVIS ACCEPTÉ — HÔTEL EL-AURASSI",
                message="M. Belhadj a validé la proposition de 1 650 000 DZD. Prochaine étape : Établir l'attachement.",
                type="WORKFLOW",
                priority="IMPORTANT",
                client_id=c3.id,
                project_id=p3.id,
                recipient_user_id=users_dict["karim"].id,
                action_url=f"/clients/{c3.id}"
            ),
            Notification(
                title="Maintenance programmée — BNA Oran",
                message="Visite d'inspection planifiée sous 48h à l'agence Front de Mer.",
                type="MAINTENANCE",
                priority="NORMAL",
                client_id=c5.id,
                project_id=p5.id,
                recipient_user_id=users_dict["yacine"].id,
                action_url=f"/clients/{c5.id}"
            )
        ]
        db.add_all(notifs)

        db.commit()
        print("Base de données initialisée avec succès avec tous les rôles, utilisateurs et clients de test !")

    except Exception as e:
        db.rollback()
        print(f"Erreur lors du peuplement de la base de données : {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()

