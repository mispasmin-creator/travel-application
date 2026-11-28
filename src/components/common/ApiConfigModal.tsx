import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, Database, ShieldCheck, HelpCircle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ACTIVE_DEPLOYMENT_URL } from '../../services/api';

interface ApiConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiConfigModal: React.FC<ApiConfigModalProps> = ({ isOpen, onClose }) => {
  const { apiUrl, updateApiUrl, connectionStatus, isCheckingConnection } = useData();
  const [inputUrl, setInputUrl] = useState(apiUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateApiUrl(inputUrl);
    setIsSaving(false);
  };

  const handleResetDefault = async () => {
    setInputUrl(ACTIVE_DEPLOYMENT_URL);
    setIsSaving(true);
    await updateApiUrl(ACTIVE_DEPLOYMENT_URL);
    setIsSaving(false);
  };

  const statusBanner =
    connectionStatus === 'connected'
      ? {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
          title: 'Connected to Live Google Apps Script',
          body: 'All data reads and workflow updates are synchronized directly with your Google Sheet.',
        }
      : connectionStatus === 'demo'
      ? {
          bg: 'bg-amber-50 border-amber-200 text-amber-800',
          icon: <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
          title: 'Active Mode: Local Demo Data',
          body: 'Operating in instant interactive demo mode with sample records across all 5 workflow stages.',
        }
      : {
          bg: 'bg-rose-50 border-rose-200 text-rose-800',
          icon: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />,
          title: 'Backend Not Connected / Verification Failed',
          body: 'Please check the deployed Web App URL and ensure "Who has access: Anyone" is selected.',
        };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl flex flex-col max-h-[90vh] animate-scale-up overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Backend Configuration
              </h3>
              <p className="text-xs text-slate-500">
                Connect to your live Google Sheets Web App endpoint
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm flex-1">
          {/* Status Banner */}
          <div className={`p-4 rounded-xl border flex items-start gap-3 ${statusBanner.bg}`}>
            {statusBanner.icon}
            <div>
              <span className="font-bold block text-sm">{statusBanner.title}</span>
              <p className="text-xs opacity-90 mt-0.5">{statusBanner.body}</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Apps Script Web App URL
              </label>
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono text-xs px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:bg-white transition-all"
              />
              <p className="text-xs text-slate-400 mt-1">
                Must end with <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded font-mono text-[11px]">/exec</code> from your Apps Script deployment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isSaving || isCheckingConnection}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg px-4 py-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSaving || isCheckingConnection ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{isSaving ? 'Testing & Saving...' : 'Save & Test Connection'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefault}
                disabled={isSaving || isCheckingConnection}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Reset to Default Google Sheet URL
              </button>
            </div>
          </form>

          {/* Deployment Instructions Accordion */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
            <button
              type="button"
              onClick={() => setShowInstructions(!showInstructions)}
              className="w-full px-4 py-3 flex items-center justify-between text-left transition-colors hover:bg-slate-100/70 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                <span>Deployment Guide for Google Apps Script</span>
              </div>
              <span className="text-xs font-semibold text-indigo-600">
                {showInstructions ? 'Hide' : 'Show'}
              </span>
            </button>

            {showInstructions && (
              <div className="px-4 pb-4 text-xs space-y-2.5 border-t border-slate-200 pt-3 bg-white text-slate-600">
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                  <li>In your Google Sheet, open <strong>Extensions &gt; Apps Script</strong>.</li>
                  <li>Paste the backend script with <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">doGet</code> and <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">doPost</code> handlers.</li>
                  <li>Click <strong>Deploy &gt; New deployment</strong> in the top right.</li>
                  <li>Select type: <strong>Web app</strong>.</li>
                  <li>Set <strong>Execute as:</strong> <strong className="text-slate-900">Me (your account)</strong>.</li>
                  <li>Set <strong>Who has access:</strong> <strong className="text-indigo-600">Anyone</strong> (critical for direct web access).</li>
                  <li>Click <strong>Deploy</strong> and copy the generated <strong>Web app URL</strong>.</li>
                </ol>
                <div className="pt-2">
                  <a
                    href="https://developers.google.com/apps-script/guides/web"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                  >
                    Google Web App Documentation <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
