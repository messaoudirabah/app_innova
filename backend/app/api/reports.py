import io
import csv
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import Quotation, Warranty, MaintenanceIntervention
from app.models.audit import ActivityLog
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service

router = APIRouter(prefix="/reports", tags=["Rapports & Exports"])

@router.get("/clients/csv")
def export_clients_csv(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Exports all clients to CSV encoded with UTF-8 BOM so Microsoft Excel
    renders French accents (é, è, à, etc.) natively without formatting glitches.
    """
    output = io.StringIO()
    # Write UTF-8 BOM
    output.write("\ufeff")

    writer = csv.writer(output, delimiter=";")
    writer.writerow([
        "Code Client",
        "Raison Sociale / Entreprise",
        "Contact",
        "Téléphone",
        "Email",
        "Ville",
        "Wilaya",
        "NIF",
        "NIS",
        "RC",
        "Activité",
        "Statut Workflow",
        "Étape Actuelle",
        "Prochaine Action",
        "Date Création"
    ])

    clients = db.query(Client).order_by(Client.created_at.desc()).all()
    for c in clients:
        proj = c.projects[0] if c.projects else None
        current_stage = proj.current_stage if proj else "CLIENT"
        _, next_act = workflow_service.get_stage_info(current_stage)

        writer.writerow([
            c.code,
            c.company_name,
            c.contact_person or "",
            c.phone,
            c.email or "",
            c.city or "",
            c.wilaya or "",
            c.nif or "",
            c.nis or "",
            c.rc or "",
            c.business_activity or "",
            c.status,
            current_stage,
            next_act,
            c.created_at.strftime("%d/%m/%Y %H:%M") if c.created_at else ""
        ])

    csv_data = output.getvalue().encode("utf-8")
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=innova_clients_{datetime.now().strftime('%Y%m%d')}.csv"
        }
    )

@router.get("/pdf/client-summary/{client_id}")
def generate_client_pdf_report(
    client_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Generates an executive PDF report of the client dossier and timeline using ReportLab.
    """
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = client.projects[0] if client.projects else None
    current_stage = proj.current_stage if proj else "CLIENT"
    stage_label, next_act = workflow_service.get_stage_info(current_stage)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    story = []
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=colors.HexColor('#0B0F0C'),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        textColor=colors.HexColor('#6B7280'),
        spaceAfter=15
    )
    h2_style = ParagraphStyle(
        'Heading2',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        textColor=colors.HexColor('#1F2937'),
        spaceBefore=12,
        spaceAfter=6
    )
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#374151')
    )
    badge_style = ParagraphStyle(
        'Badge',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.HexColor('#166534')
    )

    # Header
    story.append(Paragraph("INNOVA SYSTÈME — RAPPORT DE DOSSIER CLIENT", title_style))
    story.append(Paragraph(f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')} | Référence : {client.code}", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#A3DF02'), spaceAfter=15))

    # Client Overview Table
    client_info = [
        [Paragraph("<b>Raison Sociale :</b>", body_style), Paragraph(client.company_name, body_style)],
        [Paragraph("<b>Contact :</b>", body_style), Paragraph(client.contact_person or "N/A", body_style)],
        [Paragraph("<b>Téléphone :</b>", body_style), Paragraph(client.phone + (f" / {client.secondary_phone}" if client.secondary_phone else ""), body_style)],
        [Paragraph("<b>Email :</b>", body_style), Paragraph(client.email or "N/A", body_style)],
        [Paragraph("<b>Adresse / Wilaya :</b>", body_style), Paragraph(f"{client.address or ''} - {client.city or ''} ({client.wilaya or 'Algérie'})", body_style)],
        [Paragraph("<b>Identifiants Légaux :</b>", body_style), Paragraph(f"NIF: {client.nif or '-'} | NIS: {client.nis or '-'} | RC: {client.rc or '-'}", body_style)],
        [Paragraph("<b>Étape Actuelle du Workflow :</b>", body_style), Paragraph(f"<b>{stage_label}</b>", badge_style)],
        [Paragraph("<b>Prochaine Action Attendue :</b>", body_style), Paragraph(next_act, body_style)]
    ]
    t1 = Table(client_info, colWidths=[160, 360])
    t1.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F9FAFB')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#E5E7EB')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#F3F4F6')),
        ('PADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(t1)
    story.append(Spacer(1, 15))

    # Timeline / History Section
    story.append(Paragraph("Chronologie & Historique des Actions", h2_style))
    activities = db.query(ActivityLog).filter(ActivityLog.client_id == client.id).order_by(ActivityLog.created_at.desc()).limit(15).all()
    
    if activities:
        act_rows = [[Paragraph("<b>Date & Heure</b>", body_style), Paragraph("<b>Auteur</b>", body_style), Paragraph("<b>Action réalisée</b>", body_style)]]
        for a in activities:
            dt_str = a.created_at.strftime("%d/%m/%Y %H:%M") if a.created_at else "-"
            act_rows.append([
                Paragraph(dt_str, body_style),
                Paragraph(a.user_name, body_style),
                Paragraph(a.description, body_style)
            ])
        t_act = Table(act_rows, colWidths=[100, 110, 310])
        t_act.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F3F4F6')),
            ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
            ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E5E7EB')),
            ('PADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(t_act)
    else:
        story.append(Paragraph("Aucune activité enregistrée.", body_style))

    doc.build(story)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename=rapport_{client.code}.pdf"}
    )

