import { booksRepository } from "./books.repository.js";
import { conflict, notFound } from "../lib/http-error.js";
import type { Paginated } from "../lib/http.js";
import type { Book } from "./books.types.js";
import type {
  CreateBookInput,
  ListBooksQueryInput,
  UpdateBookInput,
} from "./books.schema.js";

function compare(sort: ListBooksQueryInput["sort"]) {
  const desc = sort.startsWith("-");
  const field = (desc ? sort.slice(1) : sort) as "title" | "year";
  return (a: Book, b: Book) => {
    const result =
      field === "year" ? a.year - b.year : a.title.localeCompare(b.title);
    return desc ? -result : result;
  };
}

export const booksService = {
  async list(query: ListBooksQueryInput): Promise<Paginated<Book>> {
    const all = await booksRepository.findAll();
    const filtered = query.author
      ? all.filter((b) =>
          b.author.toLowerCase().includes(query.author!.toLowerCase()),
        )
      : all;
    const sorted = [...filtered].sort(compare(query.sort));
    const start = (query.page - 1) * query.pageSize;
    return {
      data: sorted.slice(start, start + query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      total: sorted.length,
      totalPages: Math.max(1, Math.ceil(sorted.length / query.pageSize)),
    };
  },

  async get(id: number): Promise<Book> {
    const book = await booksRepository.findById(id);
    if (!book) throw notFound("Book");
    return book;
  },

  async create(input: CreateBookInput): Promise<Book> {
    if (input.isbn && (await booksRepository.findByIsbn(input.isbn))) {
      throw conflict(`A book with ISBN ${input.isbn} already exists`);
    }
    return booksRepository.create(input);
  },

  async update(id: number, patch: UpdateBookInput): Promise<Book> {
    if (patch.isbn) {
      const existing = await booksRepository.findByIsbn(patch.isbn);
      if (existing && existing.id !== id) {
        throw conflict(`A book with ISBN ${patch.isbn} already exists`);
      }
    }
    const book = await booksRepository.update(id, patch);
    if (!book) throw notFound("Book");
    return book;
  },

  async remove(id: number): Promise<void> {
    if (!(await booksRepository.remove(id))) throw notFound("Book");
  },
};
