/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LibrarySettings } from '../types';
import { 
  Settings, 
  Save, 
  RefreshCw, 
  Trash2, 
  ExternalLink, 
  AlertTriangle, 
  Info,
  ShieldCheck,
  FileSpreadsheet
} from 'lucide-react';

interface SettingsViewProps {
  settings: LibrarySettings;
  onUpdateSettings: (newSettings: LibrarySettings) => Promise<void>;
  onResetDatabase: () => Promise<void>;
  isLibrarian: boolean;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  spreadsheetId?: string | null;
}

export default function SettingsView({ 
  settings, 
  onUpdateSettings, 
  onResetDatabase, 
  isLibrarian, 
  showToast,
  spreadsheetId
}: SettingsViewProps) {
  const [libraryName, setLibraryName] = useState(settings.libraryName);
  const [maxBooks, setMaxBooks] = useState(settings.maxBooksAllowed);
  const [loanPeriod, setLoanPeriod] = useState(settings.loanPeriodDays);
  const [finePerDay, setFinePerDay] = useState(settings.finePerDay);
  const [maxRenewals, setMaxRenewals] = useState(settings.maxRenewals);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLibrarian) {
      showToast('Only authorized librarians can edit settings', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const updated: LibrarySettings = {
        libraryName,
        maxBooksAllowed: Number(maxBooks),
        loanPeriodDays: Number(loanPeriod),
        finePerDay: Number(finePerDay),
        maxRenewals: Number(maxRenewals),
        libraryLogoUrl: settings.libraryLogoUrl
      };
      await onUpdateSettings(updated);
      showToast('Library configuration updated successfully', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error updating configurations', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!isLibrarian) return;
    const confirmed = window.confirm(
      'WARNING: Are you sure you want to completely RESET the database? This will clear all test transaction records, all custom books, and reset member ledgers back to seed demo defaults. This is permanent.'
    );
    if (!confirmed) return;

    setIsResetting(true);
    try {
      await onResetDatabase();
      showToast('Database reset successfully back to seed defaults!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error resetting database', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Page Title */}
      <div className="pb-4 border-b border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 font-display flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-800" />
          <span>Library Settings & Constraints</span>
        </h2>
        <p className="text-xs text-gray-500">Configure loan limits, fine structures, active Google Sheet integrations, and database resets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Settings form */}
        <div className="md:col-span-2">
          <form onSubmit={handleSave} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Institution / Academy Name</label>
              <input
                type="text"
                disabled={!isLibrarian}
                value={libraryName}
                onChange={(e) => setLibraryName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Max Books Allowed / Student</label>
                <input
                  type="number"
                  disabled={!isLibrarian}
                  min={1}
                  value={maxBooks}
                  onChange={(e) => setMaxBooks(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-60"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Loan Period (Days)</label>
                <input
                  type="number"
                  disabled={!isLibrarian}
                  min={1}
                  value={loanPeriod}
                  onChange={(e) => setLoanPeriod(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Overdue Fine Per Day ($)</label>
                <input
                  type="number"
                  disabled={!isLibrarian}
                  step="0.01"
                  min="0.00"
                  value={finePerDay}
                  onChange={(e) => setFinePerDay(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-60"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Max Renewals Allowed</label>
                <input
                  type="number"
                  disabled={!isLibrarian}
                  min={1}
                  value={maxRenewals}
                  onChange={(e) => setMaxRenewals(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-60"
                />
              </div>
            </div>

            {isLibrarian && (
              <div className="pt-4 border-t border-gray-50 flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-850/10 cursor-pointer transition-colors"
                >
                  <Save className="w-4 h-4 text-gold-400" />
                  <span>{isSaving ? 'Saving Configurations...' : 'Save Configurations'}</span>
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Info & Administration Column */}
        <div className="space-y-4">
          
          {/* Active sheets link */}
          {spreadsheetId && (
            <div className="bg-emerald-50/50 p-5 rounded-3xl border border-emerald-100 shadow-sm flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-emerald-900 font-display flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4.5 h-4.5 text-emerald-800" />
                  <span>Connected Sheet Database</span>
                </h4>
                <p className="text-[11px] text-emerald-800/80 leading-relaxed mt-2">
                  The Al Hidaya Library system is fully synced in real-time to your custom Google Spreadsheet file.
                </p>
                <span className="text-[10px] text-emerald-800/60 font-mono mt-1.5 block truncate">ID: {spreadsheetId}</span>
              </div>
              <a
                href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 flex items-center justify-center gap-1 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer text-center"
              >
                <span>Open Google Sheet</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Sandbox status */}
          {!spreadsheetId && (
            <div className="bg-amber-50/40 p-5 rounded-3xl border border-amber-100 shadow-sm">
              <h4 className="text-xs font-bold text-amber-900 font-display flex items-center gap-1.5">
                <Info className="w-4.5 h-4.5 text-amber-700" />
                <span>Sandbox Sandbox Mode</span>
              </h4>
              <p className="text-[11px] text-amber-850 leading-relaxed mt-2">
                Currently operating in a secure, local sandbox environment. Logging into Google Sheets in the header will sync this database securely to your Drive account.
              </p>
            </div>
          )}

          {/* Database Resets */}
          {isLibrarian && (
            <div className="bg-white p-5 rounded-3xl border border-gray-150 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-gray-800 font-display flex items-center gap-1.5 text-red-700">
                <AlertTriangle className="w-4.5 h-4.5" />
                <span>Librarian Administration</span>
              </h4>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Clear all custom entries, transaction records, and reset the database back to clean institute demo values.
              </p>
              <button
                onClick={handleReset}
                disabled={isResetting}
                className="w-full py-2.5 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-red-200"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isResetting ? 'Resetting Database...' : 'Factory Reset Database'}</span>
              </button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
