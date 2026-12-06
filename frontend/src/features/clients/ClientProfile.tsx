import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { clientService } from '../../services/clientService';
import { workflowService } from '../../services/workflowService';
import { documentService } from '../../services/documentService';
import { taskService } from '../../services/taskService';
import { notificationService } from '../../services/notificationService';
import {
  ClientDetail,
  WorkflowOverview,
  Study,
  Quotation,
  AttachmentRecord,
  Warranty,
  MaintenanceIntervention,
  DocumentItem,
  Task,
  ActivityLog
} from '../../types';
import { CurrentStageHero } from '../../components/CurrentStageHero';
import { WorkflowBar } from '../../components/WorkflowBar';
import { StudySection } from '../workflow/StudySection';
import { QuotationSection } from '../workflow/QuotationSection';
import { AttachmentSection } from '../workflow/AttachmentSection';
import { WarrantySection } from '../workflow/WarrantySection';
import { MaintenanceSection } from '../workflow/MaintenanceSection';
import { useAuthStore } from '../../stores/authStore';
import { hasSectionAccess } from '../../utils/pagePermissions';
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  FileCheck2,
  Wrench,
  Clock,
  BellOff,
  Bell,
  Download,
  Plus,
  Upload,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Shield,
  Layers,
  Archive,
  Pencil,
  FolderPlus,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const ClientProfile: React.FC = () => {
  const { user } = useAuthStore();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const clientId = Number(id);

  const [client, setClient] = useState<ClientDetail | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>(undefined);
  const [workflow, setWorkflow] = useState<WorkflowOverview | null>(null);
  const [study, setStudy] = useState<Study | null>(null);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [attachment, setAttachment] = useState<AttachmentRecord | null>(null);
  const [warranty, setWarranty] = useState<Warranty | null>(null);
  const [maintenances, setMaintenances] = useState<MaintenanceIntervention[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeline, setTimeline] = useState<ActivityLog[]>([]);

  const [activeTab, setActiveTab] = useState<'workflow' | 'overview' | 'documents' | 'tasks' | 'timeline'>('workflow');
  const [loading, setLoading] = useState(true);

  // Client edit modal state
  const [showEditClientModal, setShowEditClientModal] = useState(false);
  const [clientForm, setClientForm] = useState<any>({});

  // Project create/edit modal state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [projectForm, setProjectForm] = useState({ title: '', description: '', status: 'EN_COURS' });

  // Document upload state
  const [uploadCategory, setUploadCategory] = useState('DEVIS');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // New task state
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const loadAllClientData = async (overrideProjectId?: number) => {
    if (!clientId) return;
    try {
      const clientData = await clientService.getClient(clientId);
      setClient(clientData);

      const targetProjId =
        overrideProjectId ??
        (selectedProjectId && clientData.projects.some((p) => p.id === selectedProjectId)
          ? selectedProjectId
          : clientData.projects[0]?.id);

      if (targetProjId !== selectedProjectId) {
        setSelectedProjectId(targetProjId);
      }

      const [
        wfData,
        studyData,
        quotesData,
        attData,
        warrData,
        maintData,
        docsData,
        tasksData,
        timeData
      ] = await Promise.all([
        clientService.getClientWorkflow(clientId, targetProjId),
        workflowService.getStudy(clientId, targetProjId),
        workflowService.getQuotations(clientId, targetProjId),
        workflowService.getAttachment(clientId, targetProjId),
        workflowService.getWarranty(clientId, targetProjId),
        workflowService.getMaintenances(clientId, targetProjId),
        documentService.getClientDocuments(clientId),
        taskService.getTasks({ client_id: clientId }),
        workflowService.getClientTimeline(clientId)
      ]);

      setWorkflow(wfData);
      setStudy(studyData);
      setQuotations(quotesData);
      setAttachment(attData);
      setWarranty(warrData);
      setMaintenances(maintData);
      setDocuments(docsData);
      setTasks(tasksData);
      setTimeline(timeData);
    } catch (err) {
      console.error('Failed to load client profile data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedProjectId(undefined);
    loadAllClientData();
  }, [clientId]);

  const handleSelectProject = (projectId: number) => {
    setSelectedProjectId(projectId);
    loadAllClientData(projectId);
  };

  const openEditClientModal = () => {
    if (!client) return;
    setClientForm({
      company_name: client.company_name || '',
      contact_person: client.contact_person || '',
      phone: client.phone || '',
      email: client.email || '',
      address: client.address || '',
      wilaya: client.wilaya || '',
      nif: client.nif || '',
      nis: client.nis || '',
      rc: client.rc || '',
      business_activity: client.business_activity || '',
      notes: client.notes || '',
    });
    setShowEditClientModal(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    try {
      await clientService.updateClient(client.id, clientForm);
      setShowEditClientModal(false);
      loadAllClientData(selectedProjectId);
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la modification du client.');
    }
  };

  const handleDeleteClient = async () => {
    if (!client) return;
    if (!window.confirm(`Supprimer définitivement le client "${client.company_name}" et tous ses projets ?`)) return;
    try {
      await clientService.deleteClient(client.id);
      navigate('/clients');
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la suppression du client.');
    }
  };

  const openCreateProjectModal = () => {
    setEditingProjectId(null);
    setProjectForm({ title: '', description: '', status: 'EN_COURS' });
    setShowProjectModal(true);
  };

  const openEditProjectModal = (proj: any) => {
    setEditingProjectId(proj.id);
    setProjectForm({
      title: proj.title || '',
      description: proj.description || '',
      status: proj.status || 'EN_COURS',
    });
    setShowProjectModal(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    try {
      if (editingProjectId) {
        await clientService.updateProject(editingProjectId, projectForm);
        setShowProjectModal(false);
        loadAllClientData(editingProjectId);
      } else {
        const created = await clientService.createProject(client.id, projectForm);
        setShowProjectModal(false);
        setSelectedProjectId(created.id);
        loadAllClientData(created.id);
      }
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement du projet.");
    }
  };

  const handleDeleteProject = async (proj: any) => {
    if (!window.confirm(`Supprimer le projet "${proj.title}" (${proj.code}) ?`)) return;
    try {
      await clientService.deleteProject(proj.id);
      const nextId = client?.projects.find((p) => p.id !== proj.id)?.id;
      setSelectedProjectId(nextId);
      loadAllClientData(nextId);
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la suppression du projet.');
    }
  };

  // Toggle notification ignore (Section 20)
  const handleToggleIgnoreNotifications = async () => {
    if (!client) return;
    try {
      if (client.is_ignored_by_current_user) {
        await notificationService.unignoreClient(client.id);
        setClient({ ...client, is_ignored_by_current_user: false });
      } else {
        await notificationService.ignoreClient(client.id);
        setClient({ ...client, is_ignored_by_current_user: true });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDoc(true);
    try {
      await documentService.uploadDocument(clientId, file, uploadCategory);
      const docs = await documentService.getClientDocuments(clientId);
      setDocuments(docs);
      e.target.value = '';
    } catch (err) {
      console.error(err);
      alert('Erreur lors du téléversement du fichier.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce document ?')) return;
    try {
      await documentService.deleteDocument(docId);
      setDocuments(documents.filter((d) => d.id !== docId));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await taskService.createTask({
        title: newTaskTitle.trim(),
        client_id: clientId,
        priority: 'NORMAL',
      });
      setNewTaskTitle('');
      const updatedTasks = await taskService.getTasks({ client_id: clientId });
      setTasks(updatedTasks);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-[#171C18] rounded-xl border border-[#293029]" />
        <div className="h-40 bg-[#171C18] rounded-xl border border-[#293029]" />
      </div>
    );
  }

  if (!client || !workflow) {
    return (
      <div className="p-8 text-center text-zinc-400">
        Client introuvable ou erreur de chargement.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 0. Multi-Project Switcher & Client Actions */}
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                {client.code}
              </span>
              <h1 className="text-lg font-black text-white">{client.company_name}</h1>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Projets du client ({client.projects.length}) — Sélectionnez un projet pour gérer son workflow et ses actions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateProjectModal}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Nouveau Projet
            </button>
            <button
              type="button"
              onClick={openEditClientModal}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-200 bg-[#101411] border border-[#293029] hover:border-[#A3DF02] flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Modifier Client
            </button>
            <button
              type="button"
              onClick={handleDeleteClient}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-300 bg-red-950/30 border border-red-900/60 hover:bg-red-900/50 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Supprimer Client
            </button>
          </div>
        </div>

        {/* Project Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {client.projects.map((p) => {
            const isSelected = p.id === selectedProjectId;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs shrink-0 transition-all ${
                  isSelected
                    ? 'bg-[#A3DF02]/15 border-[#A3DF02] text-white'
                    : 'bg-[#101411] border-[#293029] text-zinc-400 hover:border-zinc-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectProject(p.id)}
                  className="text-left flex items-center gap-2 cursor-pointer"
                >
                  <span className="font-mono text-[10px] font-bold text-[#A3DF02]">{p.code}</span>
                  <span className="font-semibold">{p.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-zinc-800">
                    {p.current_stage}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditProjectModal(p)}
                  className="p-1 text-zinc-400 hover:text-[#A3DF02] cursor-pointer"
                  title="Modifier projet"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProject(p)}
                  className="p-1 text-zinc-400 hover:text-red-400 cursor-pointer"
                  title="Supprimer projet"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1. Core Rule Section 62: Current Stage Hero Banner */}
      <CurrentStageHero workflow={workflow} onQuickAction={() => setActiveTab('workflow')} />

      {/* 2. Visual Progress Bar Section 23 */}
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-4 shadow-sm">
        <WorkflowBar stages={workflow.stages} currentStage={workflow.current_stage} />
      </div>

      {/* 3. Action bar & Tabs Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#171C18] border border-[#293029] p-3 rounded-xl">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs">
          {[
            { key: 'workflow', label: 'Workflow Opérationnel', icon: Layers, visible: true },
            { key: 'overview', label: 'Vue d’ensemble & Fiscal', icon: Building2, visible: hasSectionAccess(user, 'clients', 'tab_overview') },
            { key: 'documents', label: `Documents (${documents.length})`, icon: FileText, visible: hasSectionAccess(user, 'clients', 'tab_documents') },
            { key: 'tasks', label: `Tâches (${tasks.length})`, icon: CheckCircle2, visible: hasSectionAccess(user, 'clients', 'tab_tasks') },
            { key: 'timeline', label: `Chronologie (${timeline.length})`, icon: Clock, visible: hasSectionAccess(user, 'clients', 'tab_timeline') },
          ]
            .filter((t) => t.visible)
            .map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#A3DF02] text-black shadow-sm font-bold'
                    : 'text-zinc-400 hover:text-white hover:bg-[#101411]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right quick tools: PDF Dossier + Notification Ignore Toggle */}
        <div className="flex items-center gap-2">
          {/* Section 20: Notification Ignore Toggle */}
          <button
            onClick={handleToggleIgnoreNotifications}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              client.is_ignored_by_current_user
                ? 'bg-amber-950/40 text-amber-300 border-amber-800 hover:bg-amber-900/50'
                : 'bg-[#101411] text-zinc-400 hover:text-zinc-200 border-[#293029]'
            }`}
            title="Désactiver ou réactiver les notifications pour ce client"
          >
            {client.is_ignored_by_current_user ? (
              <>
                <BellOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Notifications Ignorées</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" />
                <span>Ignorer ce client</span>
              </>
            )}
          </button>

          {/* Download Executive PDF */}
          <a
            href={clientService.downloadPdfReportUrl(clientId)}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#101411] hover:bg-zinc-800 border border-[#293029] flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#A3DF02]" />
            Dossier PDF
          </a>
        </div>
      </div>

      {/* Tab 1: Workflow Opérationnel (The Core) */}
      {activeTab === 'workflow' && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-4 sm:p-6 shadow-sm space-y-8">
          {/* Section Étude (Stage 2) */}
          {hasSectionAccess(user, 'clients', 'workflow_study') && (
            <StudySection key={`study-${selectedProjectId}`} clientId={clientId} projectId={selectedProjectId} study={study} onRefresh={() => loadAllClientData(selectedProjectId)} />
          )}

          {/* Section Devis & Décision (Stages 3 & 4) */}
          {hasSectionAccess(user, 'clients', 'workflow_quotation') && (
            <QuotationSection
              key={`quote-${selectedProjectId}`}
              clientId={clientId}
              projectId={selectedProjectId}
              quotations={quotations}
              onRefresh={() => loadAllClientData(selectedProjectId)}
            />
          )}

          {/* Section Attachement (Stage 5) */}
          {hasSectionAccess(user, 'clients', 'workflow_attachments') && (
            <AttachmentSection
              key={`att-${selectedProjectId}`}
              clientId={clientId}
              projectId={selectedProjectId}
              attachment={attachment}
              onRefresh={() => loadAllClientData(selectedProjectId)}
            />
          )}

          {/* Section Garantie (Stage 8) */}
          {hasSectionAccess(user, 'clients', 'workflow_warranty') && (
            <WarrantySection
              key={`warr-${selectedProjectId}`}
              clientId={clientId}
              projectId={selectedProjectId}
              warranty={warranty}
              onRefresh={() => loadAllClientData(selectedProjectId)}
            />
          )}

          {/* Section Maintenance (Stage 9) */}
          {hasSectionAccess(user, 'clients', 'workflow_maintenance') && (
            <MaintenanceSection
              key={`maint-${selectedProjectId}`}
              clientId={clientId}
              projectId={selectedProjectId}
              maintenances={maintenances}
              onRefresh={() => loadAllClientData(selectedProjectId)}
            />
          )}
        </div>
      )}

      {/* Tab 2: Vue d'ensemble & Données Légales */}
      {activeTab === 'overview' && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-6">
          <h3 className="text-sm font-bold text-white border-b border-[#293029] pb-3">
            Identifiants Juridiques & Fiscaux (Algérie)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#101411] p-4 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">NIF (Fiscal)</span>
              <span className="font-mono font-bold text-white text-sm mt-1 block">
                {client.nif || 'Non renseigné'}
              </span>
            </div>

            <div className="bg-[#101411] p-4 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">NIS (Statistique)</span>
              <span className="font-mono font-bold text-white text-sm mt-1 block">
                {client.nis || 'Non renseigné'}
              </span>
            </div>

            <div className="bg-[#101411] p-4 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">RC (Registre Commerce)</span>
              <span className="font-mono font-bold text-white text-sm mt-1 block">
                {client.rc || 'Non renseigné'}
              </span>
            </div>
          </div>

          <h3 className="text-sm font-bold text-white border-b border-[#293029] pb-3 pt-4">
            Coordonnées & Localisation
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#101411] p-4 rounded-xl border border-[#293029] space-y-2">
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Contact Principal</span>
                <span className="font-semibold text-zinc-200">{client.contact_person || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Téléphones</span>
                <span className="font-mono text-zinc-200">
                  {client.phone} {client.secondary_phone ? ` / ${client.secondary_phone}` : ''}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Email Professionnel</span>
                <span className="text-zinc-200">{client.email || 'N/A'}</span>
              </div>
            </div>

            <div className="bg-[#101411] p-4 rounded-xl border border-[#293029] space-y-2">
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Adresse & Ville</span>
                <span className="text-zinc-200">{client.address || ''} - {client.city || ''}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Wilaya</span>
                <span className="font-semibold text-[#A3DF02]">{client.wilaya || 'Algérie'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono text-zinc-500 block">Activité Commerciale</span>
                <span className="text-zinc-200">{client.business_activity || 'Non spécifié'}</span>
              </div>
            </div>
          </div>

          {client.notes && (
            <div>
              <span className="text-[10px] uppercase font-mono text-zinc-500 block mb-1">Notes Internes</span>
              <p className="text-xs text-zinc-300 bg-[#101411] p-3 rounded-xl border border-[#293029]">
                {client.notes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Gestion des Documents */}
      {activeTab === 'documents' && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#293029]">
            <div>
              <h3 className="text-sm font-bold text-white">Documents & Pièces Jointes</h3>
              <p className="text-xs text-zinc-400">Plans, devis PDF, PV d'attachement, certificats de garantie</p>
            </div>

            {/* Upload form */}
            <div className="flex items-center gap-2">
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="bg-[#101411] border border-[#293029] rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none"
              >
                <option value="DEVIS">Devis</option>
                <option value="ETUDE">Étude / Plans</option>
                <option value="ATTACHEMENT">Attachement</option>
                <option value="GARANTIE">Garantie</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="PHOTOS">Photos Chantier</option>
                <option value="CONTRACTS">Contrats</option>
                <option value="OTHER">Autre</option>
              </select>

              <label className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] transition-colors flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingDoc ? 'Envoi...' : 'Téléverser'}
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploadingDoc}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {documents.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              Aucun document téléversé pour l'instant.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-[#101411] border border-[#293029] p-3 rounded-xl flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0 text-[#A3DF02]">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{doc.original_filename}</div>
                      <div className="text-[10px] text-zinc-500 flex items-center gap-2">
                        <span className="uppercase text-[#A3DF02] font-mono">{doc.category}</span>
                        <span>{(doc.file_size / 1024).toFixed(0)} Ko</span>
                        <span>{format(new Date(doc.created_at), 'dd/MM/yyyy', { locale: fr })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={doc.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-[#171C18] hover:bg-zinc-800 text-zinc-300 hover:text-white"
                      title="Télécharger"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="p-1.5 rounded-lg hover:bg-red-950/40 text-zinc-500 hover:text-red-400"
                      title="Supprimer (archivage)"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Tâches associées */}
      {activeTab === 'tasks' && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#293029]">
            <h3 className="text-sm font-bold text-white">Tâches Internes Associées</h3>
            <span className="text-xs text-zinc-400">{tasks.length} tâche(s)</span>
          </div>

          {/* Quick task create */}
          <form onSubmit={handleCreateTask} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Ajouter une tâche pour ce client (ex: Contacter le client pour convenir du rdv de pose...)"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="flex-1 bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] whitespace-nowrap cursor-pointer"
            >
              Créer Tâche
            </button>
          </form>

          <div className="space-y-2">
            {tasks.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">Aucune tâche ouverte.</p>
            ) : (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="bg-[#101411] border border-[#293029] p-3 rounded-xl flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-white">{t.title}</div>
                    <div className="text-[10px] text-zinc-500 flex items-center gap-3">
                      <span>Priorité : <b className="text-zinc-300">{t.priority}</b></span>
                      <span>Assigné à : <b className="text-zinc-300">{t.assigned_user_name || 'Non assigné'}</b></span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.status === 'TERMINE'
                        ? 'bg-emerald-950/60 text-emerald-400'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Chronologie Immuable & Activity Log (Section 8 & 24) */}
      {activeTab === 'timeline' && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-6">
          <div className="pb-4 border-b border-[#293029]">
            <h3 className="text-sm font-bold text-white">Chronologie & Traçabilité Complète du Client</h3>
            <p className="text-xs text-zinc-400">
              Historique immuable consignant chaque événement, décision, note et changement d'étape
            </p>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
            {timeline.length === 0 ? (
              <p className="text-xs text-zinc-500">Aucun historique disponible.</p>
            ) : (
              timeline.map((act) => (
                <div key={act.id} className="relative group">
                  <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-[#A3DF02] ring-4 ring-[#171C18]" />
                  <div className="text-xs space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-200">{act.user_name}</span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {format(new Date(act.created_at), 'dd/MM/yyyy HH:mm:ss', { locale: fr })}
                      </span>
                    </div>
                    <p className="text-zinc-300 leading-relaxed bg-[#101411] p-2.5 rounded-lg border border-[#293029] mt-1">
                      {act.description}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal Modifier Client */}
      {showEditClientModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-lg p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">Modifier le Client</h3>
              <button onClick={() => setShowEditClientModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClient} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Raison sociale"
                value={clientForm.company_name}
                onChange={(e) => setClientForm({ ...clientForm, company_name: e.target.value })}
                className="sm:col-span-2 bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="Contact"
                value={clientForm.contact_person}
                onChange={(e) => setClientForm({ ...clientForm, contact_person: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                required
                placeholder="Téléphone"
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="Email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="Wilaya"
                value={clientForm.wilaya}
                onChange={(e) => setClientForm({ ...clientForm, wilaya: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="Adresse"
                value={clientForm.address}
                onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                className="sm:col-span-2 bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <input
                placeholder="NIF"
                value={clientForm.nif}
                onChange={(e) => setClientForm({ ...clientForm, nif: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white font-mono"
              />
              <input
                placeholder="RC"
                value={clientForm.rc}
                onChange={(e) => setClientForm({ ...clientForm, rc: e.target.value })}
                className="bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white font-mono"
              />
              <textarea
                rows={2}
                placeholder="Notes"
                value={clientForm.notes}
                onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                className="sm:col-span-2 bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
              />
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditClientModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Créer / Modifier Projet */}
      {showProjectModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">
                {editingProjectId ? 'Modifier le Projet' : 'Nouveau Projet pour ce Client'}
              </h3>
              <button onClick={() => setShowProjectModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProject} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-300 font-semibold mb-1">Titre du projet *</label>
                <input
                  required
                  placeholder="ex: Vidéosurveillance Entrepôt Bloc B"
                  value={projectForm.title}
                  onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  className="w-full bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-300 font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Détails, site d'installation, équipements..."
                  value={projectForm.description}
                  onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  className="w-full bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
                />
              </div>
              {editingProjectId && (
                <div>
                  <label className="block text-zinc-300 font-semibold mb-1">Statut du projet</label>
                  <select
                    value={projectForm.status}
                    onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                    className="w-full bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-white"
                  >
                    <option value="EN_COURS">EN_COURS</option>
                    <option value="EN_ATTENTE">EN_ATTENTE</option>
                    <option value="TERMINE">TERMINE</option>
                    <option value="ANNULE">ANNULE</option>
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] cursor-pointer"
                >
                  {editingProjectId ? 'Enregistrer' : 'Créer le Projet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

