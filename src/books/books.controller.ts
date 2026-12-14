import type { RequestHandler } from "express";
import { booksService } from "./books.service.js";
import { BookId, ListBooksQuery } from "./books.schema.js";
import type { CreateBookInput, UpdateBookInput } from "./books.schema.js";
import { parse } from "../lib/validate.js";

export const booksController = {
  list: (async (req, res) => {
    const query = parse(ListBooksQuery, req.query);
    res.json(await booksService.list(query));
  }) as RequestHandler,

  get: (async (req, res) => {
    const id = parse(BookId, req.params.id);
    res.json(await booksService.get(id));
  }) as RequestHandler,

  create: (async (req, res) => {
    const book = await booksService.create(req.body as CreateBookInput);
    res.status(201).location(`/api/books/${book.id}`).json(book);
  }) as RequestHandler,

  update: (async (req, res) => {
    const id = parse(BookId, req.params.id);
    res.json(await booksService.update(id, req.body as UpdateBookInput));
  }) as RequestHandler,

  remove: (async (req, res) => {
    const id = parse(BookId, req.params.id);
    await booksService.remove(id);
    res.status(204).end();
  }) as RequestHandler,
};
