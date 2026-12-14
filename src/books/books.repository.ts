import type { Book } from "./books.types.js";

type NewBook = Omit<Book, "id" | "createdAt" | "updatedAt">;

const books = new Map<number, Book>();
let nextId = 1;

export const booksRepository = {
  async findAll(): Promise<Book[]> {
    return [...books.values()];
  },

  async findById(id: number): Promise<Book | null> {
    return books.get(id) ?? null;
  },

  async findByIsbn(isbn: string): Promise<Book | null> {
    return [...books.values()].find((b) => b.isbn === isbn) ?? null;
  },

  async create(data: NewBook): Promise<Book> {
    const now = new Date().toISOString();
    const book: Book = {
      id: nextId++,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    books.set(book.id, book);
    return book;
  },

  async update(id: number, patch: Partial<NewBook>): Promise<Book | null> {
    const current = books.get(id);
    if (!current) return null;
    const next: Book = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    books.set(id, next);
    return next;
  },

  async remove(id: number): Promise<boolean> {
    return books.delete(id);
  },
};
