/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  LayoutDashboard, 
  BookOpen, 
  Users, 
  BookDown, 
  BookUp, 
  RefreshCw, 
  BarChart3, 
  Settings as SettingsIcon,
  X,
  BookMarked
} from 'lucide-react';

export type ActiveTab = 'dashboard' | 'books' | 'members' | 'checkout' | 'return' | 'renew' | 'reports' | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onClose: () => void;
  libraryName: string;
}

export default function Sidebar({ activeTab, setActiveTab, isOpen, onClose, libraryName }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'books', name: 'Books Catalog', icon: BookOpen },
    { id: 'members', name: 'Members Portal', icon: Users },
    { id: 'checkout', name: 'Issue Book (Checkout)', icon: BookDown },
    { id: 'return', name: 'Return Book (Check-in)', icon: BookUp },
    { id: 'renew', name: 'Renew Book', icon: RefreshCw },
    { id: 'reports', name: 'Reports & Audits', icon: BarChart3 },
    { id: 'settings', name: 'Settings', icon: SettingsIcon },
  ] as const;

  const handleNavClick = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    onClose(); // Close mobile drawer
  };

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-[#04140C] text-stone-200 border-r border-stone-800/50
        transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-full lg:flex lg:flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        no-print
      `}>
        {/* Sidebar Header */}
        <div className="p-6 border-b border-stone-800/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #D4AF37 0%, #B8860B 100%)' }}>
              <span className="text-emerald-950 font-bold text-xl font-display">H</span>
            </div>
            <div>
              <h1 className="text-xs font-bold tracking-widest uppercase text-stone-300">Al Hidaya</h1>
              <p className="text-[10px] text-stone-500 uppercase tracking-tighter">Islamic Academy</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="lg:hidden p-1 rounded-lg hover:bg-white/5 text-stone-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-grow p-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group border
                  ${isActive 
                    ? 'bg-emerald-900/30 text-[#D4AF37] border-emerald-800/30 font-semibold' 
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200 border-transparent'
                  }
                `}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-105 ${isActive ? 'text-[#D4AF37]' : 'text-stone-500 group-hover:text-stone-300'}`} />
                <span className="truncate">{item.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-stone-800/50 bg-[#04140C]">
          <div className="rounded-2xl p-4 bg-emerald-900/20 border border-white/5">
            <span className="text-[10px] uppercase tracking-widest text-stone-500 mb-2 block font-semibold">Active Library</span>
            <p className="text-xs font-semibold text-stone-300 truncate mb-1">
              {libraryName}
            </p>
            <span className="text-[10px] text-emerald-500/80 flex items-center gap-1.5 mt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
              Database Connected
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
