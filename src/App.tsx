/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, googleSignIn, logoutUser } from './lib/firebaseAuth';
import { LibraryService } from './lib/sheetsService';
import { Book, Member, IssueRecord, LibrarySettings, LibraryDashboardStats, ActivityLog } from './types';

// UI Components
import Sidebar, { ActiveTab } from './components/Sidebar';
import TopNav from './components/TopNav';
import DashboardView from './components/DashboardView';
import BooksView from './components/BooksView';
import MembersView from './components/MembersView';
import CheckoutView from './components/CheckoutView';
import CheckinView from './components/CheckinView';
import RenewView from './components/RenewView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import Toast, { ToastMessage } from './components/Toast';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [deepLinkPayload, setDeepLinkPayload] = useState<any>(null);
  
  // App States
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [issues, setIssues] = useState<IssueRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  
  const [settings, setSettings] = useState<LibrarySettings>({
    loanPeriodDays: 14,
    maxRenewals: 2,
    finePerDay: 1.0,
    maxBooksAllowed: 3,
    libraryName: 'Al Hidaya Islamic Academy Library',
    libraryLogoUrl: ''
  });

  const [stats, setStats] = useState<LibraryDashboardStats>({
    totalBooks: 0,
    availableBooks: 0,
    issuedBooks: 0,
    overdueBooks: 0,
    totalMembers: 0
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Helper to show toasts
  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Sync / Load data from service
  const loadData = async (accessToken: string | null) => {
    try {
      const loadedBooks = await LibraryService.getBooks(accessToken);
      const loadedMembers = await LibraryService.getMembers(accessToken);
      const loadedIssues = await LibraryService.getIssues(accessToken);
      const loadedLogs = await LibraryService.getActivityLogs(accessToken);
      const loadedSettings = await LibraryService.getSettings(accessToken);
      const loadedStats = await LibraryService.getDashboardStats(accessToken);

      setBooks(loadedBooks);
      setMembers(loadedMembers);
      setIssues(loadedIssues);
      setLogs(loadedLogs);
      setSettings(loadedSettings);
      setStats(loadedStats);
    } catch (err: any) {
      console.error('Data sync failed:', err);
      showToast('Error syncing with Google Sheets. Falling back to Local Sandbox.', 'error');
    } finally {
      setIsInitialLoading(false);
    }
  };

  // Subscribe to Firebase auth changes
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, cachedToken) => {
        setUser(currentUser);
        setToken(cachedToken);
        loadData(cachedToken);
        showToast('Connected securely to Al Hidaya Google Sheets!', 'success');
      },
      () => {
        setUser(null);
        setToken(null);
        loadData(null);
      }
    );

    return () => unsubscribe();
  }, []);

  // Handle Log In
  const handleLogin = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        await loadData(res.accessToken);
        showToast(`Welcome back, ${res.user.displayName || 'Librarian'}!`, 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Google Auth aborted', 'error');
    }
  };

  // Handle Log Out
  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
      setToken(null);
      await loadData(null);
      showToast('Successfully signed out. Switched to Sandbox Sandbox Mode.', 'info');
    } catch (err: any) {
      showToast('Logout error', 'error');
    }
  };

  // Navigation Deep-linker
  const handleNavigate = (tab: ActiveTab, payload?: any) => {
    setActiveTab(tab);
    if (payload) {
      setDeepLinkPayload(payload);
    } else {
      setDeepLinkPayload(null);
    }
  };

  // Determine if current logged-in user is a Librarian
  const isLibrarian = true; // Library staffs/administrators are authorized by default on login

  // --- MUTATOR HANDLERS ---

  const handleAddBook = async (book: Book) => {
    await LibraryService.addBook(book, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleUpdateBook = async (book: Book) => {
    await LibraryService.updateBook(book, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleDeleteBook = async (id: string) => {
    await LibraryService.deleteBook(id, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleAddMember = async (member: Member) => {
    await LibraryService.addMember(member, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleUpdateMember = async (member: Member) => {
    await LibraryService.updateMember(member, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleDeleteMember = async (id: string) => {
    await LibraryService.deleteMember(id, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleIssueBook = async (bookId: string, memberId: string, librarianName: string) => {
    const record = await LibraryService.issueBook(bookId, memberId, librarianName, token);
    await loadData(token);
    return record;
  };

  const handleReturnBook = async (transactionId: string, librarianName: string) => {
    const record = await LibraryService.returnBook(transactionId, librarianName, token);
    await loadData(token);
    return record;
  };

  const handleRenewBook = async (transactionId: string, librarianName: string) => {
    const record = await LibraryService.renewBook(transactionId, librarianName, token);
    await loadData(token);
    return record;
  };

  const handleUpdateSettings = async (newSettings: LibrarySettings) => {
    await LibraryService.updateSettings(newSettings, token, user?.email || 'Guest Librarian');
    await loadData(token);
  };

  const handleResetDatabase = async () => {
    await LibraryService.resetDatabase(token);
    await loadData(token);
  };

  // Setup Dark mode class on body element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <div className="w-16 h-16 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin mb-6" />
        <h2 className="font-display font-bold text-lg tracking-wider">Al Hidaya Library Database</h2>
        <p className="text-emerald-300 text-xs mt-2 animate-pulse">Synchronizing academic registers & security settings...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-stone-50 dark:bg-[#051A10] flex flex-col md:flex-row text-stone-800 dark:text-stone-200 transition-colors duration-200`}>
      {/* Toast Notifications */}
      <Toast toasts={toasts} onClose={removeToast} />

      {/* Main App Layout */}
      <div className="flex w-full min-h-screen">
        {/* Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => handleNavigate(tab)}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          libraryName={settings.libraryName}
        />

        {/* Content Frame */}
        <div className="flex-grow flex flex-col min-w-0">
          {/* Top Header Navigation */}
          <TopNav
            user={user}
            token={token}
            onLogin={handleLogin}
            onLogout={handleLogout}
            onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
            books={books}
            issues={issues}
            onGlobalSearch={setGlobalSearchQuery}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />

          {/* Router Content Container */}
          <main className="p-4 md:p-6 lg:p-8 flex-grow overflow-y-auto">
            {activeTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                books={books}
                members={members}
                issues={issues}
                onNavigate={(tab) => handleNavigate(tab)}
              />
            )}

            {activeTab === 'books' && (
              <BooksView
                books={books}
                issues={issues}
                onAddBook={handleAddBook}
                onUpdateBook={handleUpdateBook}
                onDeleteBook={handleDeleteBook}
                isLibrarian={isLibrarian}
                showToast={showToast}
                globalSearchQuery={globalSearchQuery}
              />
            )}

            {activeTab === 'members' && (
              <MembersView
                members={members}
                issues={issues}
                onAddMember={handleAddMember}
                onUpdateMember={handleUpdateMember}
                onDeleteMember={handleDeleteMember}
                isLibrarian={isLibrarian}
                showToast={showToast}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'checkout' && (
              <CheckoutView
                books={books}
                members={members}
                issues={issues}
                settings={settings}
                onIssueBook={handleIssueBook}
                librarianName={user?.displayName || user?.email || 'Authorized Librarian'}
                showToast={showToast}
              />
            )}

            {activeTab === 'return' && (
              <CheckinView
                books={books}
                issues={issues}
                settings={settings}
                onReturnBook={handleReturnBook}
                librarianName={user?.displayName || user?.email || 'Authorized Librarian'}
                showToast={showToast}
                initialTransactionId={deepLinkPayload?.transactionId}
              />
            )}

            {activeTab === 'renew' && (
              <RenewView
                books={books}
                issues={issues}
                settings={settings}
                onRenewBook={handleRenewBook}
                librarianName={user?.displayName || user?.email || 'Authorized Librarian'}
                showToast={showToast}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                books={books}
                members={members}
                issues={issues}
                logs={logs}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onResetDatabase={handleResetDatabase}
                isLibrarian={isLibrarian}
                showToast={showToast}
                spreadsheetId={token ? '123_Connected_Spreadsheet_ID' : null} // Placeholder representation for active sheets
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
