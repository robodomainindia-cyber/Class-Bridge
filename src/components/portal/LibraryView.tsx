import { useState, type FormEvent } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import type { LibraryBook, UserRole } from '../../data/schoolStore';
import { StatusText } from './StatusText';

interface LibraryViewProps {
  role: UserRole;
  books: LibraryBook[];
  onAddBook: (book: Omit<LibraryBook, 'id' | 'status'>) => Promise<void>;
  onToggleIssue: (book: LibraryBook, studentName: string) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
}

export function LibraryView({
  role,
  books,
  onAddBook,
  onToggleIssue,
  onDeleteBook,
}: LibraryViewProps) {
  const canManage = role === 'admin';
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Science');
  const [isbn, setIsbn] = useState('');
  const [search, setSearch] = useState('');
  const [borrowerDraft, setBorrowerDraft] = useState<Record<string, string>>({});

  const filtered = books.filter((b) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q)
    );
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;
    await onAddBook({
      title: title.trim(),
      author: author.trim(),
      category: category.trim() || 'General',
      isbn: isbn.trim() || 'N/A',
    });
    setTitle('');
    setAuthor('');
    setIsbn('');
    setShowForm(false);
  };

  const issuedCount = books.filter((b) => b.status === 'Issued').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            School Library Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {books.length} books total · {books.length - issuedCount} available · {issuedCount} currently issued
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 whitespace-nowrap cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Add Book'}
          </button>
        )}
      </div>

      {canManage && showForm && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Book title"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              placeholder="ISBN"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono-tabular focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Save Book
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-4 gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BookOpen className="h-4 w-4 text-sky-700" aria-hidden="true" />
            Catalog
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author, or category..."
            className="w-full sm:w-72 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No books found.
            </p>
          ) : (
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="px-5 py-2.5">Title & Author</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Issued To</th>
                  {canManage && <th className="px-5 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{book.title}</p>
                      <p className="text-xs text-slate-500">
                        {book.author} · ISBN {book.isbn}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{book.category}</td>
                    <td className="px-3 py-3">
                      <StatusText status={book.status} />
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {book.status === 'Issued'
                        ? `${book.issuedToName || 'Student'} · Due ${book.dueDate || '—'}`
                        : 'On shelf'}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {book.status === 'Available' ? (
                            <>
                              <input
                                type="text"
                                value={borrowerDraft[book.id] ?? ''}
                                onChange={(e) =>
                                  setBorrowerDraft((prev) => ({
                                    ...prev,
                                    [book.id]: e.target.value,
                                  }))
                                }
                                placeholder="Student name"
                                className="w-28 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs focus:border-sky-600 focus:bg-white focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={!borrowerDraft[book.id]?.trim()}
                                onClick={() =>
                                  void onToggleIssue(
                                    book,
                                    borrowerDraft[book.id]?.trim() || 'Student'
                                  )
                                }
                                className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
                              >
                                Issue
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void onToggleIssue(book, '')}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Return
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void onDeleteBook(book.id)}
                            aria-label={`Delete ${book.title}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
