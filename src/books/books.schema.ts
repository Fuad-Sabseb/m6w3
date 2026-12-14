import { z } from "zod";

export const BookId = z.coerce.number().int().positive();

export const CreateBook = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "title is required" })
    .max(200, { message: "title must be at most 200 characters" }),
  author: z
    .string()
    .trim()
    .min(1, { message: "author is required" })
    .max(120, { message: "author must be at most 120 characters" }),
  year: z
    .number({ message: "year must be a number" })
    .int({ message: "year must be an integer" })
    .min(1450, { message: "year must be after the invention of the printing press" })
    .max(new Date().getFullYear() + 1, {
      message: `year must be at most ${new Date().getFullYear() + 1}`,
    }),
  isbn: z
    .string()
    .regex(/^(97[89])?\d{9}[\dX]$/, {
      message: "isbn must be a valid ISBN-10 or ISBN-13",
    })
    .optional(),
  genres: z
    .array(z.string().trim().min(1))
    .max(10, { message: "at most 10 genres allowed" })
    .default([]),
});

export type CreateBookInput = z.infer<typeof CreateBook>;

/** Every field optional — PATCH semantics */
export const UpdateBook = CreateBook.partial();
export type UpdateBookInput = z.infer<typeof UpdateBook>;

export const ListBooksQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  author: z.string().trim().min(1).optional(),
  sort: z.enum(["title", "-title", "year", "-year"]).default("title"),
});

export type ListBooksQueryInput = z.infer<typeof ListBooksQuery>;
