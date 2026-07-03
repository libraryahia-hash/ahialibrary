/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Book, Member, IssueRecord, ActivityLog } from '../types';
import { 
  BarChart3, 
  Printer, 
  Download, 
  FileSpreadsheet, 
  Calendar, 
  Clock, 
  BookOpen, 
  Users, 
  TrendingUp, 
  History,
  AlertTriangle,
  FileText
} from 'lucide-react';

interface ReportsViewProps {
  books: Book[];
  members: Member[];
  issues: IssueRecord[];
  logs: ActivityLog[];
}

type ReportType = 'daily' | 'monthly' | 'overdue' | 'inventory' | 'member' | 'most_issued';

export default function ReportsView({ books, members, issues, logs }: ReportsViewProps) {
  const [activeReport, setActiveReport] = useState<ReportType>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMemberId, setSelectedMemberId] = useState('');

  // 1. Daily Issue Report Data
  const dailyReportData = useMemo(() => {
    return issues.filter(i => i.issueDate === selectedDate);
  }, [issues, selectedDate]);

  // 2. Monthly Report Data
  const monthlyReportData = useMemo(() => {
    const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    return months.map((m, idx) => {
      const monthIssues = issues.filter(i => i.issueDate.split('-')[1] === m);
      const monthReturns = issues.filter(i => i.returnDate && i.returnDate.split('-')[1] === m);
      const totalFines = monthIssues.reduce((sum, i) => sum + i.fine, 0);

      return {
        month: monthNames[idx],
        issuesCount: monthIssues.length,
        returnsCount: monthReturns.length,
        finesCollected: totalFines
      };
    }).filter(m => m.issuesCount > 0 || m.returnsCount > 0); // only show active months
  }, [issues]);

  // 3. Overdue Report Data
  const overdueReportData = useMemo(() => {
    return issues.filter(i => i.status === 'Overdue');
  }, [issues]);

  // 4. Book Inventory Data
  const inventoryReportData = useMemo(() => {
    return books.map(b => ({
      id: b.id,
      accessionNumber: b.accessionNumber,
      title: b.title,
      author: b.author,
      category: b.category,
      shelf: b.shelf,
      totalCopies: b.totalCopies,
      availableCopies: b.availableCopies,
      issuedCopies: b.totalCopies - b.availableCopies
    }));
  }, [books]);

  // 5. Member History Report Data
  const memberHistoryData = useMemo(() => {
    if (!selectedMemberId) return [];
    return issues.filter(i => i.memberId === selectedMemberId);
  }, [issues, selectedMemberId]);

  // 6. Most Issued Books Data
  const mostIssuedData = useMemo(() => {
    const counts: Record<string, { title: string; author: string; category: string; count: number }> = {};
    issues.forEach(i => {
      if (counts[i.bookId]) {
        counts[i.bookId].count += 1;
      } else {
        const b = books.find(book => book.id === i.bookId);
        counts[i.bookId] = {
          title: i.bookTitle,
          author: b?.author || 'Unknown',
          category: b?.category || 'General',
          count: 1
        };
      }
    });

    return Object.entries(counts)
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => b.count - a.count);
  }, [issues, books]);

  // EXPORT UTILITY: CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: any[][] = [];
    let filename = `AlHidaya_${activeReport}_Report.csv`;

    if (activeReport === 'daily') {
      headers = ['Transaction ID', 'Book ID', 'Book Title', 'Member ID', 'User Name', 'Issue Date', 'Due Date', 'Status', 'Librarian'];
      rows = dailyReportData.map(i => [i.transactionId, i.bookId, i.bookTitle, i.memberId, i.memberName, i.issueDate, i.dueDate, i.status, i.librarian]);
    } else if (activeReport === 'monthly') {
      headers = ['Month', 'Checkouts Count', 'Returns Count', 'Estimated Fines'];
      rows = monthlyReportData.map(m => [m.month, m.issuesCount, m.returnsCount, `$${m.finesCollected.toFixed(2)}`]);
    } else if (activeReport === 'overdue') {
      headers = ['Transaction ID', 'Book Title', 'Borrower Name', 'Member ID', 'Due Date', 'Fine'];
      rows = overdueReportData.map(i => [i.transactionId, i.bookTitle, i.memberName, i.memberId, i.dueDate, `$${i.fine.toFixed(2)}`]);
    } else if (activeReport === 'inventory') {
      headers = ['Book ID', 'Accession Number', 'Book Title', 'Author', 'Category', 'Shelf Location', 'Total Copies', 'Available Copies'];
      rows = inventoryReportData.map(b => [b.id, b.accessionNumber, b.title, b.author, b.category, b.shelf, b.totalCopies, b.availableCopies]);
    } else if (activeReport === 'member') {
      const m = members.find(mem => mem.id === selectedMemberId);
      headers = ['Transaction ID', 'Book Title', 'Issue Date', 'Due Date', 'Return Date', 'Fine', 'Status'];
      rows = memberHistoryData.map(i => [i.transactionId, i.bookTitle, i.issueDate, i.dueDate, i.returnDate || 'Present', `$${i.fine.toFixed(2)}`, i.status]);
      filename = `AlHidaya_${m?.name.replace(/\s+/g, '_') || 'Member'}_History.csv`;
    } else if (activeReport === 'most_issued') {
      headers = ['Book ID', 'Book Title', 'Author', 'Category', 'Checkout Count'];
      rows = mostIssuedData.map(b => [b.id, b.title, b.author, b.category, b.count]);
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 no-print">
        <div>
          <h2 className="text-xl font-bold text-gray-800 font-display flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-800" />
            <span>Reports & Audits Ledger</span>
          </h2>
          <p className="text-xs text-gray-500">Compile inventory metrics, historical summaries, and compliance sheets</p>
        </div>

        {/* Action triggers */}
        <div className="flex gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={activeReport === 'member' && !selectedMemberId}
            className="flex items-center gap-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold px-3.5 py-2 rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Export CSV / Excel</span>
          </button>
          <button
            onClick={handlePrint}
            disabled={activeReport === 'member' && !selectedMemberId}
            className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md shadow-emerald-800/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4 text-gold-400" />
            <span>Print PDF Sheet</span>
          </button>
        </div>
      </div>

      {/* Main Report Subnavigation tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 no-print">
        {[
          { id: 'daily', name: 'Daily Checkouts', icon: Calendar },
          { id: 'monthly', name: 'Monthly Lending', icon: TrendingUp },
          { id: 'overdue', name: 'Overdue Loans', icon: Clock },
          { id: 'inventory', name: 'Book Inventory', icon: BookOpen },
          { id: 'member', name: 'Member History', icon: History },
          { id: 'most_issued', name: 'Most Issued', icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id as ReportType)}
              className={`
                flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all cursor-pointer
                ${isActive 
                  ? 'bg-emerald-800 border-emerald-800 text-white font-bold shadow-md shadow-emerald-800/5' 
                  : 'bg-white border-gray-100 hover:border-gray-200 text-gray-600'
                }
              `}
            >
              <Icon className={`w-4 h-4 mb-1.5 ${isActive ? 'text-gold-400' : 'text-emerald-800/70'}`} />
              <span className="text-[10px] leading-tight truncate max-w-full">{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Parameter Control Bar (visible depending on active report) */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center gap-3 no-print">
        {activeReport === 'daily' && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-xs font-bold text-gray-500 whitespace-nowrap">Selected Ledger Date</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
            />
          </div>
        )}

        {activeReport === 'member' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
            <span className="text-xs font-bold text-gray-500 whitespace-nowrap">Select Library Member</span>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 bg-white max-w-sm w-full"
            >
              <option value="">-- Choose Member from Registry --</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
              ))}
            </select>
          </div>
        )}

        <div className="text-xs text-gray-400 font-medium ml-auto">
          Currently auditing <span className="font-bold text-gray-600">{books.length} titles</span> and <span className="font-bold text-gray-600">{issues.length} total loan lines</span>.
        </div>
      </div>

      {/* Audited Sheet Render Grid */}
      <div className="bg-white rounded-2xl border border-gray-150 overflow-hidden shadow-sm p-6 print:p-0 print:border-none">
        
        {/* Printable Header */}
        <div className="hidden print:block text-center pb-6 border-b-2 border-emerald-900 mb-6">
          <h2 className="font-display font-black text-lg text-emerald-900 uppercase">Al Hidaya Islamic Academy</h2>
          <p className="text-xs text-emerald-800 font-bold uppercase tracking-widest mt-0.5">Academic Library Audits Sheet</p>
          <p className="text-[10px] text-gray-400 mt-2">Generated Ledger: {new Date().toLocaleString()} · Admin Desk</p>
        </div>

        {/* Render 1: Daily Checkouts */}
        {activeReport === 'daily' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Daily Lending Audit</h3>
              <p className="text-[10px] text-gray-400">Total Checkouts Registered on Date: {selectedDate}</p>
            </div>

            {dailyReportData.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-8 text-center bg-gray-50 rounded-xl border border-dashed">No textbooks were issued on this date calendar.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-600">
                  <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                    <tr>
                      <th className="p-3">Transaction ID</th>
                      <th className="p-3">Book ID</th>
                      <th className="p-3">Book Title</th>
                      <th className="p-3">Borrower Name</th>
                      <th className="p-3">Issue/Due Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Librarian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-medium">
                    {dailyReportData.map(i => (
                      <tr key={i.transactionId} className="hover:bg-gray-50/20">
                        <td className="p-3 font-mono text-[10px]">{i.transactionId}</td>
                        <td className="p-3 font-mono text-[10px]">{i.bookId}</td>
                        <td className="p-3 font-bold text-gray-800">{i.bookTitle}</td>
                        <td className="p-3">{i.memberName} ({i.memberId})</td>
                        <td className="p-3">{i.issueDate} / <span className="text-red-600">{i.dueDate}</span></td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${i.status === 'Returned' ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-800'}`}>
                            {i.status}
                          </span>
                        </td>
                        <td className="p-3 truncate max-w-[100px]">{i.librarian}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Render 2: Monthly Lending Summary */}
        {activeReport === 'monthly' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Lending Performance Logs</h3>
              <p className="text-[10px] text-gray-400">Aggregated statistics by month index (Current Year)</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-600">
                <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                  <tr>
                    <th className="p-3">Month Calendar</th>
                    <th className="p-3">Checkouts (Issues)</th>
                    <th className="p-3">Audited Returns</th>
                    <th className="p-3">Fines Accrued</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 font-medium">
                  {monthlyReportData.map(m => (
                    <tr key={m.month}>
                      <td className="p-3 font-bold text-gray-800">{m.month}</td>
                      <td className="p-3">{m.issuesCount} copies</td>
                      <td className="p-3">{m.returnsCount} copies</td>
                      <td className="p-3 font-bold text-emerald-800">${m.finesCollected.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Render 3: Overdue Loans Report */}
        {activeReport === 'overdue' && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-800 font-display">Overdue Loans Ledger</h3>
                <p className="text-[10px] text-gray-400">Current active borrows that have exceeded their 14-day limit</p>
              </div>
              <span className="bg-red-50 text-red-700 font-bold px-2.5 py-1 rounded-xl text-xs flex items-center gap-1">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span>{overdueReportData.length} Overdues Pending</span>
              </span>
            </div>

            {overdueReportData.length === 0 ? (
              <p className="text-xs text-emerald-800 font-semibold bg-emerald-50 p-4 rounded-xl text-center border">
                Mashallah! There are currently zero overdue textbooks. All loans are operating within limits.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-600">
                  <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                    <tr>
                      <th className="p-3">Transaction ID</th>
                      <th className="p-3">Book Title</th>
                      <th className="p-3">Borrower Name</th>
                      <th className="p-3">Member ID</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Overdue Fines</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-medium">
                    {overdueReportData.map(i => (
                      <tr key={i.transactionId} className="hover:bg-red-50/10">
                        <td className="p-3 font-mono text-[10px]">{i.transactionId}</td>
                        <td className="p-3 font-bold text-gray-800">{i.bookTitle}</td>
                        <td className="p-3">{i.memberName}</td>
                        <td className="p-3 font-mono">{i.memberId}</td>
                        <td className="p-3 font-bold text-red-600">{i.dueDate}</td>
                        <td className="p-3 font-bold text-red-700">${i.fine.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Render 4: Book Inventory Report */}
        {activeReport === 'inventory' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Book Inventory Compliance</h3>
              <p className="text-[10px] text-gray-400">Shelf audits, stock totals, and active borrows balances</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-600">
                <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                  <tr>
                    <th className="p-3">Book ID</th>
                    <th className="p-3">Accession Number</th>
                    <th className="p-3">Book Title</th>
                    <th className="p-3">Subject Category</th>
                    <th className="p-3">Cabinet Shelf</th>
                    <th className="p-3">Total Copies</th>
                    <th className="p-3">Issued Copies</th>
                    <th className="p-3">Shelf Ready</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 font-medium">
                  {inventoryReportData.map(b => (
                    <tr key={b.id}>
                      <td className="p-3 font-mono text-[10px]">{b.id}</td>
                      <td className="p-3 font-mono text-[10px]">{b.accessionNumber}</td>
                      <td className="p-3 font-bold text-gray-800">{b.title}</td>
                      <td className="p-3">{b.category}</td>
                      <td className="p-3 font-semibold text-emerald-800">Shelf {b.shelf}</td>
                      <td className="p-3 font-bold">{b.totalCopies}</td>
                      <td className="p-3 font-semibold text-amber-700">{b.issuedCopies}</td>
                      <td className="p-3 font-bold text-emerald-700">{b.availableCopies}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Render 5: Member History Report */}
        {activeReport === 'member' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Borrower History Audit</h3>
              <p className="text-[10px] text-gray-400">Chronological history log ledger of individual student checkout contracts</p>
            </div>

            {!selectedMemberId ? (
              <p className="text-xs text-gray-400 italic py-8 text-center bg-gray-50 rounded-xl border border-dashed">
                Please select a registered student from the filter bar above to compile their logs.
              </p>
            ) : memberHistoryData.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-8 text-center bg-gray-50 rounded-xl border border-dashed">
                This member has no historical checkout lines recorded.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-600">
                  <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                    <tr>
                      <th className="p-3">Transaction ID</th>
                      <th className="p-3">Book Title</th>
                      <th className="p-3">Issue Date</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Return Date</th>
                      <th className="p-3">Fines Balance</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-medium">
                    {memberHistoryData.map(i => (
                      <tr key={i.transactionId}>
                        <td className="p-3 font-mono text-[10px]">{i.transactionId}</td>
                        <td className="p-3 font-bold text-gray-800">{i.bookTitle}</td>
                        <td className="p-3">{i.issueDate}</td>
                        <td className="p-3">{i.dueDate}</td>
                        <td className="p-3">{i.returnDate || <span className="text-amber-600 font-bold">Outstanding</span>}</td>
                        <td className="p-3 font-bold">${i.fine.toFixed(2)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${i.status === 'Returned' ? 'bg-gray-100 text-gray-600' : 'bg-emerald-50 text-emerald-800'}`}>
                            {i.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Render 6: Most Issued Books Report */}
        {activeReport === 'most_issued' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 font-display">Lending Popularity Matrix</h3>
              <p className="text-[10px] text-gray-400">Ranking of textbooks ordered by borrowing frequencies</p>
            </div>

            {mostIssuedData.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center bg-gray-50 rounded-xl border border-dashed">
                No checkout transaction metrics compiled yet to compute statistics.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-gray-600">
                  <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                    <tr>
                      <th className="p-3">Rank No</th>
                      <th className="p-3">Book ID</th>
                      <th className="p-3">Book Title</th>
                      <th className="p-3">Author</th>
                      <th className="p-3">Subject Category</th>
                      <th className="p-3">Total Borrows</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-medium">
                    {mostIssuedData.map((b, idx) => (
                      <tr key={b.id}>
                        <td className="p-3 font-bold text-emerald-800">{idx + 1}</td>
                        <td className="p-3 font-mono text-[10px]">{b.id}</td>
                        <td className="p-3 font-bold text-gray-800">{b.title}</td>
                        <td className="p-3">{b.author}</td>
                        <td className="p-3">{b.category}</td>
                        <td className="p-3 font-bold text-emerald-700">{b.count} checkouts</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
