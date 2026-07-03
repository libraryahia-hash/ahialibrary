/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Book {
  id: string; // Book ID
  accessionNumber: string; // Accession Number
  isbn: string; // ISBN
  title: string; // Book Title
  author: string; // Author
  publisher: string; // Publisher
  category: string; // Category
  language: string; // Language
  shelf: string; // Shelf
  edition: string; // Edition
  year: string; // Year
  totalCopies: number; // Total Copies
  availableCopies: number; // Available Copies
  status: 'Active' | 'Displaced' | 'Lost' | 'Damaged'; // Status
  coverUrl?: string; // Cover Image URL (can store in Drive or external)
}

export interface Member {
  id: string; // Member ID
  name: string; // User Name
  classLevel: string; // Class
  rollNumber: string; // Roll Number
  phone: string; // Phone
  email: string; // Email
  address: string; // Address
  status: 'Active' | 'Suspended' | 'Inactive'; // Membership Status
}

export interface IssueRecord {
  transactionId: string; // Transaction ID
  bookId: string; // Book ID
  bookTitle: string; // Book Title
  memberId: string; // Member ID
  memberName: string; // User Name
  issueDate: string; // Issue Date
  dueDate: string; // Due Date
  returnDate: string; // Return Date (empty or date string)
  renewalCount: number; // Renewal Count
  status: 'Issued' | 'Returned' | 'Overdue'; // Status
  fine: number; // Fine
  librarian: string; // Librarian Email or Name
}

export interface ActivityLog {
  timestamp: string; // Date & Time
  action: string; // Action
  user: string; // User/Librarian
  details: string; // Details
}

export interface LibrarySettings {
  loanPeriodDays: number; // Default 14 days
  maxRenewals: number; // Default 2
  finePerDay: number; // Default 1.0 (currency or unit)
  maxBooksAllowed: number; // Max books checked out per student
  libraryName: string; // "Al Hidaya Islamic Academy Library"
  libraryLogoUrl: string; // Custom logo URL or empty
}

export interface LibraryDashboardStats {
  totalBooks: number;
  availableBooks: number;
  issuedBooks: number;
  overdueBooks: number;
  totalMembers: number;
}
