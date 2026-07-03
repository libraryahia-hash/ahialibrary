/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useRef } from 'react';
import { Book, Member, IssueRecord, LibrarySettings } from '../types';
import { 
  Search, 
  User, 
  BookOpen, 
  Calendar, 
  ArrowRight, 
  CheckCircle, 
  XCircle, 
  ShieldAlert,
  Printer,
  ChevronRight,
  UserCheck,
  BookMarked,
  BookDown
} from 'lucide-react';

interface CheckoutViewProps {
  books: Book[];
  members: Member[];
  issues: IssueRecord[];
  settings: LibrarySettings;
  onIssueBook: (bookId: string, memberId: string, librarianName: string) => Promise<IssueRecord>;
  librarianName: string;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function CheckoutView({ 
  books, 
  members, 
  issues, 
  settings, 
  onIssueBook, 
  librarianName, 
  showToast 
}: CheckoutViewProps) {
  const [memberSearch, setMemberSearch] = useState('');
  const [bookSearch, setBookSearch] = useState('');

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<IssueRecord | null>(null);

  const receiptRef = useRef<HTMLDivElement>(null);

  // Autocomplete lists
  const filteredMembers = useMemo(() => {
    if (!memberSearch || selectedMember) return [];
    const query = memberSearch.toLowerCase();
    return members.filter(m => 
      m.name.toLowerCase().includes(query) || 
      m.id.toLowerCase().includes(query) ||
      m.phone.includes(query)
    ).slice(0, 5);
  }, [members, memberSearch, selectedMember]);

  const filteredBooks = useMemo(() => {
    if (!bookSearch || selectedBook) return [];
    const query = bookSearch.toLowerCase();
    return books.filter(b => 
      b.title.toLowerCase().includes(query) || 
      b.id.toLowerCase().includes(query) || 
      b.isbn.toLowerCase().includes(query) ||
      b.accessionNumber.toLowerCase().includes(query)
    ).slice(0, 5);
  }, [books, bookSearch, selectedBook]);

  // Handle Select Member
  const handleSelectMember = (m: Member) => {
    setSelectedMember(m);
    setMemberSearch(m.name);
  };

  // Handle Select Book
  const handleSelectBook = (b: Book) => {
    setSelectedBook(b);
    setBookSearch(b.title);
  };

  // Check if member already has an active issue of the same book
  const hasDuplicateIssue = useMemo(() => {
    if (!selectedMember || !selectedBook) return false;
    return issues.some(i => i.bookId === selectedBook.id && i.memberId === selectedMember.id && i.status !== 'Returned');
  }, [selectedMember, selectedBook, issues]);

  // Compute Loan terms
  const computedDueDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + settings.loanPeriodDays);
    return d.toISOString().split('T')[0];
  }, [settings.loanPeriodDays]);

  const todayStr = new Date().toISOString().split('T')[0];

  // Submit issue
  const handleIssue = async () => {
    if (!selectedMember) {
      showToast('Please search and select a member first', 'error');
      return;
    }
    if (!selectedBook) {
      showToast('Please search and select a book first', 'error');
      return;
    }

    if (selectedMember.status !== 'Active') {
      showToast('This member is not in Active status and cannot borrow items.', 'error');
      return;
    }

    if (selectedBook.availableCopies <= 0) {
      showToast('No copies of this book are currently available on shelves.', 'error');
      return;
    }

    if (hasDuplicateIssue) {
      showToast('This member already holds an active checkout of this identical book.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onIssueBook(selectedBook.id, selectedMember.id, librarianName);
      setReceipt(result);
      showToast('Book checked out successfully!', 'success');
      
      // Clear inputs for next issue
      setSelectedMember(null);
      setSelectedBook(null);
      setMemberSearch('');
      setBookSearch('');
    } catch (err: any) {
      showToast(err.message || 'Error executing checkout transaction', 'error');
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
          <BookDown className="w-6 h-6 text-emerald-800" />
          <span>Lending Register (Checkout)</span>
        </h2>
        <p className="text-xs text-gray-500">Record a new textbook checkout ledger in the database</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Forms Section */}
        <div className="lg:col-span-2 space-y-6 no-print">
          
          {/* Member Selection Form */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative">
            <h3 className="text-sm font-bold text-gray-800 font-display flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center">1</span>
              <span>Select Library Member</span>
            </h3>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Type Member Name, ID, or Phone..."
                value={memberSearch}
                onChange={(e) => {
                  setMemberSearch(e.target.value);
                  if (selectedMember) setSelectedMember(null);
                }}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
              />

              {/* Suggestions */}
              {filteredMembers.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 divide-y divide-gray-50">
                  {filteredMembers.map(m => (
                    <button
                      key={m.id}
                      onClick={() => handleSelectMember(m)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-xs flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-gray-800">{m.name}</span>
                        <span className="text-gray-400 font-medium ml-1">({m.id})</span>
                      </div>
                      <span className="text-emerald-800 font-semibold">{m.classLevel}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Member Detail Box */}
            {selectedMember && (
              <div className="mt-4 p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                  {selectedMember.name.charAt(0)}
                </div>
                <div className="flex-grow">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-800">{selectedMember.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${selectedMember.status === 'Active' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                      {selectedMember.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">ID: {selectedMember.id} · Class: {selectedMember.classLevel} · Roll: {selectedMember.rollNumber}</p>
                </div>
              </div>
            )}
          </div>

          {/* Book Selection Form */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm relative">
            <h3 className="text-sm font-bold text-gray-800 font-display flex items-center gap-2 mb-4">
              <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center">2</span>
              <span>Select Textbook / Volume</span>
            </h3>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Type Book Title, Accession Number, or ISBN..."
                value={bookSearch}
                onChange={(e) => {
                  setBookSearch(e.target.value);
                  if (selectedBook) setSelectedBook(null);
                }}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
              />

              {/* Suggestions */}
              {filteredBooks.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-20 py-1 divide-y divide-gray-50">
                  {filteredBooks.map(b => (
                    <button
                      key={b.id}
                      onClick={() => handleSelectBook(b)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-xs flex items-center justify-between cursor-pointer"
                    >
                      <div className="truncate max-w-[80%]">
                        <span className="font-bold text-gray-800">{b.title}</span>
                        <span className="text-gray-400 font-medium ml-1">({b.id})</span>
                      </div>
                      <span className="text-[10px] font-bold text-gray-500">Stock: {b.availableCopies}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Book Detail Box */}
            {selectedBook && (
              <div className="mt-4 p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-3">
                <div className="w-8 h-12 bg-emerald-800 text-white rounded flex items-center justify-center text-[10px] font-bold">
                  Book
                </div>
                <div className="flex-grow">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-gray-800 line-clamp-1">{selectedBook.title}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${selectedBook.availableCopies > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                      {selectedBook.availableCopies} Available
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">ID: {selectedBook.id} · ISBN: {selectedBook.isbn || 'N/A'} · Shelf: {selectedBook.shelf}</p>
                </div>
              </div>
            )}
          </div>

          {/* Issue Terms & Confirmation */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-gray-800 font-display mb-4">Lending Agreement & Verification</h3>
            
            <div className="grid grid-cols-2 gap-4 text-xs p-4 bg-gray-50 border border-gray-100 rounded-xl">
              <div>
                <span className="text-[10px] text-gray-400 font-bold block">Checkout Ledger Date</span>
                <span className="font-semibold text-gray-700">{todayStr} (Today)</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block">Scheduled Return Due Date</span>
                <span className="font-bold text-emerald-800">{computedDueDate} ({settings.loanPeriodDays} days limit)</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block">Acting Authorized Librarian</span>
                <span className="font-semibold text-gray-700 truncate block">{librarianName}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 font-bold block">Status Check</span>
                {selectedMember && selectedMember.status !== 'Active' ? (
                  <span className="font-bold text-red-600 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Member Inactive</span>
                  </span>
                ) : selectedBook && selectedBook.availableCopies <= 0 ? (
                  <span className="font-bold text-red-600 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Out of Copies</span>
                  </span>
                ) : hasDuplicateIssue ? (
                  <span className="font-bold text-red-600 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Duplicate Borrow Block</span>
                  </span>
                ) : (
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Passed Validations</span>
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleIssue}
              disabled={isSubmitting || !selectedMember || !selectedBook || selectedMember.status !== 'Active' || selectedBook.availableCopies <= 0 || hasDuplicateIssue}
              className="w-full mt-5 py-3 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-800/10 cursor-pointer text-center"
            >
              {isSubmitting ? 'Registering checkout ledger...' : 'Complete Checkout Transaction'}
            </button>
          </div>

        </div>

        {/* Right Receipt Display Section */}
        <div className="space-y-6">
          
          {/* Active Transaction / Receipt Card */}
          {receipt ? (
            <div ref={receiptRef} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg relative print:shadow-none print:border-none">
              
              {/* Receipt Header (visible in print too) */}
              <div className="text-center pb-6 border-b border-dashed border-gray-200">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-2 text-emerald-800 print:hidden">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <h4 className="font-display font-bold text-sm text-gray-800 uppercase tracking-wider">{settings.libraryName}</h4>
                <p className="text-[10px] text-gray-400">Transaction ID: {receipt.transactionId}</p>
              </div>

              {/* Receipt Body */}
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
                  <span className="text-gray-400 font-medium">Issue Date</span>
                  <span className="font-bold text-gray-800">{receipt.issueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Due Date Deadline</span>
                  <span className="font-bold text-red-600">{receipt.dueDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400 font-medium">Librarian Signature</span>
                  <span className="font-bold text-gray-800 truncate max-w-[60%]">{receipt.librarian}</span>
                </div>
              </div>

              {/* Footer and Print (hidden in print) */}
              <div className="pt-6 border-t border-dashed border-gray-200 text-center space-y-4 print:hidden">
                <p className="text-[10px] text-emerald-800 font-semibold bg-emerald-50 p-2.5 rounded-xl border border-emerald-150">
                  Receipt generated. Please print or save for tracking references.
                </p>
                <button
                  onClick={handlePrintReceipt}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-gray-200"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt Slip</span>
                </button>
              </div>
              
              {/* Printed signature line (visible in print only) */}
              <div className="hidden print:block mt-12 pt-8 border-t border-gray-200 text-center text-[10px]">
                <p>Signature of Borrower: _______________________</p>
                <p className="mt-4">Jazakum Allahu Khairan for returning academic books on time.</p>
              </div>

            </div>
          ) : (
            <div className="bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 p-8 text-center h-full flex flex-col justify-center items-center">
              <BookMarked className="w-10 h-10 text-gray-300 mb-3" />
              <h4 className="text-xs font-bold text-gray-500">Transaction Pending</h4>
              <p className="text-[11px] text-gray-400 mt-1 max-w-[200px] leading-relaxed">
                Receipt slip will appear here once the checkout transaction finishes successfully.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
