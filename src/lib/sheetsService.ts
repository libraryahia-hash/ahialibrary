/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, Member, IssueRecord, ActivityLog, LibrarySettings, LibraryDashboardStats } from '../types';

const DATABASE_NAME = 'Al Hidaya Library Database';

// In-memory cache for Sheet IDs (needed for dimension operations like deleting rows)
let sheetIdMap: Record<string, number> = {};
let cachedSpreadsheetId: string | null = null;

// Initial Mock Data for Sandbox Mode (Local Storage)
const INITIAL_BOOKS: Book[] = [
  {
    id: 'B001',
    accessionNumber: 'ACC-2026-001',
    isbn: '9780963886552',
    title: 'Riyad as-Salihin (The Meadows of the Righteous)',
    author: 'Imam al-Nawawi',
    publisher: 'Darussalam Publications',
    category: 'Hadith',
    language: 'Arabic/English',
    shelf: 'A-1',
    edition: 'Revised Edition',
    year: '2018',
    totalCopies: 5,
    availableCopies: 4,
    status: 'Active',
    coverUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'B002',
    accessionNumber: 'ACC-2026-002',
    isbn: '9781905837151',
    title: 'The Sealed Nectar (Ar-Raheeq Al-Makhtum)',
    author: 'Safiur-Rahman Al-Mubarakpuri',
    publisher: 'Darussalam Publications',
    category: 'Seerah (Biography)',
    language: 'English',
    shelf: 'B-3',
    edition: '2nd Edition',
    year: '2021',
    totalCopies: 4,
    availableCopies: 3,
    status: 'Active',
    coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'B003',
    accessionNumber: 'ACC-2026-003',
    isbn: '9781597840002',
    title: 'Tafsir Ibn Kathir (Abridged - Vol 1)',
    author: 'Hafiz Ibn Kathir',
    publisher: 'Dar-us-Salam',
    category: 'Tafsir (Exegesis)',
    language: 'English',
    shelf: 'C-2',
    edition: '1st Edition',
    year: '2003',
    totalCopies: 3,
    availableCopies: 3,
    status: 'Active',
    coverUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'B004',
    accessionNumber: 'ACC-2026-004',
    isbn: '9780954754075',
    title: 'Al-Muqaddimah',
    author: 'Ibn Khaldun',
    publisher: 'Princeton University Press',
    category: 'History',
    language: 'English',
    shelf: 'D-1',
    edition: 'Bollingen Series',
    year: '2015',
    totalCopies: 2,
    availableCopies: 1,
    status: 'Active',
    coverUrl: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?q=80&w=300&auto=format&fit=crop'
  },
  {
    id: 'B005',
    accessionNumber: 'ACC-2026-005',
    isbn: '9781905837472',
    title: 'Purification of the Heart',
    author: 'Hamza Yusuf',
    publisher: 'Sandala',
    category: 'Tazkiyah (Spiritual)',
    language: 'English',
    shelf: 'E-4',
    edition: '1st Edition',
    year: '2012',
    totalCopies: 3,
    availableCopies: 2,
    status: 'Active',
    coverUrl: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?q=80&w=300&auto=format&fit=crop'
  }
];

const INITIAL_MEMBERS: Member[] = [
  {
    id: 'M001',
    name: 'Aisha Al-Fihri',
    classLevel: 'Grade 10',
    rollNumber: 'R12',
    phone: '+1 555-0101',
    email: 'aisha.fihri@alhidaya.edu',
    address: '14 Green Lane, Islamic Center Block',
    status: 'Active'
  },
  {
    id: 'M002',
    name: 'Tariq ibn Ziyad',
    classLevel: 'Grade 11',
    rollNumber: 'R05',
    phone: '+1 555-0102',
    email: 'tariq.ziyad@alhidaya.edu',
    address: '22 Crescent Blvd, Academy Heights',
    status: 'Active'
  },
  {
    id: 'M003',
    name: 'Fatima al-Yashrutia',
    classLevel: 'Grade 12',
    rollNumber: 'R18',
    phone: '+1 555-0103',
    email: 'fatima.yashrutia@alhidaya.edu',
    address: '8 Al-Andalus Way, Olive District',
    status: 'Active'
  },
  {
    id: 'M004',
    name: 'Zayd ibn Thabit',
    classLevel: 'Grade 9',
    rollNumber: 'R33',
    phone: '+1 555-0104',
    email: 'zayd.thabit@alhidaya.edu',
    address: '45 Medina Court, Jasmine Garden',
    status: 'Suspended'
  }
];

// Current date is 2026-07-02
const INITIAL_ISSUES: IssueRecord[] = [
  {
    transactionId: 'TX001',
    bookId: 'B001',
    bookTitle: 'Riyad as-Salihin (The Meadows of the Righteous)',
    memberId: 'M001',
    memberName: 'Aisha Al-Fihri',
    issueDate: '2026-06-20',
    dueDate: '2026-07-04',
    returnDate: '',
    renewalCount: 0,
    status: 'Issued',
    fine: 0,
    librarian: 'librarian@alhidaya.edu'
  },
  {
    transactionId: 'TX002',
    bookId: 'B002',
    bookTitle: 'The Sealed Nectar (Ar-Raheeq Al-Makhtum)',
    memberId: 'M002',
    memberName: 'Tariq ibn Ziyad',
    issueDate: '2026-06-10',
    dueDate: '2026-06-24', // Overdue as of July 2, 2026
    returnDate: '',
    renewalCount: 0,
    status: 'Overdue',
    fine: 8, // 8 days overdue (June 24 to July 2 = 8 days), assuming $1 per day
    librarian: 'librarian@alhidaya.edu'
  },
  {
    transactionId: 'TX003',
    bookId: 'B004',
    bookTitle: 'Al-Muqaddimah',
    memberId: 'M003',
    memberName: 'Fatima al-Yashrutia',
    issueDate: '2026-06-15',
    dueDate: '2026-06-29',
    returnDate: '',
    renewalCount: 1, // Renewed once
    status: 'Overdue',
    fine: 3, // 3 days overdue
    librarian: 'librarian@alhidaya.edu'
  },
  {
    transactionId: 'TX004',
    bookId: 'B005',
    bookTitle: 'Purification of the Heart',
    memberId: 'M001',
    memberName: 'Aisha Al-Fihri',
    issueDate: '2026-06-01',
    dueDate: '2026-06-15',
    returnDate: '2026-06-14',
    renewalCount: 0,
    status: 'Returned',
    fine: 0,
    librarian: 'librarian@alhidaya.edu'
  }
];

const INITIAL_LOGS: ActivityLog[] = [
  {
    timestamp: '2026-07-01T09:00:00-07:00',
    action: 'Database Initialization',
    user: 'System Admin',
    details: 'Initial database import completed with 5 core books and 4 members.'
  },
  {
    timestamp: '2026-07-02T10:30:00-07:00',
    action: 'Book Issue',
    user: 'librarian@alhidaya.edu',
    details: 'Issued "Riyad as-Salihin" (B001) to Aisha Al-Fihri (M001).'
  }
];

const DEFAULT_SETTINGS: LibrarySettings = {
  loanPeriodDays: 14,
  maxRenewals: 2,
  finePerDay: 1.0,
  maxBooksAllowed: 3,
  libraryName: 'Al Hidaya Islamic Academy Library',
  libraryLogoUrl: ''
};

// INITIALIZE LOCAL STORAGE IF EMPTY
const initializeLocalStorage = () => {
  if (!localStorage.getItem('alhidaya_books')) {
    localStorage.setItem('alhidaya_books', JSON.stringify(INITIAL_BOOKS));
  }
  if (!localStorage.getItem('alhidaya_members')) {
    localStorage.setItem('alhidaya_members', JSON.stringify(INITIAL_MEMBERS));
  }
  if (!localStorage.getItem('alhidaya_issues')) {
    localStorage.setItem('alhidaya_issues', JSON.stringify(INITIAL_ISSUES));
  }
  if (!localStorage.getItem('alhidaya_logs')) {
    localStorage.setItem('alhidaya_logs', JSON.stringify(INITIAL_LOGS));
  }
  if (!localStorage.getItem('alhidaya_settings')) {
    localStorage.setItem('alhidaya_settings', JSON.stringify(DEFAULT_SETTINGS));
  }
};

initializeLocalStorage();

// HELPER: CALCULATE FINE BASED ON SETTINGS
export const calculateOverdueFine = (dueDateStr: string, returnDateStr: string | null, finePerDay: number): number => {
  const due = new Date(dueDateStr);
  const end = returnDateStr ? new Date(returnDateStr) : new Date(); // default to current local date
  
  // Strip hours
  due.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  if (end.getTime() <= due.getTime()) {
    return 0;
  }

  const diffTime = Math.abs(end.getTime() - due.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays * finePerDay;
};

// GOOGLE SHEETS API IMPLEMENTATION
async function googleAPIRequest(url: string, token: string, options: RequestInit = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Google API Error: ${response.status} - ${errorText}`);
    throw new Error(`Google Sheets API Error: ${response.statusText}. Please verify permissions or try signing in again.`);
  }

  return response.json();
}

// 1. GET SPREADSHEET ID (FIND OR CREATE)
export async function getOrCreateSpreadsheetId(token: string): Promise<string> {
  if (cachedSpreadsheetId) return cachedSpreadsheetId;

  try {
    // Search for existing file named "Al Hidaya Library Database"
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(DATABASE_NAME)}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false&fields=files(id,name)`;
    const searchResult = await googleAPIRequest(searchUrl, token);

    if (searchResult.files && searchResult.files.length > 0) {
      const spreadsheetId = searchResult.files[0].id;
      cachedSpreadsheetId = spreadsheetId;
      await ensureRequiredSheetsExist(token, spreadsheetId);
      return spreadsheetId;
    }

    // Create a new Spreadsheet with all required sheets at once
    const createUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
    const body = {
      properties: {
        title: DATABASE_NAME
      },
      sheets: [
        { properties: { title: 'Books' } },
        { properties: { title: 'Members' } },
        { properties: { title: 'Issue Register' } },
        { properties: { title: 'Activity Log' } },
        { properties: { title: 'Settings' } }
      ]
    };

    const spreadsheet = await googleAPIRequest(createUrl, token, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    const newSpreadsheetId = spreadsheet.spreadsheetId;
    cachedSpreadsheetId = newSpreadsheetId;

    // Build the sheetIdMap
    sheetIdMap = {};
    if (spreadsheet.sheets) {
      spreadsheet.sheets.forEach((s: any) => {
        sheetIdMap[s.properties.title] = s.properties.sheetId;
      });
    }

    // Initialize Headers
    await initializeSheetHeaders(token, newSpreadsheetId);

    return newSpreadsheetId;
  } catch (error) {
    console.error('getOrCreateSpreadsheetId Error:', error);
    throw error;
  }
}

// Ensure all required sheets exist in the spreadsheet and initialize headers if missing
async function ensureRequiredSheetsExist(token: string, spreadsheetId: string) {
  await fetchSheetIdMetadata(token, spreadsheetId);
  const requiredSheets = ['Books', 'Members', 'Issue Register', 'Activity Log', 'Settings'];
  const missingSheets = requiredSheets.filter(title => sheetIdMap[title] === undefined);

  if (missingSheets.length > 0) {
    console.log('Adding missing sheets:', missingSheets);
    const requests = missingSheets.map(title => ({
      addSheet: {
        properties: { title }
      }
    }));

    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
    await googleAPIRequest(updateUrl, token, {
      method: 'POST',
      body: JSON.stringify({ requests })
    });

    await fetchSheetIdMetadata(token, spreadsheetId);

    const headerData: any[] = [];
    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;

    if (missingSheets.includes('Books')) {
      headerData.push({
        range: 'Books!A1:N1',
        values: [[
          'Book ID', 'Accession Number', 'ISBN', 'Book Title', 'Author', 'Publisher',
          'Category', 'Language', 'Shelf', 'Edition', 'Year', 'Total Copies', 'Available Copies', 'Status'
        ]]
      }, {
        range: 'Books!A2:N6',
        values: INITIAL_BOOKS.map(b => [
          b.id, b.accessionNumber, b.isbn, b.title, b.author, b.publisher, b.category, b.language, b.shelf, b.edition, b.year, b.totalCopies, b.availableCopies, b.status
        ])
      });
    }

    if (missingSheets.includes('Members')) {
      headerData.push({
        range: 'Members!A1:H1',
        values: [[
          'Member ID', 'User Name', 'Class', 'Roll Number', 'Phone', 'Email', 'Address', 'Membership Status'
        ]]
      }, {
        range: 'Members!A2:H5',
        values: INITIAL_MEMBERS.map(m => [
          m.id, m.name, m.classLevel, m.rollNumber, m.phone, m.email, m.address, m.status
        ])
      });
    }

    if (missingSheets.includes('Issue Register')) {
      headerData.push({
        range: 'Issue Register!A1:L1',
        values: [[
          'Transaction ID', 'Book ID', 'Book Title', 'Member ID', 'User Name', 'Issue Date', 'Due Date', 'Return Date', 'Renewal Count', 'Status', 'Fine', 'Librarian'
        ]]
      }, {
        range: 'Issue Register!A2:L5',
        values: INITIAL_ISSUES.map(i => [
          i.transactionId, i.bookId, i.bookTitle, i.memberId, i.memberName, i.issueDate, i.dueDate, i.returnDate, i.renewalCount, i.status, i.fine, i.librarian
        ])
      });
    }

    if (missingSheets.includes('Activity Log')) {
      headerData.push({
        range: 'Activity Log!A1:D1',
        values: [[
          'Date & Time', 'Action', 'User', 'Details'
        ]]
      }, {
        range: 'Activity Log!A2:D3',
        values: INITIAL_LOGS.map(l => [
          l.timestamp, l.action, l.user, l.details
        ])
      });
    }

    if (missingSheets.includes('Settings')) {
      headerData.push(
        {
          range: 'Settings!A1:F1',
          values: [[
            'Loan Period Days', 'Max Renewals', 'Fine Per Day', 'Library Name', 'Library Logo Url', 'Max Books Allowed'
          ]]
        },
        {
          range: 'Settings!A2:F2',
          values: [[
            14, 2, 1.0, 'Al Hidaya Islamic Academy Library', '', 3
          ]]
        }
      );
    }

    if (headerData.length > 0) {
      await googleAPIRequest(batchUrl, token, {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'RAW',
          data: headerData
        })
      });
    }
  }
}

// Fetch Sheet IDs to map Sheet name -> Sheet numeric ID
async function fetchSheetIdMetadata(token: string, spreadsheetId: string) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(sheetId,title))`;
  const metadata = await googleAPIRequest(url, token);
  sheetIdMap = {};
  if (metadata.sheets) {
    metadata.sheets.forEach((s: any) => {
      sheetIdMap[s.properties.title] = s.properties.sheetId;
    });
  }
}

// Initialize Headers for newly created sheets
async function initializeSheetHeaders(token: string, spreadsheetId: string) {
  const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;

  const data = [
    {
      range: 'Books!A1:N1',
      values: [[
        'Book ID', 'Accession Number', 'ISBN', 'Book Title', 'Author', 'Publisher',
        'Category', 'Language', 'Shelf', 'Edition', 'Year', 'Total Copies', 'Available Copies', 'Status'
      ]]
    },
    {
      range: 'Members!A1:H1',
      values: [[
        'Member ID', 'User Name', 'Class', 'Roll Number', 'Phone', 'Email', 'Address', 'Membership Status'
      ]]
    },
    {
      range: 'Issue Register!A1:L1',
      values: [[
        'Transaction ID', 'Book ID', 'Book Title', 'Member ID', 'User Name', 'Issue Date', 'Due Date', 'Return Date', 'Renewal Count', 'Status', 'Fine', 'Librarian'
      ]]
    },
    {
      range: 'Activity Log!A1:D1',
      values: [[
        'Date & Time', 'Action', 'User', 'Details'
      ]]
    },
    {
      range: 'Settings!A1:F1',
      values: [[
        'Loan Period Days', 'Max Renewals', 'Fine Per Day', 'Library Name', 'Library Logo Url', 'Max Books Allowed'
      ]]
    },
    {
      range: 'Settings!A2:F2',
      values: [[
        14, 2, 1.0, 'Al Hidaya Islamic Academy Library', '', 3
      ]]
    }
  ];

  // Populate basic sample data if starting fresh
  const sampleBooks = INITIAL_BOOKS.map(b => [
    b.id, b.accessionNumber, b.isbn, b.title, b.author, b.publisher, b.category, b.language, b.shelf, b.edition, b.year, b.totalCopies, b.availableCopies, b.status
  ]);
  const sampleMembers = INITIAL_MEMBERS.map(m => [
    m.id, m.name, m.classLevel, m.rollNumber, m.phone, m.email, m.address, m.status
  ]);
  const sampleIssues = INITIAL_ISSUES.map(i => [
    i.transactionId, i.bookId, i.bookTitle, i.memberId, i.memberName, i.issueDate, i.dueDate, i.returnDate, i.renewalCount, i.status, i.fine, i.librarian
  ]);
  const sampleLogs = INITIAL_LOGS.map(l => [
    l.timestamp, l.action, l.user, l.details
  ]);

  data.push(
    { range: 'Books!A2:N6', values: sampleBooks },
    { range: 'Members!A2:H5', values: sampleMembers },
    { range: 'Issue Register!A2:L5', values: sampleIssues },
    { range: 'Activity Log!A2:D3', values: sampleLogs }
  );

  await googleAPIRequest(batchUrl, token, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: data
    })
  });
}

// SERVICE LAYER UNIFYING SANDBOX (LOCAL STORAGE) AND GOOGLE SHEETS GOOGLE WORKSPACE API
export const LibraryService = {
  // BOOKS OPERATIONS
  async getBooks(token?: string | null): Promise<Book[]> {
    if (!token) {
      // Sandbox Mode
      const data = localStorage.getItem('alhidaya_books');
      return data ? JSON.parse(data) : [];
    }

    try {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      const response = await googleAPIRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Books!A:N`,
        token
      );

      if (!response.values || response.values.length <= 1) return [];

      // Row 0 has headers, skip it
      return response.values.slice(1).map((row: any) => ({
        id: row[0] || '',
        accessionNumber: row[1] || '',
        isbn: row[2] || '',
        title: row[3] || '',
        author: row[4] || '',
        publisher: row[5] || '',
        category: row[6] || '',
        language: row[7] || '',
        shelf: row[8] || '',
        edition: row[9] || '',
        year: row[10] || '',
        totalCopies: parseInt(row[11]) || 0,
        availableCopies: parseInt(row[12]) || 0,
        status: (row[13] as Book['status']) || 'Active',
      }));
    } catch (e) {
      console.error('Failed to fetch from Google Sheets, using LocalStorage fallback.', e);
      const data = localStorage.getItem('alhidaya_books');
      return data ? JSON.parse(data) : [];
    }
  },

  async addBook(book: Book, token?: string | null, userName?: string): Promise<Book> {
    if (!token) {
      // Sandbox Mode
      const books = await this.getBooks(null);
      books.push(book);
      localStorage.setItem('alhidaya_books', JSON.stringify(books));
      await this.logActivity('Book Added', userName || 'Guest Librarian', `Added book "${book.title}" (ID: ${book.id})`);
      return book;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Books!A:N:append?valueInputOption=RAW`;
    const row = [
      book.id, book.accessionNumber, book.isbn, book.title, book.author, book.publisher,
      book.category, book.language, book.shelf, book.edition, book.year, book.totalCopies, book.availableCopies, book.status
    ];

    await googleAPIRequest(appendUrl, token, {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    });

    await this.logActivity('Book Added', userName || 'Google Librarian', `Added book "${book.title}" (ID: ${book.id})`, token);
    return book;
  },

  async updateBook(book: Book, token?: string | null, userName?: string): Promise<Book> {
    if (!token) {
      // Sandbox Mode
      const books = await this.getBooks(null);
      const index = books.findIndex(b => b.id === book.id);
      if (index !== -1) {
        books[index] = book;
        localStorage.setItem('alhidaya_books', JSON.stringify(books));
        await this.logActivity('Book Updated', userName || 'Guest Librarian', `Updated details for book "${book.title}" (ID: ${book.id})`);
      }
      return book;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    // Find Row Index First
    const books = await this.getBooks(token);
    const index = books.findIndex(b => b.id === book.id);
    if (index === -1) throw new Error('Book not found in database');

    const rowIndex = index + 2; // +1 for headers (0-indexed offset), +1 for 1-based sheet row index
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Books!A${rowIndex}:N${rowIndex}?valueInputOption=RAW`;
    const row = [
      book.id, book.accessionNumber, book.isbn, book.title, book.author, book.publisher,
      book.category, book.language, book.shelf, book.edition, book.year, book.totalCopies, book.availableCopies, book.status
    ];

    await googleAPIRequest(updateUrl, token, {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    });

    await this.logActivity('Book Updated', userName || 'Google Librarian', `Updated details for book "${book.title}" (ID: ${book.id})`, token);
    return book;
  },

  async deleteBook(bookId: string, token?: string | null, userName?: string): Promise<boolean> {
    const books = await this.getBooks(token);
    const book = books.find(b => b.id === bookId);
    if (!book) return false;

    if (!token) {
      // Sandbox Mode
      const updatedBooks = books.filter(b => b.id !== bookId);
      localStorage.setItem('alhidaya_books', JSON.stringify(updatedBooks));
      await this.logActivity('Book Deleted', userName || 'Guest Librarian', `Deleted book "${book.title}" (ID: ${bookId})`);
      return true;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const index = books.findIndex(b => b.id === bookId);
    if (index === -1) return false;

    const rowIndex = index + 1; // 0-based index of row inside sheet (excluding header, row index is index + 1)
    const sheetId = sheetIdMap['Books'];

    if (sheetId === undefined) {
      await fetchSheetIdMetadata(token, spreadsheetId);
    }

    const actualSheetId = sheetIdMap['Books'];
    const deleteUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
    const body = {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: actualSheetId,
              dimension: 'ROWS',
              startIndex: rowIndex + 1, // StartIndex is 0-indexed inclusive, header is index 0. So Row index offset is +1
              endIndex: rowIndex + 2
            }
          }
        }
      ]
    };

    await googleAPIRequest(deleteUrl, token, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    await this.logActivity('Book Deleted', userName || 'Google Librarian', `Deleted book "${book.title}" (ID: ${bookId})`, token);
    return true;
  },

  // MEMBERS OPERATIONS
  async getMembers(token?: string | null): Promise<Member[]> {
    if (!token) {
      // Sandbox Mode
      const data = localStorage.getItem('alhidaya_members');
      return data ? JSON.parse(data) : [];
    }

    try {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      const response = await googleAPIRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Members!A:H`,
        token
      );

      if (!response.values || response.values.length <= 1) return [];

      return response.values.slice(1).map((row: any) => ({
        id: row[0] || '',
        name: row[1] || '',
        classLevel: row[2] || '',
        rollNumber: row[3] || '',
        phone: row[4] || '',
        email: row[5] || '',
        address: row[6] || '',
        status: (row[7] as Member['status']) || 'Active',
      }));
    } catch (e) {
      console.error('Failed to fetch members from Sheets, using localStorage fallback.', e);
      const data = localStorage.getItem('alhidaya_members');
      return data ? JSON.parse(data) : [];
    }
  },

  async addMember(member: Member, token?: string | null, userName?: string): Promise<Member> {
    if (!token) {
      // Sandbox Mode
      const members = await this.getMembers(null);
      members.push(member);
      localStorage.setItem('alhidaya_members', JSON.stringify(members));
      await this.logActivity('Member Added', userName || 'Guest Librarian', `Added member "${member.name}" (ID: ${member.id})`);
      return member;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Members!A:H:append?valueInputOption=RAW`;
    const row = [
      member.id, member.name, member.classLevel, member.rollNumber, member.phone, member.email, member.address, member.status
    ];

    await googleAPIRequest(appendUrl, token, {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    });

    await this.logActivity('Member Added', userName || 'Google Librarian', `Added member "${member.name}" (ID: ${member.id})`, token);
    return member;
  },

  async updateMember(member: Member, token?: string | null, userName?: string): Promise<Member> {
    if (!token) {
      // Sandbox Mode
      const members = await this.getMembers(null);
      const index = members.findIndex(m => m.id === member.id);
      if (index !== -1) {
        members[index] = member;
        localStorage.setItem('alhidaya_members', JSON.stringify(members));
        await this.logActivity('Member Updated', userName || 'Guest Librarian', `Updated details for member "${member.name}" (ID: ${member.id})`);
      }
      return member;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const members = await this.getMembers(token);
    const index = members.findIndex(m => m.id === member.id);
    if (index === -1) throw new Error('Member not found');

    const rowIndex = index + 2;
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Members!A${rowIndex}:H${rowIndex}?valueInputOption=RAW`;
    const row = [
      member.id, member.name, member.classLevel, member.rollNumber, member.phone, member.email, member.address, member.status
    ];

    await googleAPIRequest(updateUrl, token, {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    });

    await this.logActivity('Member Updated', userName || 'Google Librarian', `Updated details for member "${member.name}" (ID: ${member.id})`, token);
    return member;
  },

  async deleteMember(memberId: string, token?: string | null, userName?: string): Promise<boolean> {
    const members = await this.getMembers(token);
    const member = members.find(m => m.id === memberId);
    if (!member) return false;

    if (!token) {
      // Sandbox Mode
      const updatedMembers = members.filter(m => m.id !== memberId);
      localStorage.setItem('alhidaya_members', JSON.stringify(updatedMembers));
      await this.logActivity('Member Deleted', userName || 'Guest Librarian', `Deleted member "${member.name}" (ID: ${memberId})`);
      return true;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const index = members.findIndex(m => m.id === memberId);
    if (index === -1) return false;

    const rowIndex = index + 1;
    const sheetId = sheetIdMap['Members'];

    if (sheetId === undefined) {
      await fetchSheetIdMetadata(token, spreadsheetId);
    }

    const actualSheetId = sheetIdMap['Members'];
    const deleteUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
    const body = {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: actualSheetId,
              dimension: 'ROWS',
              startIndex: rowIndex + 1,
              endIndex: rowIndex + 2
            }
          }
        }
      ]
    };

    await googleAPIRequest(deleteUrl, token, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    await this.logActivity('Member Deleted', userName || 'Google Librarian', `Deleted member "${member.name}" (ID: ${memberId})`, token);
    return true;
  },

  // ISSUE REGISTER (CHECKOUT / CHECKIN / RENEW)
  async getIssues(token?: string | null): Promise<IssueRecord[]> {
    if (!token) {
      // Sandbox Mode
      const data = localStorage.getItem('alhidaya_issues');
      const settings = await this.getSettings(null);
      const issues: IssueRecord[] = data ? JSON.parse(data) : [];
      
      // Dynamic fine & overdue updates for active checkouts
      return issues.map(issue => {
        if (issue.status !== 'Returned') {
          const fine = calculateOverdueFine(issue.dueDate, null, settings.finePerDay);
          const isOverdue = new Date(issue.dueDate).getTime() < new Date().getTime();
          return {
            ...issue,
            fine,
            status: isOverdue ? 'Overdue' : 'Issued'
          };
        }
        return issue;
      });
    }

    try {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      const settings = await this.getSettings(token);
      const response = await googleAPIRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Issue Register!A:L`,
        token
      );

      if (!response.values || response.values.length <= 1) return [];

      return response.values.slice(1).map((row: any) => {
        const status = (row[9] || 'Issued') as IssueRecord['status'];
        const dueDate = row[6] || '';
        const returnDate = row[7] || '';
        
        let fine = parseFloat(row[10]) || 0;
        let finalStatus = status;

        if (status !== 'Returned') {
          fine = calculateOverdueFine(dueDate, null, settings.finePerDay);
          const isOverdue = new Date(dueDate).getTime() < new Date().getTime();
          finalStatus = isOverdue ? 'Overdue' : 'Issued';
        }

        return {
          transactionId: row[0] || '',
          bookId: row[1] || '',
          bookTitle: row[2] || '',
          memberId: row[3] || '',
          memberName: row[4] || '',
          issueDate: row[5] || '',
          dueDate: dueDate,
          returnDate: returnDate,
          renewalCount: parseInt(row[8]) || 0,
          status: finalStatus,
          fine: fine,
          librarian: row[11] || '',
        };
      });
    } catch (e) {
      console.error('Failed to fetch issues from sheets, using localStorage.', e);
      const data = localStorage.getItem('alhidaya_issues');
      return data ? JSON.parse(data) : [];
    }
  },

  // CHECKOUT (ISSUE BOOK)
  async issueBook(bookId: string, memberId: string, librarianName: string, token?: string | null): Promise<IssueRecord> {
    const books = await this.getBooks(token);
    const members = await this.getMembers(token);
    const issues = await this.getIssues(token);

    const book = books.find(b => b.id === bookId);
    const member = members.find(m => m.id === memberId);

    if (!book) throw new Error('Book not found');
    if (!member) throw new Error('Member not found');
    if (member.status !== 'Active') throw new Error('This member is not in Active status');
    if (book.availableCopies <= 0) throw new Error('No copies of this book are currently available');

    // Duplicate check: Member cannot have the exact same book active right now
    const activeIssue = issues.find(i => i.bookId === bookId && i.memberId === memberId && i.status !== 'Returned');
    if (activeIssue) throw new Error('This member already has an active borrow of this book');

    const settings = await this.getSettings(token);
    const todayStr = new Date().toISOString().split('T')[0];
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + settings.loanPeriodDays);
    const dueDateStr = dueDate.toISOString().split('T')[0];

    const transactionId = 'TX' + Math.floor(100000 + Math.random() * 900000);

    const newIssue: IssueRecord = {
      transactionId,
      bookId,
      bookTitle: book.title,
      memberId,
      memberName: member.name,
      issueDate: todayStr,
      dueDate: dueDateStr,
      returnDate: '',
      renewalCount: 0,
      status: 'Issued',
      fine: 0,
      librarian: librarianName
    };

    // Save
    if (!token) {
      // Sandbox Mode
      issues.push(newIssue);
      localStorage.setItem('alhidaya_issues', JSON.stringify(issues));

      // Decrement copies
      book.availableCopies -= 1;
      localStorage.setItem('alhidaya_books', JSON.stringify(books));

      await this.logActivity(
        'Book Checked Out',
        librarianName,
        `Issued "${book.title}" (ID: ${book.id}) to ${member.name} (ID: ${member.id}). Due: ${dueDateStr}`
      );
    } else {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);

      // Append Issue record
      const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Issue Register!A:L:append?valueInputOption=RAW`;
      const row = [
        newIssue.transactionId, newIssue.bookId, newIssue.bookTitle, newIssue.memberId, newIssue.memberName,
        newIssue.issueDate, newIssue.dueDate, newIssue.returnDate, newIssue.renewalCount, newIssue.status, newIssue.fine, newIssue.librarian
      ];
      await googleAPIRequest(appendUrl, token, {
        method: 'POST',
        body: JSON.stringify({ values: [row] }),
      });

      // Update Book Available Copies
      const bookIndex = books.findIndex(b => b.id === bookId);
      const updatedBook = { ...book, availableCopies: book.availableCopies - 1 };
      const bookRowIndex = bookIndex + 2;
      const bookUpdateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Books!A${bookRowIndex}:N${bookRowIndex}?valueInputOption=RAW`;
      const bookRow = [
        updatedBook.id, updatedBook.accessionNumber, updatedBook.isbn, updatedBook.title, updatedBook.author, updatedBook.publisher,
        updatedBook.category, updatedBook.language, updatedBook.shelf, updatedBook.edition, updatedBook.year, updatedBook.totalCopies, updatedBook.availableCopies, updatedBook.status
      ];
      await googleAPIRequest(bookUpdateUrl, token, {
        method: 'PUT',
        body: JSON.stringify({ values: [bookRow] }),
      });

      await this.logActivity(
        'Book Checked Out',
        librarianName,
        `Issued "${book.title}" (ID: ${book.id}) to ${member.name} (ID: ${member.id}). Due: ${dueDateStr}`,
        token
      );
    }

    return newIssue;
  },

  // CHECK-IN (RETURN BOOK)
  async returnBook(transactionId: string, librarianName: string, token?: string | null): Promise<IssueRecord> {
    const issues = await this.getIssues(token);
    const index = issues.findIndex(i => i.transactionId === transactionId);
    if (index === -1) throw new Error('Transaction not found');

    const issue = issues[index];
    if (issue.status === 'Returned') throw new Error('Book is already marked as returned');

    const settings = await this.getSettings(token);
    const todayStr = new Date().toISOString().split('T')[0];
    const fine = calculateOverdueFine(issue.dueDate, todayStr, settings.finePerDay);

    const updatedIssue: IssueRecord = {
      ...issue,
      returnDate: todayStr,
      status: 'Returned',
      fine: fine,
      librarian: librarianName
    };

    const books = await this.getBooks(token);
    const bookIndex = books.findIndex(b => b.id === issue.bookId);

    if (bookIndex !== -1) {
      books[bookIndex].availableCopies = Math.min(books[bookIndex].totalCopies, books[bookIndex].availableCopies + 1);
    }

    if (!token) {
      // Sandbox Mode
      issues[index] = updatedIssue;
      localStorage.setItem('alhidaya_issues', JSON.stringify(issues));

      if (bookIndex !== -1) {
        localStorage.setItem('alhidaya_books', JSON.stringify(books));
      }

      await this.logActivity(
        'Book Checked In',
        librarianName,
        `Returned "${issue.bookTitle}" from member ${issue.memberName}. Fine: $${fine.toFixed(2)}`
      );
    } else {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);

      // Update Issue row
      const issueRowIndex = index + 2;
      const issueUpdateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Issue Register!A${issueRowIndex}:L${issueRowIndex}?valueInputOption=RAW`;
      const issueRow = [
        updatedIssue.transactionId, updatedIssue.bookId, updatedIssue.bookTitle, updatedIssue.memberId, updatedIssue.memberName,
        updatedIssue.issueDate, updatedIssue.dueDate, updatedIssue.returnDate, updatedIssue.renewalCount, updatedIssue.status, updatedIssue.fine, updatedIssue.librarian
      ];
      await googleAPIRequest(issueUpdateUrl, token, {
        method: 'PUT',
        body: JSON.stringify({ values: [issueRow] }),
      });

      // Update Book copies
      if (bookIndex !== -1) {
        const book = books[bookIndex];
        const updatedBookRowIndex = bookIndex + 2;
        const bookUpdateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Books!A${updatedBookRowIndex}:N${updatedBookRowIndex}?valueInputOption=RAW`;
        const bookRow = [
          book.id, book.accessionNumber, book.isbn, book.title, book.author, book.publisher,
          book.category, book.language, book.shelf, book.edition, book.year, book.totalCopies, book.availableCopies, book.status
        ];
        await googleAPIRequest(bookUpdateUrl, token, {
          method: 'PUT',
          body: JSON.stringify({ values: [bookRow] }),
        });
      }

      await this.logActivity(
        'Book Checked In',
        librarianName,
        `Returned "${issue.bookTitle}" from member ${issue.memberName}. Fine: $${fine.toFixed(2)}`,
        token
      );
    }

    return updatedIssue;
  },

  // RENEW BOOK
  async renewBook(transactionId: string, librarianName: string, token?: string | null): Promise<IssueRecord> {
    const issues = await this.getIssues(token);
    const index = issues.findIndex(i => i.transactionId === transactionId);
    if (index === -1) throw new Error('Transaction not found');

    const issue = issues[index];
    if (issue.status === 'Returned') throw new Error('Cannot renew a returned book');

    const settings = await this.getSettings(token);
    if (issue.renewalCount >= settings.maxRenewals) {
      throw new Error(`Maximum renewals limit reached (${settings.maxRenewals} renewals allowed)`);
    }

    // Extend due date by 14 days (or loanPeriodDays)
    const currentDueDate = new Date(issue.dueDate);
    currentDueDate.setDate(currentDueDate.getDate() + settings.loanPeriodDays);
    const newDueDateStr = currentDueDate.toISOString().split('T')[0];

    const updatedIssue: IssueRecord = {
      ...issue,
      dueDate: newDueDateStr,
      renewalCount: issue.renewalCount + 1,
      librarian: librarianName
    };

    if (!token) {
      // Sandbox Mode
      issues[index] = updatedIssue;
      localStorage.setItem('alhidaya_issues', JSON.stringify(issues));

      await this.logActivity(
        'Book Renewed',
        librarianName,
        `Renewed "${issue.bookTitle}" for member ${issue.memberName}. New Due Date: ${newDueDateStr}`
      );
    } else {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);

      const issueRowIndex = index + 2;
      const issueUpdateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Issue Register!A${issueRowIndex}:L${issueRowIndex}?valueInputOption=RAW`;
      const issueRow = [
        updatedIssue.transactionId, updatedIssue.bookId, updatedIssue.bookTitle, updatedIssue.memberId, updatedIssue.memberName,
        updatedIssue.issueDate, updatedIssue.dueDate, updatedIssue.returnDate, updatedIssue.renewalCount, updatedIssue.status, updatedIssue.fine, updatedIssue.librarian
      ];
      await googleAPIRequest(issueUpdateUrl, token, {
        method: 'PUT',
        body: JSON.stringify({ values: [issueRow] }),
      });

      await this.logActivity(
        'Book Renewed',
        librarianName,
        `Renewed "${issue.bookTitle}" for member ${issue.memberName}. New Due Date: ${newDueDateStr}`,
        token
      );
    }

    return updatedIssue;
  },

  // SETTINGS OPERATIONS
  async getSettings(token?: string | null): Promise<LibrarySettings> {
    if (!token) {
      const data = localStorage.getItem('alhidaya_settings');
      return data ? JSON.parse(data) : DEFAULT_SETTINGS;
    }

    try {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      const response = await googleAPIRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Settings!A:F`,
        token
      );

      if (!response.values || response.values.length <= 1) return DEFAULT_SETTINGS;

      const row = response.values[1];
      return {
        loanPeriodDays: parseInt(row[0]) || 14,
        maxRenewals: parseInt(row[1]) || 2,
        finePerDay: parseFloat(row[2]) || 1.0,
        libraryName: row[3] || 'Al Hidaya Islamic Academy Library',
        libraryLogoUrl: row[4] || '',
        maxBooksAllowed: parseInt(row[5]) || 3,
      };
    } catch (e) {
      console.error('Failed to fetch settings from Sheets, using localStorage.', e);
      const data = localStorage.getItem('alhidaya_settings');
      return data ? JSON.parse(data) : DEFAULT_SETTINGS;
    }
  },

  async updateSettings(settings: LibrarySettings, token?: string | null, userName?: string): Promise<LibrarySettings> {
    if (!token) {
      localStorage.setItem('alhidaya_settings', JSON.stringify(settings));
      await this.logActivity('Settings Updated', userName || 'Guest Librarian', 'Updated global library policies & loan terms.');
      return settings;
    }

    const spreadsheetId = await getOrCreateSpreadsheetId(token);
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Settings!A2:F2?valueInputOption=RAW`;
    const row = [
      settings.loanPeriodDays, settings.maxRenewals, settings.finePerDay, settings.libraryName, settings.libraryLogoUrl, settings.maxBooksAllowed
    ];

    await googleAPIRequest(updateUrl, token, {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    });

    await this.logActivity('Settings Updated', userName || 'Google Librarian', 'Updated global library policies & loan terms.', token);
    return settings;
  },

  // ACTIVITY LOGS
  async getActivityLogs(token?: string | null): Promise<ActivityLog[]> {
    if (!token) {
      const data = localStorage.getItem('alhidaya_logs');
      const logs = data ? JSON.parse(data) : [];
      return logs.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }

    try {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      const response = await googleAPIRequest(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Activity Log!A:D`,
        token
      );

      if (!response.values || response.values.length <= 1) return [];

      const logs = response.values.slice(1).map((row: any) => ({
        timestamp: row[0] || '',
        action: row[1] || '',
        user: row[2] || '',
        details: row[3] || '',
      }));

      return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (e) {
      console.error('Failed to fetch activity logs, using fallback.', e);
      const data = localStorage.getItem('alhidaya_logs');
      return data ? JSON.parse(data) : [];
    }
  },

  async logActivity(action: string, user: string, details: string, token?: string | null): Promise<void> {
    const timestamp = new Date().toISOString();
    const log: ActivityLog = { timestamp, action, user, details };

    if (!token) {
      const logs = localStorage.getItem('alhidaya_logs');
      const parsed = logs ? JSON.parse(logs) : [];
      parsed.push(log);
      localStorage.setItem('alhidaya_logs', JSON.stringify(parsed));
    } else {
      try {
        const spreadsheetId = await getOrCreateSpreadsheetId(token);
        const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Activity Log!A:D:append?valueInputOption=RAW`;
        const row = [log.timestamp, log.action, log.user, log.details];
        await googleAPIRequest(appendUrl, token, {
          method: 'POST',
          body: JSON.stringify({ values: [row] }),
        });
      } catch (err) {
        console.error('Failed to log activity to Google Sheets', err);
      }
    }
  },

  // DASHBOARD CALCULATIONS
  async getDashboardStats(token?: string | null): Promise<LibraryDashboardStats> {
    const books = await this.getBooks(token);
    const members = await this.getMembers(token);
    const issues = await this.getIssues(token);

    const totalBooks = books.reduce((sum, b) => sum + b.totalCopies, 0);
    const availableBooks = books.reduce((sum, b) => sum + b.availableCopies, 0);
    const activeIssues = issues.filter(i => i.status !== 'Returned');
    const issuedBooks = activeIssues.length;
    const overdueBooks = activeIssues.filter(i => i.status === 'Overdue').length;
    const totalMembers = members.length;

    return {
      totalBooks,
      availableBooks,
      issuedBooks,
      overdueBooks,
      totalMembers,
    };
  },

  // RESET DATABASE
  async resetDatabase(token?: string | null): Promise<void> {
    if (!token) {
      localStorage.removeItem('alhidaya_books');
      localStorage.removeItem('alhidaya_members');
      localStorage.removeItem('alhidaya_issues');
      localStorage.removeItem('alhidaya_logs');
      localStorage.removeItem('alhidaya_settings');
      initializeLocalStorage();
    } else {
      const spreadsheetId = await getOrCreateSpreadsheetId(token);
      await initializeSheetHeaders(token, spreadsheetId);
    }
  }
};
