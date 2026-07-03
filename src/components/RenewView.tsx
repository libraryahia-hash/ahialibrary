/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Book, IssueRecord, LibrarySettings } from '../types';
import { 
  Search, 
  RefreshCw, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  User, 
  BookOpen, 
  Undo2,
  ListRestart
} from 'lucide-react';

interface RenewViewProps {
  books: Book[];
  issues: IssueRecord[];
  settings: LibrarySettings;
  onRenewBook: (transactionId: string, librarianName: string) => Promise<IssueRecord>;
  librarianName: string;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function RenewView({ 
  books, 
  issues, 
  settings, 
  onRenewBook, 
  librarianName, 
  showToast 
}: RenewViewProps) {
  const [search, setSearch] = useState('');
  const [selectedTxId, setSelectedTxId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active (unreturned) issues
  const activeIssues = useMemo(() => {
    return issues.filter(i => i.status !== 'Returned');
  }, [issues]);

  // Combined Search and Filters
  const filteredIssues = useMemo(() => {
    const q = search.toLowerCase();
    return activeIssues.filter(i => {
      return (
        i.bookTitle.toLowerCase().includes(q) ||
        i.memberName.toLowerCase().includes(q) ||
        i.memberId.toLowerCase().includes(q) ||
        i.bookId.toLowerCase().includes(q) ||
        i.transactionId.toLowerCase().includes(q)
      );
    });
  }, [activeIssues, search]);

  // Selected Transaction details
  const selectedTx = useMemo(() => {
    const tx = issues.find(i => i.transactionId === selectedTxId);
    if (!tx || tx.status === 'Returned') return null;
    return tx;
  }, [issues, selectedTxId]);

  // Calculate new extended due date
  const computedNewDueDate = useMemo(() => {
    if (!selectedTx) return '';
    // Extend based on the existing due date
    const currentDue = new Date(selectedTx.dueDate);
    currentDue.setDate(currentDue.getDate() + settings.loanPeriodDays);
    return currentDue.toISOString().split('T')[0];
  }, [selectedTx, settings.loanPeriodDays]);

  const canRenew = useMemo(() => {
    if (!selectedTx) return false;
    return selectedTx.renewalCount < settings.maxRenewals;
  }, [selectedTx, settings.maxRenewals]);

  // Execute renewal
  const handleRenew = async () => {
    if (!selectedTxId || !selectedTx) return;

    if (!canRenew) {
      showToast(`Cannot renew: Maximum renewal limit reached (${settings.maxRenewals} times).`, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const renewedRecord = await onRenewBook(selectedTxId, librarianName);
      showToast(`Renewal successful! New due date: ${renewedRecord.dueDate}`, 'success');
      setSelectedTxId('');
    } catch (err: any) {
      showToast(err.message || 'Error renewing book', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="pb-4 border-b border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 font-display flex items-center gap-2">
          <RefreshCw className="w-6 h-6 text-emerald-800" />
          <span>Renew Lending Contract</span>
        </h2>
        <p className="text-xs text-gray-500">Extend return deadlines for active checkout contracts in the database</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Search Section */}
        <div className="lg:col-span-2 space-y-4">
          
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-gray-800 font-display mb-4">Search Active Lending Log</h3>
            
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Type Book Title, Member ID, Name, or Transaction ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
              />
            </div>

            {/* List of active loans */}
            <div className="mt-4 border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-60 overflow-y-auto">
              {filteredIssues.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">
                  No active checked out textbooks matches your keywords.
                </div>
              ) : (
                filteredIssues.map((i) => {
                  const isSelected = selectedTxId === i.transactionId;
                  const isLimitReached = i.renewalCount >= settings.maxRenewals;
                  return (
                    <div 
                      key={i.transactionId}
                      onClick={() => setSelectedTxId(i.transactionId)}
                      className={`p-3 flex items-center justify-between text-xs cursor-pointer transition-colors
                        ${isSelected ? 'bg-emerald-50/50' : 'hover:bg-gray-50/50'}
                      `}
                    >
                      <div className="max-w-[70%]">
                        <p className="font-bold text-gray-800 truncate">{i.bookTitle}</p>
                        <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                          Borrower: {i.memberName} ({i.memberId}) · Renewals: {i.renewalCount}/{settings.maxRenewals}
                        </p>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold 
                          ${isLimitReached 
                            ? 'bg-red-50 text-red-700' 
                            : 'bg-emerald-50 text-emerald-800'
                          }
                        `}>
                          {i.renewalCount} Renewed
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono font-bold">Due: {i.dueDate}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected transaction renewal form */}
          {selectedTx && (
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Renewal Assessment</h3>
              
              <div className="grid grid-cols-2 gap-4 text-xs p-4 bg-gray-50 border border-gray-100 rounded-xl">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold block">Borrower Name</span>
                  <span className="font-bold text-gray-700 flex items-center gap-1 mt-0.5">
                    <User className="w-4 h-4 text-emerald-800/60" />
                    <span>{selectedTx.memberName} ({selectedTx.memberId})</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold block">Textbook Volume</span>
                  <span className="font-bold text-gray-700 flex items-center gap-1 mt-0.5 truncate">
                    <BookOpen className="w-4 h-4 text-emerald-800/60" />
                    <span>{selectedTx.bookTitle}</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold block">Current Term Due Date</span>
                  <span className="font-semibold text-gray-700 block mt-0.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    <span>{selectedTx.dueDate}</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold block">Previous Renewals Logged</span>
                  <span className="font-bold text-gray-700 block mt-0.5">{selectedTx.renewalCount} of {settings.maxRenewals} Allowed</span>
                </div>
              </div>

              {/* Extended term summary */}
              <div className={`p-4 rounded-xl flex items-center justify-between border
                ${canRenew 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-red-50 border-red-100 text-red-800'
                }
              `}>
                <div className="flex items-center gap-2">
                  <Clock className={`w-5 h-5 ${canRenew ? 'text-emerald-700' : 'text-red-600'}`} />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block">Proposed Term Extension</span>
                    {canRenew ? (
                      <span className="text-xs font-black">Extend Due Date to {computedNewDueDate} (+{settings.loanPeriodDays} days)</span>
                    ) : (
                      <span className="text-xs font-black">Renewal Blocked: Limit Exceeded</span>
                    )}
                  </div>
                </div>
                {!canRenew && (
                  <span className="text-[10px] bg-red-100 text-red-800 px-2.5 py-1 rounded-lg font-bold">
                    Blocked
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedTxId('')}
                  className="px-4 py-2.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>Deselect</span>
                </button>
                <button
                  onClick={handleRenew}
                  disabled={isSubmitting || !canRenew}
                  className="flex-grow py-3 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all text-center cursor-pointer shadow-md shadow-emerald-850/10"
                >
                  {isSubmitting ? 'Recording renewal ledger...' : 'Confirm Renewal Term Extension'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Right Info Card Section */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3">Academic Renewal Policy</h4>
            <div className="space-y-3 text-xs text-gray-500 leading-relaxed">
              <p>
                Al Hidaya Islamic Academy allows a maximum of **{settings.maxRenewals} consecutive renewals** per textbook volume to guarantee catalog circulation.
              </p>
              <p>
                Once the limit is reached, the student must return the textbook physically to the librarian for auditing and shelf restocking, before requesting a new checkout.
              </p>
              <div className="p-3 bg-amber-50 border border-amber-100 text-amber-800 rounded-xl flex items-start gap-2 text-[11px] mt-4">
                <AlertTriangle className="w-4.5 h-4.5 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>Overdue items that have accumulated fine balances can still be renewed, which halts further fine accumulations. Fine values are persisted.</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
