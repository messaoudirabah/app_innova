import React, { useState, useEffect } from 'react';
import { clientService } from '../../services/clientService';
import { Client } from '../../types';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Download,
  Filter,
  Phone,
  MapPin,
  Building2,
  Calendar,
  AlertCircle,
  X,
  CheckCircle2
} from 'lucide-react';
import { StageBadge } from '../../components/StageBadge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '../../stores/authStore';
import { hasSectionAccess } from '../../utils/pagePermissions';

const ALGERIAN_WILAYAS = [
  'Toutes les Wilayas',
  'Alger',
  'Oran',
  'Constantine',
  'Béjaïa',
  'Blida',
  'Annaba',
  'Sétif',
  'Batna',
  'Tlemcen',
  'Tizi Ouzou',
  'Boumerdès',
  'Tipaza',
  'Chlef',
  'Biskra',
  'Djelfa',
  'Médéa',
  'Mostaganem',
  'M’Sila',
  'Mascara',
  'Ouargla',
  'Bordj Bou Arréridj',
  'El Oued',
  'Ghardaïa',
  'Autre Wilaya'
];

export const ClientList: React.FC = () => {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const shouldOpenNew = searchParams.get('new') === 'true';

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [selectedWilaya, setSelectedWilaya] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(shouldOpenNew);

  // New Client Form state
  const [formData, setFormData] = useState({
    company_name: '',
    contact_person: '',
    phone: '',
    secondary_phone: '',
    email: '',
    address: '',
    city: '',
    wilaya: 'Alger',
    nif: '',
    nis: '',
    rc: '',
    business_activity: '',
    notes: ''
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const data = await clientService.getClients({
        q: search.trim() || undefined,
        status: statusFilter || undefined,
        wilaya: selectedWilaya && selectedWilaya !== 'Toutes les Wilayas' ? selectedWilaya : undefined,
      });
      setClients(data);
    } catch (err) {
      console.error('Error fetching clients', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [search, selectedWilaya, statusFilter]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.company_name.trim()) {
      setFormError('La raison sociale de l\'entreprise est obligatoire.');
      return;
    }
    if (!formData.phone.trim()) {
      setFormError('Le numéro de téléphone principal est obligatoire.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await clientService.createClient(formData);
      setIsModalOpen(false);
      setFormData({
        company_name: '',
        contact_person: '',
        phone: '',
        secondary_phone: '',
        email: '',
        address: '',
        city: '',
        wilaya: 'Alger',
        nif: '',
        nis: '',
        rc: '',
        business_activity: '',
        notes: ''
      });
      fetchClients();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Erreur lors de la création du client.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Dossiers Clients & Workflows</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Gestion du cycle complet : de la prospection à la garantie et la maintenance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={clientService.downloadCsvUrl()}
            download
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-[#101411] hover:bg-zinc-800 border border-[#293029] transition-colors flex items-center gap-1.5"
            title="Export Excel UTF-8 BOM"
          >
            <Download className="w-4 h-4" />
            Exporter CSV
          </a>

          {hasSectionAccess(user, 'clients', 'create_client') && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] transition-colors flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Nouveau Client
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search text input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher par nom, entreprise, téléphone, code CL, NIF..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#101411] border border-[#293029] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#A3DF02] transition-colors"
            />
          </div>

          {/* Wilaya Filter */}
          <div className="w-full sm:w-56">
            <select
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-[#A3DF02]"
            >
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w === 'Toutes les Wilayas' ? '' : w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Quick Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { label: 'Tous les statuts', val: '' },
            { label: 'Nouveau', val: 'Nouveau' },
            { label: 'En étude', val: 'En étude' },
            { label: 'Devis envoyé', val: 'Devis envoyé' },
            { label: 'Devis accepté', val: 'Devis accepté' },
            { label: 'En préparation', val: 'En préparation' },
            { label: 'Travaux en cours', val: 'Travaux en cours' },
            { label: 'Sous garantie', val: 'Sous garantie' },
            { label: 'Maintenance', val: 'Maintenance' },
          ].map((tab) => (
            <button
              key={tab.label}
              onClick={() => setStatusFilter(tab.val)}
              className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === tab.val
                  ? 'bg-[#A3DF02] text-black font-bold'
                  : 'bg-[#101411] text-zinc-400 hover:text-white border border-[#293029]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clients Cards / Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-[#171C18] border border-[#293029] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-12 text-center space-y-3">
          <Building2 className="w-10 h-10 text-zinc-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Aucun client trouvé</h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Aucun dossier ne correspond à vos filtres de recherche. Vous pouvez créer un nouveau client dès maintenant.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] inline-flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Créer un dossier client
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map((client) => (
            <Link
              key={client.id}
              to={`/clients/${client.id}`}
              className="block bg-[#171C18] hover:bg-[#1a201b] border border-[#293029] hover:border-zinc-700 rounded-xl p-4 transition-all shadow-sm group"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Left Client Identifiers */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                      {client.code}
                    </span>
                    <h2 className="text-sm font-bold text-white group-hover:text-[#A3DF02] transition-colors">
                      {client.company_name}
                    </h2>
                    <StageBadge stage={client.current_stage || 'CLIENT'} />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                    {client.contact_person && (
                      <span className="text-zinc-300 font-medium">{client.contact_person}</span>
                    )}
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-zinc-500" />
                      {client.phone}
                    </span>
                    {(client.city || client.wilaya) && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                        {client.city} {client.wilaya ? `(${client.wilaya})` : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Next Action & Deadline */}
                <div className="flex items-center gap-4 border-t md:border-t-0 border-[#293029] pt-2 md:pt-0">
                  <div className="text-left md:text-right">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                      Prochaine Action Attendue
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 block truncate max-w-xs">
                      {client.next_action || 'Démarrer l\'étude'}
                    </span>
                  </div>

                  <div className="hidden sm:block text-right min-w-[90px]">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                      Responsable
                    </span>
                    <span className="text-xs font-medium text-zinc-300 block truncate">
                      {client.assigned_user_name || 'Non assigné'}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Modal Nouveau Client */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#293029] mb-4">
              <div>
                <h2 className="text-base font-bold text-white">Nouveau Dossier Client & Workflow</h2>
                <p className="text-xs text-zinc-400">Renseignez les données légales et techniques de l'entreprise</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Raison Sociale / Entreprise <span className="text-[#A3DF02]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    placeholder="ex: GROUPE SIDER & METALLURGIE SARL"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Personne de contact / Titre</label>
                  <input
                    type="text"
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    placeholder="ex: M. Ali Mansouri (Directeur Technique)"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Téléphone Principal <span className="text-[#A3DF02]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="ex: 0550 12 34 56"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Téléphone Secondaire</label>
                  <input
                    type="text"
                    value={formData.secondary_phone}
                    onChange={(e) => setFormData({ ...formData, secondary_phone: e.target.value })}
                    placeholder="ex: 023 45 67 89"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Email Entreprise</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contact@sider-dz.com"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Ville / Commune</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="ex: Rouiba, El Harrach, Bir El Djir"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Wilaya</label>
                  <select
                    value={formData.wilaya}
                    onChange={(e) => setFormData({ ...formData, wilaya: e.target.value })}
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  >
                    {ALGERIAN_WILAYAS.filter((w) => w !== 'Toutes les Wilayas').map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fiscal data */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">NIF (Identifiant Fiscal)</label>
                  <input
                    type="text"
                    value={formData.nif}
                    onChange={(e) => setFormData({ ...formData, nif: e.target.value })}
                    placeholder="0018160..."
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">RC (Registre Commerce)</label>
                  <input
                    type="text"
                    value={formData.rc}
                    onChange={(e) => setFormData({ ...formData, rc: e.target.value })}
                    placeholder="16/00-..."
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">Activité de l'entreprise</label>
                  <input
                    type="text"
                    value={formData.business_activity}
                    onChange={(e) => setFormData({ ...formData, business_activity: e.target.value })}
                    placeholder="ex: Industrie Chimique, Logistique, Hôtellerie, Clinique..."
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Notes initiales & Besoins de sécurité
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Précisez le besoin client (ex: vidéosurveillance 16 caméras, contrôle d'accès biométrique, alarme incendie...)"
                    className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                  />
                </div>
              </div>

              {/* Action buttons (UX requirement Section 48: Enregistrer & Annuler) */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#293029]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-transparent border border-zinc-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] disabled:opacity-50 shadow-md shadow-[#A3DF02]/20"
                >
                  {submitting ? 'Création en cours...' : 'Enregistrer le client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

