/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, IssueRecord, Member, LibraryDashboardStats } from '../types';
import { 
  BookOpen, 
  CheckCircle2, 
  BookDown, 
  AlertTriangle, 
  Users, 
  ArrowRight,
  Bookmark,
  CalendarDays
} from 'lucide-react';

interface DashboardProps {
  stats: LibraryDashboardStats;
  books: Book[];
  members: Member[];
  issues: IssueRecord[];
  onNavigate: (tab: 'books' | 'members' | 'checkout' | 'return' | 'renew' | 'reports' | 'settings') => void;
}

export default function DashboardView({ stats, books, members, issues, onNavigate }: DashboardProps) {
  
  // 1. Calculate Category Distribution (Top 5 categories)
  const categoryCounts: Record<string, number> = {};
  books.forEach(b => {
    categoryCounts[b.category] = (categoryCounts[b.category] || 0) + b.totalCopies;
  });
  const categoryData = Object.entries(categoryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const totalCategoryCopies = categoryData.reduce((sum, item) => sum + item.count, 0);

  // 2. Calculate Monthly Issues and Returns (Group by YYYY-MM)
  const monthlyData: Record<string, { issues: number; returns: number }> = {};
  
  // Fill recent months for context
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
  const monthIndices = { '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'May', '06': 'Jun', '07': 'Jul' } as any;

  // Initialize
  months.forEach(m => {
    monthlyData[m] = { issues: 0, returns: 0 };
  });

  issues.forEach(i => {
    const issueMonthNum = i.issueDate.split('-')[1];
    const issueMonth = monthIndices[issueMonthNum];
    if (issueMonth && monthlyData[issueMonth]) {
      monthlyData[issueMonth].issues += 1;
    }

    if (i.returnDate) {
      const returnMonthNum = i.returnDate.split('-')[1];
      const returnMonth = monthIndices[returnMonthNum];
      if (returnMonth && monthlyData[returnMonth]) {
        monthlyData[returnMonth].returns += 1;
      }
    }
  });

  const chartMonths = Object.entries(monthlyData).map(([name, values]) => ({
    name,
    issues: values.issues,
    returns: values.returns
  }));

  const maxMonthlyVal = Math.max(...chartMonths.map(m => Math.max(m.issues, m.returns, 5)));

  // 3. Calculate Most Borrowed Books
  const borrowCounts: Record<string, { title: string; count: number; category: string }> = {};
  issues.forEach(i => {
    if (borrowCounts[i.bookId]) {
      borrowCounts[i.bookId].count += 1;
    } else {
      borrowCounts[i.bookId] = {
        title: i.bookTitle,
        count: 1,
        category: books.find(b => b.id === i.bookId)?.category || 'General'
      };
    }
  });

  const mostBorrowed = Object.values(borrowCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const maxBorrowCount = Math.max(...mostBorrowed.map(b => b.count), 5);

  const statCards = [
    {
      title: 'Total Library Copies',
      value: stats.totalBooks,
      sub: `${books.length} Distinct Titles`,
      icon: BookOpen,
      color: 'from-emerald-800 to-emerald-950',
      textColor: 'text-white',
      iconColor: 'text-gold-400 bg-white/10',
      tab: 'books' as const
    },
    {
      title: 'Available Copies',
      value: stats.availableBooks,
      sub: `${Math.round((stats.availableBooks / (stats.totalBooks || 1)) * 100)}% Available on Shelf`,
      icon: CheckCircle2,
      color: 'from-white to-gray-50/50 border border-gray-100',
      textColor: 'text-gray-800',
      iconColor: 'text-emerald-600 bg-emerald-50',
      tab: 'books' as const
    },
    {
      title: 'Active Borrowings',
      value: stats.issuedBooks,
      sub: `Books currently off-shelf`,
      icon: BookDown,
      color: 'from-white to-gray-50/50 border border-gray-100',
      textColor: 'text-gray-800',
      iconColor: 'text-emerald-700 bg-emerald-50',
      tab: 'checkout' as const
    },
    {
      title: 'Overdue Loans',
      value: stats.overdueBooks,
      sub: `${stats.overdueBooks} Require Attention`,
      icon: AlertTriangle,
      color: stats.overdueBooks > 0 ? 'from-red-50 to-white border border-red-100' : 'from-white to-gray-50/50 border border-gray-100',
      textColor: stats.overdueBooks > 0 ? 'text-red-950' : 'text-gray-800',
      iconColor: stats.overdueBooks > 0 ? 'text-red-600 bg-red-100/50' : 'text-amber-600 bg-amber-50',
      tab: 'reports' as const
    },
    {
      title: 'Registered Members',
      value: stats.totalMembers,
      sub: `${members.filter(m => m.status === 'Active').length} Active Accounts`,
      icon: Users,
      color: 'from-white to-gray-50/50 border border-gray-100',
      textColor: 'text-gray-800',
      iconColor: 'text-amber-700 bg-amber-50',
      tab: 'members' as const
    }
  ];

  return (
    <div className="space-y-6">
      {/* Dynamic Greetings Panel */}
      <div className="p-6 md:p-8 rounded-3xl bg-emerald-900 bg-gradient-to-br from-emerald-900 via-emerald-950 to-teal-950 text-white shadow-xl relative overflow-hidden">
        {/* Subtle geometric pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#d97706_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <span className="text-xs font-semibold text-gold-400 tracking-wider uppercase bg-gold-500/10 px-3 py-1 rounded-full border border-gold-400/20">
            Al Hidaya Islamic Academy
          </span>
          <h2 className="text-2xl md:text-3xl font-display font-bold mt-3 leading-tight">
            Assalamu Alaikum, Library Administrator
          </h2>
          <p className="text-emerald-100/80 text-sm mt-2 leading-relaxed max-w-xl">
            Welcome to the Al Hidaya Library Portal. Easily catalog textbooks, supervise student memberships, check in returned materials, and generate compliance sheets.
          </p>
          <div className="flex flex-wrap gap-2.5 mt-5">
            <button 
              onClick={() => onNavigate('checkout')}
              className="flex items-center gap-1.5 bg-gold-500 hover:bg-gold-600 active:scale-95 text-emerald-950 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-gold-500/20 cursor-pointer"
            >
              <span>Quick Issue Book</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => onNavigate('return')}
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 active:scale-95 text-white px-4 py-2 rounded-xl text-xs font-semibold border border-emerald-700 transition-all cursor-pointer"
            >
              <span>Receive Returned Book</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          const isPrimary = idx === 0;
          const isOverdueAlert = idx === 3 && stats.overdueBooks > 0;
          
          let cardBg = '';
          let cardText = '';
          let cardBorder = '';
          let iconStyles = '';

          if (isPrimary) {
            cardBg = 'bg-gradient-to-br from-[#04140C] to-emerald-950/40 dark:from-emerald-900/20 dark:to-emerald-950/30';
            cardText = 'text-stone-200';
            cardBorder = 'border border-gray-200/50 dark:border-white/5';
            iconStyles = 'text-[#D4AF37] bg-white/5 border border-white/5';
          } else if (isOverdueAlert) {
            cardBg = 'bg-red-50 dark:bg-red-900/10';
            cardText = 'text-red-950 dark:text-red-400';
            cardBorder = 'border border-red-100 dark:border-red-500/20';
            iconStyles = 'text-red-600 dark:text-red-400 bg-red-100/50 dark:bg-red-950/30';
          } else {
            cardBg = 'bg-white dark:bg-emerald-900/10';
            cardText = 'text-gray-800 dark:text-stone-200';
            cardBorder = 'border border-gray-100 dark:border-white/5';
            iconStyles = card.title.includes('Available') 
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/10' 
              : card.title.includes('Borrowings')
              ? 'text-emerald-700 dark:text-[#D4AF37] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/10'
              : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-500/10';
          }

          return (
            <div 
              key={idx}
              onClick={() => onNavigate(card.tab)}
              className={`p-5 rounded-3xl transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer hover:-translate-y-0.5 group ${cardBg} ${cardBorder}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold tracking-widest uppercase opacity-80 dark:text-stone-400 ${cardText}`}>
                  {card.title}
                </span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${iconStyles}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <span className={`text-2xl md:text-3xl font-display font-light tracking-tight ${cardText}`}>
                  {card.value}
                </span>
                <p className={`text-[10px] mt-1 font-semibold opacity-70 dark:text-stone-500 ${cardText}`}>
                  {card.sub}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart 1: Monthly Issues vs Returns */}
        <div className="bg-white dark:bg-emerald-900/10 p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between pb-4 border-b border-gray-50 dark:border-stone-800/50 mb-6">
            <div>
              <h3 className="text-sm font-bold text-gray-800 dark:text-stone-200 font-display">Lending Trends (2026)</h3>
              <p className="text-[11px] text-gray-400 dark:text-stone-500">Monthly checkouts and returns log comparisons</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-800 dark:bg-emerald-500 inline-block" />
                <span className="text-gray-500 dark:text-stone-400 font-medium">Issues</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-gold-500 dark:bg-[#D4AF37] inline-block" />
                <span className="text-gray-500 dark:text-stone-400 font-medium">Returns</span>
              </div>
            </div>
          </div>

          {/* Bar Chart Representation */}
          <div className="h-64 flex items-end justify-between px-2 pt-4 relative">
            {/* Horizontal Grid Lines */}
            <div className="absolute inset-x-0 top-4 bottom-8 flex flex-col justify-between pointer-events-none">
              <div className="border-t border-gray-100 dark:border-stone-800/50 w-full" />
              <div className="border-t border-gray-100 dark:border-stone-800/50 w-full" />
              <div className="border-t border-gray-100 dark:border-stone-800/50 w-full" />
              <div className="border-t border-gray-100 dark:border-stone-800/50 w-full" />
            </div>

            {chartMonths.map((m) => {
              const issueHeight = `${(m.issues / maxMonthlyVal) * 100}%`;
              const returnHeight = `${(m.returns / maxMonthlyVal) * 100}%`;
              return (
                <div key={m.name} className="flex flex-col items-center flex-grow group relative z-10">
                  <div className="flex items-end gap-1.5 h-48 w-full justify-center">
                    {/* Issues Bar */}
                    <div 
                      style={{ height: issueHeight }} 
                      className="w-4 sm:w-6 bg-emerald-800 dark:bg-emerald-600 rounded-t-sm transition-all duration-500 hover:bg-emerald-700 dark:hover:bg-emerald-500 relative group/bar"
                    >
                      <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-gray-800 dark:bg-stone-900 border dark:border-stone-800 text-white dark:text-stone-200 text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                        {m.issues} Checkouts
                      </div>
                    </div>
                    {/* Returns Bar */}
                    <div 
                      style={{ height: returnHeight }} 
                      className="w-4 sm:w-6 bg-gold-500 dark:bg-[#D4AF37] rounded-t-sm transition-all duration-500 hover:bg-gold-400 dark:hover:bg-gold-300 relative group/bar"
                    >
                      <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-gray-800 dark:bg-stone-900 border dark:border-stone-800 text-white dark:text-stone-200 text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                        {m.returns} Returns
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-gray-500 dark:text-stone-400 mt-2">{m.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Category Distribution */}
        <div className="bg-white dark:bg-emerald-900/10 p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-gray-50 dark:border-stone-800/50 mb-4">
              <h3 className="text-sm font-bold text-gray-800 dark:text-stone-200 font-display">Category Distribution</h3>
              <p className="text-[11px] text-gray-400 dark:text-stone-500">Library inventory grouped by subject</p>
            </div>

            {totalCategoryCopies === 0 ? (
              <div className="h-44 flex items-center justify-center text-sm text-gray-400 dark:text-stone-500">
                No catalog data available.
              </div>
            ) : (
              <div className="space-y-3.5 my-4">
                {categoryData.map((cat, index) => {
                  const percent = Math.round((cat.count / (totalCategoryCopies || 1)) * 100);
                  const colors = [
                    'bg-emerald-800 dark:bg-[#D4AF37]', 
                    'bg-gold-500 dark:bg-emerald-500', 
                    'bg-teal-600 dark:bg-teal-500', 
                    'bg-amber-700 dark:bg-amber-500', 
                    'bg-emerald-600 dark:bg-stone-400'
                  ];
                  return (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700 dark:text-stone-300">
                        <span className="truncate">{cat.name}</span>
                        <span className="text-gray-800 dark:text-[#D4AF37]">{cat.count} copies ({percent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 dark:bg-stone-900 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${colors[index % colors.length]}`} 
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-100 dark:border-white/5 flex items-center gap-3">
            <Bookmark className="w-5 h-5 text-emerald-700 dark:text-[#D4AF37] flex-shrink-0" />
            <p className="text-[11px] text-emerald-800 dark:text-stone-400 font-medium leading-relaxed">
              We recommend categorizing and balancing catalog materials systematically to keep the shelf collections refreshed.
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Most Borrowed Books */}
      <div className="bg-white dark:bg-emerald-900/10 p-5 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm">
        <div className="pb-4 border-b border-gray-50 dark:border-stone-800/50 mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-800 dark:text-stone-200 font-display">Most Borrowed Books</h3>
            <p className="text-[11px] text-gray-400 dark:text-stone-500">Top-performing student textbook readings</p>
          </div>
          <CalendarDays className="w-4.5 h-4.5 text-gray-400 dark:text-stone-500" />
        </div>

        {mostBorrowed.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400 dark:text-stone-500">
            No active borrowings recorded to calculate trends yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {mostBorrowed.map((b, idx) => {
              const widthPct = `${(b.count / maxBorrowCount) * 100}%`;
              return (
                <div key={idx} className="p-4 rounded-2xl border border-gray-100 dark:border-white/5 hover:border-emerald-100 dark:hover:border-emerald-800 bg-gray-50/20 dark:bg-emerald-950/20 transition-colors flex flex-col justify-between h-36">
                  <div>
                    <span className="text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-[#D4AF37] px-2 py-0.5 rounded-full">
                      {b.category}
                    </span>
                    <h4 className="text-xs font-bold text-gray-800 dark:text-stone-200 line-clamp-2 mt-2 leading-snug">
                      {b.title}
                    </h4>
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500 dark:text-stone-400 mb-1">
                      <span>Total Borrows</span>
                      <span className="text-emerald-800 dark:text-emerald-400 font-bold">{b.count} times</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-stone-900 rounded-full overflow-hidden">
                      <div className="h-full bg-gold-500 dark:bg-[#D4AF37] rounded-full" style={{ width: widthPct }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
