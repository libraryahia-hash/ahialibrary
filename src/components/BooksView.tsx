/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Book, IssueRecord } from '../types';
import { 
  Plus, 
  Search, 
  Filter, 
  BookOpen, 
  Tag, 
  MapPin, 
  Info, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  XCircle, 
  X,
  User,
  Barcode,
  Sparkles,
  RefreshCw,
  BookMarked
} from 'lucide-react';

interface BooksViewProps {
  books: Book[];
  issues: IssueRecord[];
  onAddBook: (book: Book) => Promise<void>;
  onUpdateBook: (book: Book) => Promise<void>;
  onDeleteBook: (id: string) => Promise<void>;
  isLibrarian: boolean;
  showToast: (msg: string, type: 'success' | 'error' | 'info') => void;
  globalSearchQuery: string;
}

export default function BooksView({ 
  books, 
  issues, 
  onAddBook, 
  onUpdateBook, 
  onDeleteBook, 
  isLibrarian,
  showToast,
  globalSearchQuery
}: BooksViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedAuthor, setSelectedAuthor] = useState('All');
  
  // Modals state
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [addEditModalOpen, setAddEditModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);

  // Form states
  const [formId, setFormId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formIsbn, setFormIsbn] = useState('');
  const [formAccession, setFormAccession] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPublisher, setFormPublisher] = useState('');
  const [formLanguage, setFormLanguage] = useState('');
  const [formShelf, setFormShelf] = useState('');
  const [formEdition, setFormEdition] = useState('');
  const [formYear, setFormYear] = useState('');
  const [formTotalCopies, setFormTotalCopies] = useState(1);
  const [formStatus, setFormStatus] = useState<Book['status']>('Active');
  const [formCoverUrl, setFormCoverUrl] = useState('');

  // Fetching cover from Open Library Book API if ISBN entered
  const [isFetchingCover, setIsFetchingCover] = useState(false);

  const fetchBookDetailsFromISBN = async (isbn: string) => {
    const cleanIsbn = isbn.replace(/[^0-9X]/gi, '');
    if (cleanIsbn.length < 10) return;

    setIsFetchingCover(true);
    try {
      const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${cleanIsbn}&format=json&jscmd=data`);
      const data = await res.json();
      const bookKey = `ISBN:${cleanIsbn}`;

      if (data[bookKey]) {
        const oBook = data[bookKey];
        if (oBook.title && !formTitle) setFormTitle(oBook.title);
        if (oBook.authors && oBook.authors.length > 0 && !formAuthor) {
          setFormAuthor(oBook.authors[0].name);
        }
        if (oBook.publishers && oBook.publishers.length > 0 && !formPublisher) {
          setFormPublisher(oBook.publishers[0].name);
        }
        if (oBook.publish_date && !formYear) {
          // extract last 4 digits (year)
          const yearMatch = oBook.publish_date.match(/\d{4}/);
          if (yearMatch) setFormYear(yearMatch[0]);
        }
        if (oBook.cover && oBook.cover.large) {
          setFormCoverUrl(oBook.cover.large);
        } else {
          setFormCoverUrl(`https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`);
        }
        showToast('Fetched book details via OpenLibrary!', 'success');
      } else {
        // Simple fallback cover generator
        setFormCoverUrl(`https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg`);
      }
    } catch (err) {
      console.warn('Could not retrieve cover details from Open Library API:', err);
    } finally {
      setIsFetchingCover(false);
    }
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setEditingBook(null);
    setFormId('B' + Math.floor(100 + Math.random() * 900));
    setFormAccession('ACC-2026-' + Math.floor(100 + Math.random() * 900));
    setFormTitle('');
    setFormAuthor('');
    setFormIsbn('');
    setFormCategory('');
    setFormPublisher('');
    setFormLanguage('English');
    setFormShelf('');
    setFormEdition('1st Edition');
    setFormYear('2026');
    setFormTotalCopies(1);
    setFormStatus('Active');
    setFormCoverUrl('');
    setAddEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (b: Book, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingBook(b);
    setFormId(b.id);
    setFormAccession(b.accessionNumber);
    setFormTitle(b.title);
    setFormAuthor(b.author);
    setFormIsbn(b.isbn);
    setFormCategory(b.category);
    setFormPublisher(b.publisher);
    setFormLanguage(b.language);
    setFormShelf(b.shelf);
    setFormEdition(b.edition);
    setFormYear(b.year);
    setFormTotalCopies(b.totalCopies);
    setFormStatus(b.status);
    setFormCoverUrl(b.coverUrl || '');
    setAddEditModalOpen(true);
  };

  // Handle Save (Add/Edit)
  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formAuthor || !formCategory || !formShelf) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const bookPayload: Book = {
        id: formId,
        accessionNumber: formAccession,
        isbn: formIsbn,
        title: formTitle,
        author: formAuthor,
        publisher: formPublisher,
        category: formCategory,
        language: formLanguage,
        shelf: formShelf,
        edition: formEdition,
        year: formYear,
        totalCopies: Number(formTotalCopies),
        // On add, available copies equals total. On edit, calculate based on existing issued difference
        availableCopies: editingBook 
          ? Number(formTotalCopies) - (editingBook.totalCopies - editingBook.availableCopies)
          : Number(formTotalCopies),
        status: formStatus,
        coverUrl: formCoverUrl || undefined
      };

      if (editingBook) {
        await onUpdateBook(bookPayload);
        showToast('Book details updated successfully', 'success');
      } else {
        await onAddBook(bookPayload);
        showToast('New book cataloged successfully', 'success');
      }
      setAddEditModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error saving book details', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Book
  const handleDelete = (b: Book, e: React.MouseEvent) => {
    e.stopPropagation();
    const activeBorrows = issues.filter(i => i.bookId === b.id && i.status !== 'Returned');
    if (activeBorrows.length > 0) {
      showToast(`Cannot delete book: ${activeBorrows.length} copy is currently checked out to a borrower.`, 'error');
      return;
    }

    setBookToDelete(b);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!bookToDelete) return;
    setIsSubmitting(true);
    try {
      await onDeleteBook(bookToDelete.id);
      showToast('Book deleted successfully from database', 'success');
      if (detailBook?.id === bookToDelete.id) {
        setDetailBook(null);
      }
    } catch (err: any) {
      showToast(err.message || 'Error deleting book', 'error');
    } finally {
      setIsSubmitting(false);
      setDeleteConfirmOpen(false);
      setBookToDelete(null);
    }
  };

  // Filter Categories, Authors, and Languages dynamically for drop-downs
  const categories = useMemo(() => ['All', ...new Set(books.map(b => b.category))], [books]);
  const languages = useMemo(() => ['All', ...new Set(books.map(b => b.language))], [books]);
  const authors = useMemo(() => ['All', ...new Set(books.map(b => b.author))], [books]);

  // Combined Search and Filters
  const filteredBooks = useMemo(() => {
    const activeSearch = (search || globalSearchQuery).toLowerCase();
    return books.filter(b => {
      const matchesSearch = 
        b.title.toLowerCase().includes(activeSearch) ||
        b.author.toLowerCase().includes(activeSearch) ||
        b.isbn.toLowerCase().includes(activeSearch) ||
        b.id.toLowerCase().includes(activeSearch) ||
        b.accessionNumber.toLowerCase().includes(activeSearch);

      const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
      const matchesLanguage = selectedLanguage === 'All' || b.language === selectedLanguage;
      const matchesAuthor = selectedAuthor === 'All' || b.author === selectedAuthor;

      return matchesSearch && matchesCategory && matchesLanguage && matchesAuthor;
    });
  }, [books, search, globalSearchQuery, selectedCategory, selectedLanguage, selectedAuthor]);

  return (
    <div className="space-y-6">
      {/* Title & Action Panel */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-stone-800/50">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-stone-200 font-display flex items-center gap-2">
            <BookMarked className="w-6 h-6 text-emerald-800 dark:text-[#D4AF37]" />
            <span>Academic Book Catalog</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-stone-500">Manage and browse reference material available at Al Hidaya Academy</p>
        </div>
        {isLibrarian && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 bg-emerald-800 dark:bg-[#D4AF37] hover:bg-emerald-700 dark:hover:bg-amber-600 text-white dark:text-emerald-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-800/10 dark:shadow-[#D4AF37]/10 cursor-pointer transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Catalog New Book</span>
          </button>
        )}
      </div>

      {/* Filters & Search Row */}
      <div className="bg-white dark:bg-emerald-900/10 p-4 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm flex flex-col gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 dark:text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search book catalog by Title, Author, ISBN, Book ID, or Accession Number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-200 dark:border-stone-800 text-sm focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 focus:border-[#D4AF37]/50 transition-colors bg-white dark:bg-stone-900/50 text-gray-900 dark:text-stone-200 placeholder-gray-400 dark:placeholder-stone-500"
          />
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-bold text-gray-400 dark:text-stone-500 uppercase tracking-wider block mb-1">Filter Subject Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-800 dark:text-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/30"
            >
              {categories.map(c => <option key={c} value={c} className="bg-white dark:bg-[#04140C] text-stone-200">{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-gray-400 dark:text-stone-500 uppercase tracking-wider block mb-1">Filter Author Name</label>
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-800 dark:text-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/30"
            >
              {authors.map(a => <option key={a} value={a} className="bg-white dark:bg-[#04140C] text-stone-200">{a}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-gray-400 dark:text-stone-500 uppercase tracking-wider block mb-1">Filter Language</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-800 dark:text-stone-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50 focus:ring-1 focus:ring-[#D4AF37]/30"
            >
              {languages.map(l => <option key={l} value={l} className="bg-white dark:bg-[#04140C] text-stone-200">{l}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      {filteredBooks.length === 0 ? (
        <div className="bg-white dark:bg-emerald-900/10 rounded-3xl p-12 text-center border border-gray-100 dark:border-white/5 shadow-sm max-w-lg mx-auto">
          <BookOpen className="w-12 h-12 text-gray-300 dark:text-stone-600 mx-auto mb-4" />
          <h3 className="text-base font-bold text-gray-700 dark:text-stone-300">No Catalog Matches</h3>
          <p className="text-xs text-gray-500 dark:text-stone-500 mt-1 max-w-sm mx-auto">
            We couldn't find any cataloged books fitting your current filter or search criteria. Try broadening your keywords.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredBooks.map((b) => {
            const isAvailable = b.availableCopies > 0;
            return (
              <div 
                key={b.id}
                onClick={() => setDetailBook(b)}
                className="bg-white dark:bg-emerald-900/10 rounded-3xl border border-gray-100 dark:border-white/5 hover:border-emerald-200 dark:hover:border-emerald-800 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                {/* Cover Image Header */}
                <div className="aspect-[4/3] bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-center relative overflow-hidden border-b border-gray-50 dark:border-stone-800/30">
                  {b.coverUrl ? (
                    <img 
                      src={b.coverUrl} 
                      alt={b.title} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center p-6 text-center text-emerald-800/40 dark:text-stone-500">
                      <BookOpen className="w-10 h-10 mb-2 text-emerald-800/30 dark:text-stone-600" />
                      <span className="text-[10px] font-bold tracking-widest uppercase text-emerald-900/40 dark:text-stone-500 font-display">Al Hidaya</span>
                      <span className="text-xs font-semibold text-emerald-800/60 dark:text-stone-400 leading-tight mt-1 line-clamp-2 px-2">{b.title}</span>
                    </div>
                  )}
                  {/* Subject Tag */}
                  <span className="absolute top-3 left-3 bg-emerald-900/90 dark:bg-emerald-950/90 text-[#D4AF37] text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-sm shadow-sm">
                    {b.category}
                  </span>
                  {/* Status Indicator Badge */}
                  <span className={`
                    absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-sm shadow-sm flex items-center gap-1
                    ${isAvailable 
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/30' 
                      : 'bg-red-50/90 dark:bg-red-950/90 text-red-800 dark:text-red-400 border border-red-200 dark:border-red-900/30'
                    }
                  `}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-600' : 'bg-red-500'}`} />
                    <span>{isAvailable ? `${b.availableCopies} Available` : 'Out of Stock'}</span>
                  </span>
                </div>

                {/* Info and action area */}
                <div className="p-4 flex-grow flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-gray-400 dark:text-stone-500 block tracking-wider mb-0.5">ID: {b.id}</span>
                    <h4 className="text-xs font-bold text-gray-800 dark:text-stone-200 leading-snug font-display line-clamp-2 group-hover:text-emerald-800 dark:group-hover:text-[#D4AF37] transition-colors">
                      {b.title}
                    </h4>
                    <p className="text-[11px] text-gray-500 dark:text-stone-400 mt-1 truncate">by {b.author}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-50 dark:border-stone-800/50 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-gray-400 dark:text-stone-400">
                      <MapPin className="w-3.5 h-3.5 text-emerald-800/40 dark:text-stone-500" />
                      <span>Shelf {b.shelf}</span>
                    </div>

                    {isLibrarian && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleOpenEdit(b, e)}
                          className="p-1.5 rounded-lg text-gray-400 dark:text-stone-500 hover:text-emerald-800 dark:hover:text-[#D4AF37] hover:bg-emerald-50/30 dark:hover:bg-white/5 transition-all"
                          title="Edit Metadata"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(b, e)}
                          className="p-1.5 rounded-lg text-gray-400 dark:text-stone-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/30 dark:hover:bg-red-950/20 transition-all"
                          title="Remove Book"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Book Detail Modal */}
      {detailBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#04140C] border dark:border-white/5 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative text-gray-800 dark:text-stone-200">
            <button 
              onClick={() => setDetailBook(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/80 dark:bg-stone-900/80 hover:bg-white dark:hover:bg-stone-800 text-gray-500 dark:text-stone-400 hover:text-gray-800 dark:hover:text-stone-100 transition-colors shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-5">
              {/* Left visual column */}
              <div className="md:col-span-2 bg-emerald-50/20 dark:bg-emerald-950/10 p-6 flex flex-col items-center justify-center border-r border-gray-100 dark:border-stone-800/50">
                {detailBook.coverUrl ? (
                  <img 
                    src={detailBook.coverUrl} 
                    alt={detailBook.title} 
                    referrerPolicy="no-referrer"
                    className="w-44 h-60 object-cover rounded-xl shadow-lg border border-gray-100 dark:border-white/5"
                  />
                ) : (
                  <div className="w-44 h-60 rounded-xl bg-emerald-900 dark:bg-emerald-950/50 flex flex-col items-center justify-center p-4 text-center text-white shadow-lg relative border dark:border-white/5">
                    <BookOpen className="w-12 h-12 text-gold-400/80 mb-3 animate-pulse" />
                    <span className="text-xs font-bold tracking-widest text-[#D4AF37] uppercase font-display">Al Hidaya</span>
                    <span className="text-[11px] font-semibold text-emerald-100 mt-2 leading-tight line-clamp-3">{detailBook.title}</span>
                  </div>
                )}
                
                <div className="mt-5 w-full text-center">
                  <span className={`
                    inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold
                    ${detailBook.availableCopies > 0 
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30' 
                      : 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-400 border border-red-100 dark:border-red-900/30'
                    }
                  `}>
                    <span className={`w-2 h-2 rounded-full ${detailBook.availableCopies > 0 ? 'bg-emerald-600' : 'bg-red-500'}`} />
                    <span>{detailBook.availableCopies} of {detailBook.totalCopies} Copies Shelf-Ready</span>
                  </span>
                </div>
              </div>

              {/* Right content column */}
              <div className="md:col-span-3 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-800/30 text-emerald-700 dark:text-[#D4AF37] px-2.5 py-0.5 rounded-full uppercase">
                      {detailBook.category}
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-gray-400 dark:text-stone-500">
                      ID: {detailBook.id}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-gray-800 dark:text-stone-100 mt-2 font-display leading-tight">{detailBook.title}</h3>
                  <p className="text-xs text-gray-500 dark:text-stone-400 mt-1">Written by <span className="font-semibold text-emerald-800 dark:text-[#D4AF37]">{detailBook.author}</span></p>

                  {/* Metadata Matrix */}
                  <div className="grid grid-cols-2 gap-3 mt-5 p-4 rounded-2xl bg-gray-50 dark:bg-[#030f09] border border-gray-100 dark:border-white/5">
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">Accession No.</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-stone-300 font-mono">{detailBook.accessionNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">ISBN Code</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-stone-300 font-mono">{detailBook.isbn || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">Cabinet Shelf Location</span>
                      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Shelf {detailBook.shelf}</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">Language / Edition</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-stone-300">{detailBook.language} / {detailBook.edition}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">Publisher</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-stone-300 truncate block">{detailBook.publisher || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold text-gray-400 dark:text-stone-500 uppercase tracking-wider block">Publish Year</span>
                      <span className="text-xs font-bold text-gray-700 dark:text-stone-300">{detailBook.year || 'N/A'}</span>
                    </div>
                  </div>

                  {/* Current Borrowers List */}
                  <div className="mt-5">
                    <h5 className="text-[11px] font-bold text-gray-400 dark:text-stone-500 uppercase tracking-wider mb-2">Current Active Borrowers</h5>
                    {issues.filter(i => i.bookId === detailBook.id && i.status !== 'Returned').length === 0 ? (
                      <p className="text-xs text-emerald-800 dark:text-stone-400 font-semibold bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-100 dark:border-white/5 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>All copies of this textbook are safely compiled on shelf catalog.</span>
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto">
                        {issues.filter(i => i.bookId === detailBook.id && i.status !== 'Returned').map((i) => (
                          <div key={i.transactionId} className="flex items-center justify-between p-2 rounded-xl bg-amber-50/40 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-500/20 text-xs">
                            <span className="font-semibold text-gray-700 dark:text-stone-300 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>{i.memberName} ({i.memberId})</span>
                            </span>
                            <span className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-bold">Due: {i.dueDate}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Catalog & Edit Modal */}
      {addEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#04140C] border dark:border-white/5 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative text-gray-800 dark:text-stone-200">
            <div className="p-6 border-b border-gray-100 dark:border-stone-800/50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-800 dark:text-stone-100 font-display">
                {editingBook ? `Edit Metadata - ${editingBook.title}` : 'Catalog New Book Reference'}
              </h3>
              <button 
                onClick={() => setAddEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-stone-800 text-gray-500 dark:text-stone-400 hover:text-gray-800 dark:hover:text-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* ISBN Input with lookup */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">ISBN Code</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="e.g. 9780123456789"
                      value={formIsbn}
                      onChange={(e) => setFormIsbn(e.target.value)}
                      className="flex-grow px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                    />
                    <button
                      type="button"
                      onClick={() => fetchBookDetailsFromISBN(formIsbn)}
                      disabled={isFetchingCover}
                      className="p-2 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 disabled:opacity-50 text-emerald-800 dark:text-[#D4AF37] rounded-xl border border-emerald-200 dark:border-emerald-900/30 cursor-pointer"
                      title="Fetch OpenLibrary Details"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Accession Number *</label>
                  <input
                    type="text"
                    required
                    value={formAccession}
                    onChange={(e) => setFormAccession(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Book Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Riyad as-Salihin"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Author Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Imam al-Nawawi"
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Subject Category *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hadith, Tafsir, History"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Publisher</label>
                  <input
                    type="text"
                    placeholder="e.g. Darussalam"
                    value={formPublisher}
                    onChange={(e) => setFormPublisher(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Language</label>
                  <input
                    type="text"
                    value={formLanguage}
                    onChange={(e) => setFormLanguage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Shelf Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. A-1"
                    value={formShelf}
                    onChange={(e) => setFormShelf(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Publish Year</label>
                  <input
                    type="text"
                    value={formYear}
                    onChange={(e) => setFormYear(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Book Edition</label>
                  <input
                    type="text"
                    value={formEdition}
                    onChange={(e) => setFormEdition(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Total Stock Copies *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formTotalCopies}
                    onChange={(e) => setFormTotalCopies(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 dark:text-stone-400 block mb-1">Cover Image URL</label>
                <input
                  type="url"
                  placeholder="e.g. https://images.unsplash.com/..."
                  value={formCoverUrl}
                  onChange={(e) => setFormCoverUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-stone-800 bg-white dark:bg-stone-900/50 text-gray-950 dark:text-stone-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-800 dark:focus:border-[#D4AF37]/50"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-stone-800/50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddEditModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-stone-800 hover:bg-gray-50 dark:hover:bg-stone-900 text-gray-500 dark:text-stone-400 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-800 dark:bg-[#D4AF37] hover:bg-emerald-700 dark:hover:bg-amber-600 disabled:opacity-50 text-white dark:text-emerald-950 rounded-xl text-xs font-bold shadow-md shadow-emerald-850/10 transition-colors cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Catalog Reference'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && bookToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#04140C] border border-red-100 dark:border-red-950/30 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden relative p-6 text-gray-800 dark:text-stone-200">
            <h3 className="text-base font-bold text-gray-800 dark:text-stone-100 font-display mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
              Confirm Removal
            </h3>
            <p className="text-xs text-gray-600 dark:text-stone-400 leading-relaxed mb-6">
              Are you absolutely sure you want to remove <span className="font-bold text-red-600 dark:text-red-400">"{bookToDelete.title}"</span> from the library database? This action is permanent and cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 dark:border-stone-800/50">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setBookToDelete(null);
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
