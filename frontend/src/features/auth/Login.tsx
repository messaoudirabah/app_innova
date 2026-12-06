import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { useNavigate } from 'react-router-dom';
import { Lock, User, AlertCircle, ArrowRight, Server } from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl } from '../../services/api';

export const Login: React.FC = () => {
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      setApiBaseUrl(serverUrl);
      await login(identifier, password);
      navigate('/');
    } catch (err: any) {
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else {
        setError(
          `Impossible de joindre le serveur (${getApiBaseUrl()}). Vérifiez votre connexion internet.`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F0C] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background technical accent glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#A3DF02]/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md bg-[#171C18] border border-[#293029] rounded-2xl shadow-2xl p-8 relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <img
            src="./favicon.png"
            alt="INNOVA SYSTÈME"
            className="w-16 h-16 rounded-2xl object-contain mx-auto mb-4 shadow-[0_0_25px_rgba(163,223,2,0.4)]"
          />
          <h1 className="text-2xl font-black text-white tracking-tight">INNOVA SYSTÈME</h1>
          <p className="text-xs text-zinc-400 mt-1 font-medium">
            Plateforme d'Entreprise & Gestion du Cycle Client
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 font-mono">
              Identifiant / Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ex: admin ou contact@innova.dz"
                className="w-full bg-[#101411] border border-[#293029] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#A3DF02] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5 font-mono">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#101411] border border-[#293029] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#A3DF02] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl font-bold text-sm text-black bg-[#A3DF02] hover:bg-[#8ec202] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-[#A3DF02]/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Connexion en cours...' : 'Se connecter'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowServerConfig((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-[#A3DF02] transition-colors cursor-pointer"
            >
              <Server className="w-3.5 h-3.5" />
              <span>{showServerConfig ? 'Masquer serveur API' : 'Configurer serveur API'}</span>
            </button>
            {showServerConfig && (
              <input
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://192.168.1.2:8000/api/v1"
                className="mt-2 w-full bg-[#101411] border border-[#293029] rounded-lg px-3 py-2 text-xs text-zinc-200 font-mono focus:outline-none focus:border-[#A3DF02]"
              />
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

