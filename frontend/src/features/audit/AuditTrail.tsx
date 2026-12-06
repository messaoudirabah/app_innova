import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { ShieldCheck, Filter, User, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const AuditTrail: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAudit = async () => {
      try {
        const res = await api.get('/audit/logs');
        setLogs(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAudit();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#A3DF02]" />
          Journal d'Audit & Sécurité Administrateur
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Registre immuable des accès, créations, modifications de devis, décisions et permissions
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-[#171C18] border border-[#293029] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-12 text-center text-zinc-500 text-xs">
          Aucun événement d'audit enregistré.
        </div>
      ) : (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#101411] border-b border-[#293029] text-[10px] uppercase font-mono text-zinc-400">
                <tr>
                  <th className="py-3 px-4">Date & Heure</th>
                  <th className="py-3 px-4">Utilisateur</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entité</th>
                  <th className="py-3 px-4">ID Objet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#293029] text-zinc-300">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-500">
                      {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm:ss', { locale: fr })}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">{log.user_name}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono px-2 py-0.5 rounded bg-zinc-800 text-[#A3DF02] text-[10px]">
                        {log.action_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-300">{log.entity_type}</td>
                    <td className="py-3 px-4 font-mono text-zinc-500">{log.entity_id || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

