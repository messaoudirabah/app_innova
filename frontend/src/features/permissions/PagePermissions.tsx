import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronRight, KeyRound, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { api } from '../../services/api';
import type { User } from '../../types';
import { APP_PAGES, getEffectiveAllowedPages, getEffectivePageSections } from '../../utils/pagePermissions';
import { useAuthStore } from '../../stores/authStore';

export const PagePermissions: React.FC = () => {
  const { user: currentUser, initAuth } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [pageDrafts, setPageDrafts] = useState<Record<number, string[]>>({});
  const [sectionDrafts, setSectionDrafts] = useState<Record<number, Record<string, string[]>>>({});
  const [expandedUsers, setExpandedUsers] = useState<Record<number, boolean>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await api.get<User[]>('/users', { params: { active_only: false } });
      setUsers(res.data);
      const initialPages: Record<number, string[]> = {};
      const initialSections: Record<number, Record<string, string[]>> = {};
      for (const u of res.data) {
        initialPages[u.id] = getEffectiveAllowedPages(u);
        initialSections[u.id] = getEffectivePageSections(u);
      }
      setPageDrafts(initialPages);
      setSectionDrafts(initialSections);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function togglePage(userId: number, pageKey: string) {
    setPageDrafts((prev) => {
      const curr = prev[userId] || [];
      const next = curr.includes(pageKey) ? curr.filter((k) => k !== pageKey) : [...curr, pageKey];
      return { ...prev, [userId]: next };
    });
  }

  function toggleSection(userId: number, pageKey: string, sectionKey: string) {
    setSectionDrafts((prev) => {
      const userMap = prev[userId] || {};
      const curr = userMap[pageKey] || [];
      const next = curr.includes(sectionKey) ? curr.filter((k) => k !== sectionKey) : [...curr, sectionKey];
      return {
        ...prev,
        [userId]: { ...userMap, [pageKey]: next },
      };
    });
  }

  function setAllPages(userId: number, enabled: boolean) {
    setPageDrafts((prev) => ({
      ...prev,
      [userId]: enabled ? APP_PAGES.map((p) => p.key) : [],
    }));
    const fullSections: Record<string, string[]> = {};
    for (const p of APP_PAGES) {
      fullSections[p.key] = enabled ? p.sections.map((s) => s.key) : [];
    }
    setSectionDrafts((prev) => ({ ...prev, [userId]: fullSections }));
  }

  async function saveUserPermissions(u: User) {
    setSavingId(u.id);
    try {
      const allowed_pages = pageDrafts[u.id] || [];
      const page_sections = sectionDrafts[u.id] || {};
      await api.put(`/users/${u.id}/permissions`, { allowed_pages, page_sections });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, allowed_pages, page_sections } : x)));
      if (currentUser?.id === u.id) {
        await initAuth();
      }
      setSavedId(u.id);
      setTimeout(() => setSavedId(null), 2200);
    } finally {
      setSavingId(null);
    }
  }

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.first_name.toLowerCase().includes(q) ||
      u.last_name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.role?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
            <KeyRound className="w-6 h-6 text-[#A3DF02]" />
            Permissions des Pages &amp; Sections
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Choisissez quelles pages et quelles sections à l&apos;intérieur de chaque page l&apos;utilisateur peut voir
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un utilisateur..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#171C18] border border-[#293029] text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#A3DF02]"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-7 h-7 border-2 border-[#A3DF02] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((u) => {
            const selectedPages = pageDrafts[u.id] || [];
            const selectedSections = sectionDrafts[u.id] || {};
            const isSuper = u.role?.slug === 'super_admin';
            const isExpanded = expandedUsers[u.id] ?? true;

            return (
              <div
                key={u.id}
                className="bg-[#101411] border border-[#293029] rounded-xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedUsers((prev) => ({ ...prev, [u.id]: !isExpanded }))}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-zinc-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-zinc-400" />
                    )}
                    <div className="w-10 h-10 rounded-full bg-[#A3DF02]/15 border border-[#A3DF02]/30 text-[#A3DF02] font-bold flex items-center justify-center text-sm">
                      {u.first_name[0]}
                      {u.last_name[0]}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {u.first_name} {u.last_name}
                        </span>
                        <span className="text-xs font-mono text-zinc-400">@{u.username}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#171C18] border border-[#293029] text-[#A3DF02]">
                          {u.role?.name || 'Utilisateur'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {selectedPages.length} / {APP_PAGES.length} page(s) autorisée(s)
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAllPages(u.id, true)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#171C18] hover:bg-[#222923] border border-[#293029] text-xs font-semibold text-zinc-300 cursor-pointer"
                    >
                      Tout autoriser
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllPages(u.id, false)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#171C18] hover:bg-[#222923] border border-[#293029] text-xs font-semibold text-zinc-400 cursor-pointer"
                    >
                      Tout retirer
                    </button>
                    <button
                      type="button"
                      disabled={savingId === u.id}
                      onClick={() => saveUserPermissions(u)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#A3DF02] hover:bg-[#92c802] text-[#0B0F0C] text-xs font-bold transition cursor-pointer disabled:opacity-60"
                    >
                      {savedId === u.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Enregistré
                        </>
                      ) : savingId === u.id ? (
                        'Enregistrement...'
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Enregistrer
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isSuper && (
                  <div className="flex items-center gap-2 text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    Le Super Administrateur garde toujours l&apos;accès à la page Permissions Pages.
                  </div>
                )}

                {isExpanded && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                    {APP_PAGES.map((page) => {
                      const pageActive = selectedPages.includes(page.key);
                      const pageSec = selectedSections[page.key] || [];
                      return (
                        <div
                          key={page.key}
                          className={`rounded-xl border p-3.5 transition ${
                            pageActive
                              ? 'bg-[#171C18] border-[#A3DF02]/35'
                              : 'bg-[#0D110E] border-[#293029] opacity-65'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-white">{page.label}</div>
                              <div className="text-[10px] text-zinc-400">{page.description}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => togglePage(u.id, page.key)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                                pageActive
                                  ? 'bg-[#A3DF02] text-[#0B0F0C]'
                                  : 'bg-[#101411] border border-[#293029] text-zinc-400 hover:text-white'
                              }`}
                            >
                              {pageActive ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                              {pageActive ? 'Visible' : 'Masquée'}
                            </button>
                          </div>

                          {pageActive && page.sections.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-[#293029] flex flex-wrap gap-1.5">
                              {page.sections.map((sec) => {
                                const secActive = pageSec.includes(sec.key);
                                return (
                                  <button
                                    key={sec.key}
                                    type="button"
                                    onClick={() => toggleSection(u.id, page.key, sec.key)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                      secActive
                                        ? 'bg-[#A3DF02]/15 border-[#A3DF02]/40 text-[#A3DF02]'
                                        : 'bg-[#101411] border-[#293029] text-zinc-500 hover:text-zinc-300'
                                    }`}
                                  >
                                    {secActive ? <Check className="w-3 h-3" /> : <X className="w-2.5 h-2.5" />}
                                    {sec.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-12 text-zinc-500 text-sm">Aucun utilisateur trouvé.</div>
          )}
        </div>
      )}
    </div>
  );
};
