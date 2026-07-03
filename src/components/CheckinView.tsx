/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useRef } from 'react';
import { Book, Member, IssueRecord, LibrarySettings } from '../types';
import { 
  Search, 
  BookUp, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  Printer, 
  User, 
  BookOpen, 
  Clock, 
  DollarSign,
  Undo2
} from 'lucide-react';

interface CheckinViewProps {
  books: Book[];
  issues: IssueRecord[];
  settings: LibrarySettings;
  onReturnBook: (transactionId: string, librarianName: string) => Promise<IssueRecord>;
  librarianName: string;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  initialTransactionId?: string; // Optional deep-linked transaction ID
}

export default function CheckinView({ 
  books, 
  issues, 
  settings, 
  onReturnBook, 
  librarianName, 
  showToast,
  initialTransactionId
}: CheckinViewProps) {
  const [search, setSearch] = useState('');
  const [filterOverdue, setFilterOverdue] = useState(false);
  const [selectedTxId, setSelectedTxId] = useState<string>(initialTransactionId || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<IssueRecord | null>(null);

  const receiptRef = useRef<HTMLDivElement>(null);

  // Active (unreturned) issues
  const activeIssues = useMemo(() => {
    return issues.filter(i => i.status !== 'Returned');
  }, [issues]);

  // Combined Search and Overdue Filters
  const filteredIssues = useMemo(() => {
    const q = search.toLowerCase();
    return activeIssues.filter(i => {
      const matchesSearch = 
        i.bookTitle.toLowerCase().includes(q) ||
        i.memberName.toLowerCase().includes(q) ||
        i.memberId.toLowerCase().includes(q) ||
        i.bookId.toLowerCase().includes(q) ||
        i.transactionId.toLowerCase().includes(q);

      const matchesOverdue = !filterOverdue || i.status === 'Overdue';

      return matchesSearch && matchesOverdue;
    });
  }, [activeIssues, search, filterOverdue]);

  // Selected Transaction details
  const selectedTx = useMemo(() => {
    const tx = issues.find(i => i.transactionId === selectedTxId);
    if (!tx || tx.status === 'Returned') return null;
    return tx;
  }, [issues, selectedTxId]);

  // Compute fine in real-time
  const computedFine = useMemo(() => {
    if (!selectedTx) return 0;
    const todayStr = new Date().toISOString().split('T')[0];
    
    const due = new Date(selectedTx.dueDate);
    const today = new Date(todayStr);
    due.setHours(0,0,0,0);
    today.setHours(0,0,0,0);

    if (today.getTime() <= due.getTime()) return 0;

    const diff = Math.abs(today.getTime() - due.getTime());
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days * settings.finePerDay;
  }, [selectedTx, settings.finePerDay]);

  const daysOverdue = useMemo(() => {
    if (!selectedTx) return 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const due = new Date(selectedTx.dueDate);
    const today = new Date(todayStr);
    due.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    if (today.getTime() <= due.getTime()) return 0;
    return Math.ceil((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  }, [selectedTx]);

  // Execute return
  const handleReturn = async () => {
    if (!selectedTxId) return;
    setIsSubmitting(true);
    try {
      const returnedRecord = await onReturnBook(selectedTxId, librarianName);
      setReceipt(returnedRecord);
      showToast('Book checked in successfully!', 'success');
      setSelectedTxId('');
    } catch (err: any) {
      showToast(err.message || 'Error returning book', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="pb-4 border-b border-gray-100 no-print">
        <h2 className="text-xl font-bold text-gray-800 font-display flex items-center gap-2">
          <BookUp className="w-6 h-6 text-emerald-800" />
          <span>Check-in Register (Return Book)</span>
        </h2>
        <p className="text-xs text-gray-500">Record returns, compute overdue fines, and restock catalog inventory</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Search Section */}
        <div className="lg:col-span-2 space-y-4 no-print">
          
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-gray-800 font-display mb-4">Search Active Lending Log</h3>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-grow">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Type Book Title, Member ID, Name, or Transaction ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                />
              </div>
              <button
                onClick={() => setFilterOverdue(!filterOverdue)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5
                  ${filterOverdue 
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100/50' 
                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }
                `}
              >
                <Clock className="w-4 h-4" />
                <span>Overdue Only</span>
              </button>
            </div>

            {/* List of active loans */}
            <div className="mt-4 border border-gray-100 rounded-xl divide-y divide-gray-50 max-h-60 overflow-y-auto">
              {filteredIssues.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">
                  No active checked out textbooks matches your keywords.
                </div>
              ) : (
                filteredIssues.map((i) => {
                  const isOverdue = i.status === 'Overdue';
                  const isSelected = selectedTxId === i.transactionId;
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
                          Borrower: {i.memberName} ({i.memberId}) · ID: {i.bookId}
                        </p>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isOverdue ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
                          {isOverdue ? 'Overdue' : 'Issued'}
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono font-bold">Due: {i.dueDate}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected transaction check-in form */}
          {selectedTx && (
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Check-in Assessment</h3>
              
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
                  <span className="text-[10px] text-gray-400 font-bold block">Check-out / Due Date</span>
                  <span className="font-semibold text-gray-700 block mt-0.5">{selectedTx.issueDate} to {selectedTx.dueDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold block">Overdue Duration</span>
                  {daysOverdue > 0 ? (
                    <span className="font-bold text-red-600 block mt-0.5">{daysOverdue} days overdue</span>
                  ) : (
                    <span className="font-bold text-emerald-700 block mt-0.5">On time (No fine)</span>
                  )}
                </div>
              </div>

              {/* Fine assessment */}
              <div className={`p-4 rounded-xl flex items-center justify-between border
                ${computedFine > 0 
                  ? 'bg-red-50 border-red-200 text-red-800' 
                  : 'bg-emerald-50 border-emerald-100 text-emerald-800'
                }
              `}>
                <div className="flex items-center gap-2">
                  <DollarSign className={`w-5 h-5 ${computedFine > 0 ? 'text-red-600' : 'text-emerald-700'}`} />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block">Assessed Overdue Fines</span>
                    <span className="text-sm font-black">${computedFine.toFixed(2)} USD</span>
                  </div>
                </div>
                {computedFine > 0 && (
                  <span className="text-[10px] bg-red-100 text-red-800 px-2 py-1 rounded-lg font-bold">
                    Fine Enforced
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
                  onClick={handleReturn}
                  disabled={isSubmitting}
                  className="flex-grow py-3 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all text-center cursor-pointer shadow-md shadow-emerald-850/10"
                >
                  {isSubmitting ? 'Recording return ledger...' : 'Confirm Received & Complete Check-in'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Right Receipt Section */}
        <div className="space-y-6">
          
          {receipt ? (
            <div ref={receiptRef} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg relative print:shadow-none print:border-none">
              
              <div className="text-center pb-6 border-b border-dashed border-gray-200">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-2 text-emerald-800 print:hidden">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <h4 className="font-display font-bold text-sm text-gray-800 uppercase tracking-wider">{settings.libraryName}</h4>
                <p className="text-[10px] text-gray-400">Return Slip ID: {receipt.transactionId}-R</p>
              </div>

              <div className="py-6 space-y-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Borrower</span>
                  <span className="font-bold text-gray-800">{receipt.memberName} ({receipt.memberId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Reference Book</span>
                  <span className="font-bold text-gray-800 text-right max-w-[70%] line-clamp-1">{receipt.bookTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Book Catalog ID</span>
                  <span className="font-mono font-bold text-gray-800">{receipt.bookId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Scheduled Due Date</span>
                  <span className="font-bold text-gray-800">{receipt.dueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Actual Return Date</span>
                  <span className="font-bold text-emerald-700">{receipt.returnDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Fine Received</span>
                  <span className="font-bold text-gray-800">${receipt.fine.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Librarian Signature</span>
                  <span className="font-bold text-gray-800 truncate max-w-[60%]">{receipt.librarian}</span>
                </div>
              </div>

              <div className="pt-6 border-t border-dashed border-gray-200 text-center space-y-4 print:hidden">
                <p className="text-[10px] text-emerald-800 font-semibold bg-emerald-50 p-2.5 rounded-xl border border-emerald-150">
                  Return receipt compiled. Please hand a slip copy to the borrower.
                </p>
                <button
                  onClick={handlePrintReceipt}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-gray-200"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Return Slip</span>
                </button>
              </div>
              
              <div className="hidden print:block mt-12 pt-8 border-t border-gray-200 text-center text-[10px]">
                <p>Officer Signature: _______________________</p>
                <p className="mt-4">Jazakum Allahu Khairan. The textbook copy has been successfully audited and restocked.</p>
              </div>

            </div>
          ) : (
            <div className="bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 p-8 text-center h-full flex flex-col justify-center items-center">
              <BookUp className="w-10 h-10 text-gray-300 mb-3" />
              <h4 className="text-xs font-bold text-gray-500">Receipt Pending</h4>
              <p className="text-[11px] text-gray-400 mt-1 max-w-[200px] leading-relaxed">
                Check-in slip will appear here once the return transaction finishes audited.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
