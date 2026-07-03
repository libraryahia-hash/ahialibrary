/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  Menu, 
  Bell, 
  ChevronDown, 
  Search, 
  Database, 
  LogOut, 
  UserCircle,
  AlertTriangle,
  Flame,
  Moon,
  Sun
} from 'lucide-react';
import { Book, IssueRecord } from '../types';

interface TopNavProps {
  user: User | null;
  token: string | null;
  onLogin: () => void;
  onLogout: () => void;
  onMenuToggle: () => void;
  books: Book[];
  issues: IssueRecord[];
  onGlobalSearch?: (query: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
}

export default function TopNav({ 
  user, 
  token, 
  onLogin, 
  onLogout, 
  onMenuToggle, 
  books, 
  issues, 
  onGlobalSearch,
  darkMode,
  setDarkMode
}: TopNavProps) {
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [notifications, setNotifications] = useState<{ id: string; title: string; desc: string; type: 'warning' | 'info' }[]>([]);

  // Calculate notifications dynamically from actual data
  useEffect(() => {
    const list: typeof notifications = [];
    
    // 1. Overdue issues
    const overdue = issues.filter(i => i.status === 'Overdue');
    if (overdue.length > 0) {
      list.push({
        id: 'overdue-count',
        title: `${overdue.length} Overdue Book(s)`,
        desc: `Action required. Retain check-in or renewals immediately.`,
        type: 'warning'
      });
    }

    // 2. Low stock books (availableCopies <= 1 out of total > 2)
    const lowStock = books.filter(b => b.availableCopies <= 1 && b.totalCopies > 1);
    lowStock.slice(0, 3).forEach(b => {
      list.push({
        id: `low-stock-${b.id}`,
        title: `Low Stock: ${b.title}`,
        desc: `Only ${b.availableCopies} copy remaining.`,
        type: 'info'
      });
    });

    setNotifications(list);
  }, [books, issues]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onGlobalSearch) {
      onGlobalSearch(searchVal);
    }
  };

  return (
    <header className="bg-white dark:bg-[#051A10] border-b border-gray-200/80 dark:border-stone-800/50 px-4 py-3 sticky top-0 z-30 flex items-center justify-between no-print transition-colors duration-200">
      {/* Left section */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl text-gray-500 dark:text-stone-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-700 dark:hover:text-stone-200 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-72">
          <Search className="w-4 h-4 text-gray-400 dark:text-stone-500 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search books, member IDs, ISBN..."
            value={searchVal}
            onChange={(e) => {
              setSearchVal(e.target.value);
              if (onGlobalSearch) onGlobalSearch(e.target.value);
            }}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]/50 transition-all bg-gray-50/50 dark:bg-stone-900/50 text-gray-900 dark:text-stone-200 placeholder-gray-400 dark:placeholder-stone-500"
          />
        </form>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Connection Status Badge */}
        <div className={`
          flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-200
          ${token 
            ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/30' 
            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/30'
          }
        `}>
          <Database className={`w-3.5 h-3.5 ${token ? 'text-emerald-600 dark:text-emerald-400 animate-pulse' : 'text-amber-500'}`} />
          <span className="hidden sm:inline">
            {token ? 'Google Sheets Sync' : 'Sandbox State'}
          </span>
          <span className="sm:hidden">{token ? 'Cloud' : 'Sandbox'}</span>
        </div>

        {/* Dark Mode Toggle */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-xl text-gray-500 dark:text-stone-400 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? <Sun className="w-5 h-5 text-[#D4AF37]" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Dynamic Notifications */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileDropdown(false);
            }}
            className="p-2 rounded-xl text-gray-500 dark:text-stone-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-700 dark:hover:text-stone-200 transition-colors relative"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-stone-900" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#04140C] border border-gray-100 dark:border-stone-800/80 rounded-2xl shadow-xl z-50 py-2">
              <div className="px-4 py-2 border-b border-gray-100 dark:border-stone-800/50 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-800 dark:text-stone-200">Alerts & Notices</span>
                <span className="text-xs bg-gray-100 dark:bg-stone-800 text-gray-600 dark:text-stone-400 px-2 py-0.5 rounded-full font-medium">
                  {notifications.length}
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-gray-50 dark:divide-stone-800/50">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-400 dark:text-stone-500">
                    No active alerts. Library operating smoothly.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-3.5 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors flex gap-3">
                      {n.type === 'warning' ? (
                        <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <Flame className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-gray-800 dark:text-stone-200 leading-snug">{n.title}</p>
                        <p className="text-[11px] text-gray-500 dark:text-stone-400 mt-0.5 leading-relaxed">{n.desc}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile / Login Button */}
        <div className="relative">
          {user ? (
            <button 
              onClick={() => {
                setShowProfileDropdown(!showProfileDropdown);
                setShowNotifications(false);
              }}
              className="flex items-center gap-2 p-1.5 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl border border-gray-100/50 dark:border-stone-800/30 transition-colors cursor-pointer text-stone-700 dark:text-stone-300"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-8 h-8 rounded-full border border-emerald-600/20 dark:border-stone-800" />
              ) : (
                <UserCircle className="w-8 h-8 text-gray-400 dark:text-stone-500" />
              )}
              <span className="text-sm font-medium hidden sm:inline max-w-[120px] truncate">
                {user.displayName || user.email?.split('@')[0]}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
          ) : (
            <button 
              onClick={onLogin}
              className="flex items-center gap-3 bg-white dark:bg-[#04140C] hover:bg-gray-50 dark:hover:bg-white/5 border border-gray-300 dark:border-stone-800 rounded-xl px-4 py-2 text-sm font-semibold text-gray-700 dark:text-stone-300 shadow-sm cursor-pointer transition-colors"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span>Librarian Sign In</span>
            </button>
          )}

          {showProfileDropdown && user && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#04140C] border border-gray-100 dark:border-stone-800 rounded-2xl shadow-xl z-50 py-2">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-stone-800/50">
                <p className="text-xs font-semibold text-gray-400 tracking-wider uppercase">Librarian Account</p>
                <p className="text-sm font-bold text-gray-800 dark:text-stone-200 truncate mt-0.5">{user.displayName || 'Admin User'}</p>
                <p className="text-xs text-gray-500 truncate mt-0.5">{user.email}</p>
              </div>
              <div className="p-1">
                <button 
                  onClick={() => {
                    onLogout();
                    setShowProfileDropdown(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50/50 dark:hover:bg-red-950/20 hover:text-red-700 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout Account</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
