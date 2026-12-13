import BookController from './book.controller.js';
import bookDocs from './book.docs.js';
import BookRepository from './book.repository.js';
import createBookRouter from './book.routes.js';
import { BOOK_PATH } from './book.constants.js';
import BookService from './book.service.js';

/** The book catalogue (§14.3), mounted under `API_PREFIX`. */
export default class BookModule {
  path = BOOK_PATH;

  constructor() {
    this.repository = new BookRepository();
    this.service = new BookService({ bookRepository: this.repository });
    this.controller = new BookController({ bookService: this.service });
    this.router = createBookRouter(this.controller);
    this.docs = bookDocs;
  }
}
