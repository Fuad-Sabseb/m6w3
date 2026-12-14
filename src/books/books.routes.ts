import { Router } from "express";
import { booksController } from "./books.controller.js";
import { validateBody } from "../lib/validate.js";
import { CreateBook, UpdateBook } from "./books.schema.js";

export const booksRouter = Router();

booksRouter.get("/", booksController.list);
booksRouter.post("/", validateBody(CreateBook), booksController.create);
booksRouter.get("/:id", booksController.get);
booksRouter.patch("/:id", validateBody(UpdateBook), booksController.update);
booksRouter.delete("/:id", booksController.remove);
