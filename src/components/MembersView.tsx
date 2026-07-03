/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Member, IssueRecord } from '../types';
import { 
  Plus, 
  Search, 
  Users, 
  Mail, 
  Phone, 
  MapPin, 
  Info, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  X,
  BookOpen,
  Calendar,
  History,
  CreditCard
} from 'lucide-react';

interface MembersViewProps {
  members: Member[];
  issues: IssueRecord[];
  onAddMember: (member: Member) => Promise<void>;
  onUpdateMember: (member: Member) => Promise<void>;
  onDeleteMember: (id: string) => Promise<void>;
  isLibrarian: boolean;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: 'books' | 'members' | 'checkout' | 'return' | 'renew' | 'reports' | 'settings', payload?: any) => void;
}

export default function MembersView({ 
  members, 
  issues, 
  onAddMember, 
  onUpdateMember, 
  onDeleteMember, 
  isLibrarian,
  showToast,
  onNavigate
}: MembersViewProps) {
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Modal control
  const [detailMember, setDetailMember] = useState<Member | null>(null);
  const [addEditModalOpen, setAddEditModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);

  // Form states
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formClass, setFormClass] = useState('');
  const [formRollNumber, setFormRollNumber] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formStatus, setFormStatus] = useState<Member['status']>('Active');

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingMember(null);
    setFormId('M' + Math.floor(100 + Math.random() * 900));
    setFormName('');
    setFormClass('');
    setFormRollNumber('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormStatus('Active');
    setAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (m: Member, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingMember(m);
    setFormId(m.id);
    setFormName(m.name);
    setFormClass(m.classLevel);
    setFormRollNumber(m.rollNumber);
    setFormPhone(m.phone);
    setFormEmail(m.email);
    setFormAddress(m.address);
    setFormStatus(m.status);
    setAddEditModalOpen(true);
  };

  // Save changes
  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formClass || !formRollNumber || !formEmail) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const memberPayload: Member = {
        id: formId,
        name: formName,
        classLevel: formClass,
        rollNumber: formRollNumber,
        phone: formPhone,
        email: formEmail,
        address: formAddress,
        status: formStatus
      };

      if (editingMember) {
        await onUpdateMember(memberPayload);
        showToast('Member profile updated successfully', 'success');
      } else {
        await onAddMember(memberPayload);
        showToast('New member registered successfully', 'success');
      }
      setAddEditModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error saving member details', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Member
  const handleDelete = (m: Member, e: React.MouseEvent) => {
    e.stopPropagation();
    const activeIssues = issues.filter(i => i.memberId === m.id && i.status !== 'Returned');
    if (activeIssues.length > 0) {
      showToast(`Cannot delete member: ${activeIssues.length} book is currently checked out to them.`, 'error');
      return;
    }

    setMemberToDelete(m);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setIsSubmitting(true);
    try {
      await onDeleteMember(memberToDelete.id);
      showToast('Member removed successfully', 'success');
      if (detailMember?.id === memberToDelete.id) {
        setDetailMember(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Error deleting member', 'error');
    } finally {
      setIsSubmitting(false);
      setDeleteConfirmOpen(false);
      setMemberToDelete(null);
    }
  };

  // Filter members
  const filteredMembers = useMemo(() => {
    const s = search.toLowerCase();
    return members.filter(m => {
      const matchesSearch = 
        m.name.toLowerCase().includes(s) ||
        m.id.toLowerCase().includes(s) ||
        m.rollNumber.toLowerCase().includes(s) ||
        m.phone.includes(s) ||
        m.email.toLowerCase().includes(s);

      const matchesStatus = selectedStatus === 'All' || m.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [members, search, selectedStatus]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-stone-800/50">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-stone-200 font-display flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-800 dark:text-[#D4AF37]" />
            <span>Member Directory</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-stone-500">Track student and staff memberships, borrowing statuses, and history logs</p>
        </div>
        {isLibrarian && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 bg-emerald-800 dark:bg-[#D4AF37] hover:bg-emerald-700 dark:hover:bg-amber-600 text-white dark:text-emerald-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-800/10 dark:shadow-[#D4AF37]/10 cursor-pointer transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Member</span>
          </button>
        )}
      </div>

      {/* Search & Filter bar */}
      <div className="bg-white dark:bg-emerald-900/10 p-4 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-grow">
          <Search className="w-4 h-4 text-gray-400 dark:text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search directory by Name, Member ID, Roll Number, Phone, or Email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]/50 transition-colors bg-white dark:bg-stone-900/50 text-gray-900 dark:text-stone-200 placeholder-gray-400 dark:placeholder-stone-500"
          />
        </div>
        <div className="sm:w-48 flex-shrink-0">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-800 dark:text-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/30"
          >
            <option value="All" className="bg-white dark:bg-[#04140C] text-stone-200">All Statuses</option>
            <option value="Active" className="bg-white dark:bg-[#04140C] text-stone-200">Active</option>
            <option value="Suspended" className="bg-white dark:bg-[#04140C] text-stone-200">Suspended</option>
            <option value="Inactive" className="bg-white dark:bg-[#04140C] text-stone-200">Inactive</option>
          </select>
        </div>
      </div>

      {/* Directory Grid */}
      {filteredMembers.length === 0 ? (
        <div className="bg-white dark:bg-emerald-900/10 rounded-3xl p-12 text-center border border-gray-100 dark:border-white/5 shadow-sm max-w-lg mx-auto">
          <Users className="w-12 h-12 text-gray-300 dark:text-stone-600 mx-auto mb-4" />
          <h3 className="text-base font-bold text-gray-700 dark:text-stone-300">No Members Found</h3>
          <p className="text-xs text-gray-500 dark:text-stone-500 mt-1 max-w-sm mx-auto">
            No matching registered students or academy members were found. Try adjusting your search tags or filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((m) => {
            const activeIssues = issues.filter(i => i.memberId === m.id && i.status !== 'Returned');
            const overdues = activeIssues.filter(i => i.status === 'Overdue');
            
            return (
              <div
                key={m.id}
                onClick={() => setDetailMember(m)}
                className="bg-white dark:bg-emerald-900/10 p-5 rounded-3xl border border-gray-100 dark:border-white/5 hover:border-emerald-200 dark:hover:border-emerald-800 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-gray-400 dark:text-stone-500">ID: {m.id}</span>
                    <span className={`
                      text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1
                      ${m.status === 'Active' ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30' : ''}
                      ${m.status === 'Suspended' ? 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-400 border border-red-100 dark:border-red-900/30' : ''}
                      ${m.status === 'Inactive' ? 'bg-gray-50 dark:bg-stone-900/50 text-gray-600 dark:text-stone-400 border border-gray-200 dark:border-stone-800' : ''}
                    `}>
                      <span className={`w-1 h-1 rounded-full ${m.status === 'Active' ? 'bg-emerald-600' : 'bg-red-600'}`} />
                      <span>{m.status}</span>
                    </span>
                  </div>

                  {/* Member Name */}
                  <h4 className="text-sm font-bold text-gray-800 dark:text-stone-200 mt-3 font-display group-hover:text-emerald-800 dark:group-hover:text-[#D4AF37] transition-colors">
                    {m.name}
                  </h4>
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">{m.classLevel} · Roll {m.rollNumber}</p>

                  <div className="mt-4 space-y-1.5 border-t border-gray-50 dark:border-stone-800/50 pt-3 text-[11px] text-gray-500 dark:text-stone-400">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-gray-400 dark:text-stone-500" />
                      <span className="truncate">{m.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-gray-400 dark:text-stone-500" />
                      <span>{m.phone || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-50 dark:border-stone-800/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${activeIssues.length > 0 ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border-amber-100 dark:border-amber-900/30' : 'bg-gray-50 dark:bg-stone-900/40 text-gray-500 dark:text-stone-500 border-gray-100 dark:border-stone-800'}`}>
                      {activeIssues.length} Borrowed
                    </span>
                    {overdues.length > 0 && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/30 text-red-700 dark:text-red-400 animate-pulse flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{overdues.length} Overdue</span>
                      </span>
                    )}
                  </div>

                  {isLibrarian && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleOpenEdit(m, e)}
                        className="p-1.5 rounded-lg text-gray-400 dark:text-stone-500 hover:text-emerald-800 dark:hover:text-[#D4AF37] hover:bg-emerald-50/30 dark:hover:bg-white/5 transition-all cursor-pointer"
                        title="Edit Profile"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDelete(m, e)}
                        className="p-1.5 rounded-lg text-gray-400 dark:text-stone-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/30 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                        title="Remove Member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Member Details Drawer/Modal */}
      {detailMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setDetailMember(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-all shadow-sm z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 border-b border-gray-100 bg-gray-50/50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest block">Academy Member Portal</span>
                  <h3 className="text-base font-bold text-gray-800 mt-1 font-display leading-tight">{detailMember.name}</h3>
                  <p className="text-xs text-emerald-800 font-bold">{detailMember.classLevel} · Roll {detailMember.rollNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`
                    text-xs font-bold px-3 py-1 rounded-full border
                    ${detailMember.status === 'Active' ? 'bg-emerald-50 text-emerald-800 border-emerald-100' : ''}
                    ${detailMember.status === 'Suspended' ? 'bg-red-50 text-red-800 border-red-100' : ''}
                    ${detailMember.status === 'Inactive' ? 'bg-gray-50 text-gray-600 border-gray-200' : ''}
                  `}>
                    {detailMember.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-5 gap-6">
              {/* Profile Details (left 2 cols) */}
              <div className="md:col-span-2 space-y-4">
                <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Profile Contact Details</span>
                </h5>
                <div className="space-y-3 text-xs text-gray-600">
                  <div className="flex items-center gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100/50">
                    <Mail className="w-4 h-4 text-emerald-800/60" />
                    <span className="truncate block font-semibold">{detailMember.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100/50">
                    <Phone className="w-4 h-4 text-emerald-800/60" />
                    <span className="font-semibold">{detailMember.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-start gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100/50">
                    <MapPin className="w-4 h-4 text-emerald-800/60 flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-semibold">{detailMember.address || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Borrowing State & History (right 3 cols) */}
              <div className="md:col-span-3 space-y-4">
                
                {/* Active Borrowed Books */}
                <div>
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 mb-2.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Active Borrowed Books ({issues.filter(i => i.memberId === detailMember.id && i.status !== 'Returned').length})</span>
                  </h5>
                  {issues.filter(i => i.memberId === detailMember.id && i.status !== 'Returned').length === 0 ? (
                    <p className="text-xs text-gray-400 italic bg-gray-50 p-3 rounded-xl text-center border border-dashed border-gray-200">
                      No books currently checked out.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {issues.filter(i => i.memberId === detailMember.id && i.status !== 'Returned').map((i) => (
                        <div key={i.transactionId} className="p-3 bg-amber-50/40 border border-amber-100/80 rounded-xl flex items-center justify-between gap-3 text-xs">
                          <div>
                            <p className="font-bold text-gray-800 leading-tight">{i.bookTitle}</p>
                            <span className="text-[10px] text-gray-400 block mt-0.5 font-mono">ID: {i.bookId} · Due: {i.dueDate}</span>
                          </div>
                          {isLibrarian && (
                            <div className="flex gap-1 flex-shrink-0">
                              <button 
                                onClick={() => {
                                  setDetailMember(null);
                                  onNavigate('return', { transactionId: i.transactionId });
                                }}
                                className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                              >
                                Return
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Total history summary */}
                <div>
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 mb-2.5">
                    <History className="w-3.5 h-3.5" />
                    <span>Lending History Records</span>
                  </h5>
                  <div className="max-h-36 overflow-y-auto divide-y divide-gray-50 border border-gray-100 rounded-xl">
                    {issues.filter(i => i.memberId === detailMember.id).length === 0 ? (
                      <p className="text-xs text-gray-400 text-center p-4">No historical records in ledger.</p>
                    ) : (
                      issues.filter(i => i.memberId === detailMember.id).map((i) => (
                        <div key={i.transactionId} className="p-2.5 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-semibold text-gray-700 line-clamp-1">{i.bookTitle}</p>
                            <span className="text-[10px] text-gray-400">{i.issueDate} to {i.returnDate || 'Present'}</span>
                          </div>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${i.status === 'Returned' ? 'bg-gray-100 text-gray-600' : 'bg-emerald-50 text-emerald-800'}`}>
                            {i.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {addEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-800 font-display">
                {editingMember ? `Edit Member - ${editingMember.name}` : 'Register New Academy Member'}
              </h3>
              <button 
                onClick={() => setAddEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Member ID *</label>
                  <input
                    type="text"
                    required
                    disabled={editingMember !== null}
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Membership Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as Member['status'])}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder=""
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Class Level / Department *</label>
                  <input
                    type="text"
                    required
                    placeholder=""
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Ad.no *</label>
                  <input
                    type="text"
                    required
                    placeholder=""
                    value={formRollNumber}
                    onChange={(e) => setFormRollNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. name@alhidaya.edu"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 block mb-1">Shelf Number</label>
                  <input
                    type="tel"
                    placeholder=""
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800"
                  />
                </div>
              </div>

              
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddEditModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-850/10 transition-colors"
                >
                  {isSubmitting ? 'Registering...' : editingMember ? 'Save Changes' : 'Register Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && memberToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#04140C] border border-red-100 dark:border-red-950/30 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative p-6 text-gray-800 dark:text-stone-200">
            <h3 className="text-base font-bold text-gray-800 dark:text-stone-100 font-display mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
              Confirm Removal
            </h3>
            <p className="text-xs text-gray-600 dark:text-stone-400 leading-relaxed mb-6">
              Are you absolutely sure you want to remove <span className="font-bold text-red-600 dark:text-red-400">"{memberToDelete.name}"</span> from the registration database? This action is permanent and will clear their member records.
            </p>
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-stone-800/50">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setMemberToDelete(null);
                }}
                className="px-4 py-2 border border-gray-200 dark:border-stone-800 hover:bg-gray-50 dark:hover:bg-stone-900 text-gray-500 dark:text-stone-400 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isSubmitting}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-red-600/10 transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
