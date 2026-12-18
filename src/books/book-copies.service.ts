import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from './entities/book.entity.js';
import { BookCopy, BookCopyStatus } from './entities/book-copy.entity.js';
import { CreateBookCopyDto } from './dto/create-book-copy.dto.js';
import { UpdateBookCopyDto } from './dto/update-book-copy.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';

const IN_USE_STATUSES = [BookCopyStatus.RESERVED, BookCopyStatus.LOANED];

@Injectable()
export class BookCopiesService {
  constructor(
    @InjectRepository(BookCopy)
    private readonly copyRepository: Repository<BookCopy>,
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
  ) {}

  async onModuleInit() {
    await this.copyRepository.query(
      `CREATE SEQUENCE IF NOT EXISTS book_copy_inventory_seq START 1`,
    );
  }

  async findAllByBook(bookId: string, paginationQueryDto: PaginationQueryDto) {
    await this.ensureBookExists(bookId);

    const { page, limit } = paginationQueryDto;
    const [copies, total] = await this.copyRepository.findAndCount({
      where: { book: { id: bookId } },
      order: { inventoryCode: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: copies,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const copy = await this.copyRepository.findOne({
      where: { id },
      relations: { book: true },
    });
    if (!copy) {
      throw new NotFoundException('Exemplar não encontrado');
    }
    return copy;
  }

  async create(bookId: string, createBookCopyDto: CreateBookCopyDto) {
    const book = await this.ensureBookExists(bookId);
    const { quantity } = createBookCopyDto;

    const copies: BookCopy[] = [];
    for (let i = 0; i < quantity; i++) {
      copies.push(
        this.copyRepository.create({
          inventoryCode: await this.nextInventoryCode(),
          book,
        }),
      );
    }

    return this.copyRepository.save(copies);
  }

  async update(id: string, updateBookCopyDto: UpdateBookCopyDto) {
    const copy = await this.findOne(id);

    if (
      updateBookCopyDto.status !== undefined &&
      IN_USE_STATUSES.includes(copy.status)
    ) {
      throw new ConflictException(
        'O status de um exemplar reservado ou emprestado não pode ser alterado manualmente.',
      );
    }

    Object.assign(copy, updateBookCopyDto);
    return this.copyRepository.save(copy);
  }

  async remove(id: string) {
    const copy = await this.findOne(id);

    if (IN_USE_STATUSES.includes(copy.status)) {
      throw new ConflictException(
        'Não é possível excluir um exemplar reservado ou emprestado.',
      );
    }

    await this.copyRepository.delete(id);
    return {
      message: `O exemplar ${copy.inventoryCode} foi removido com sucesso.`,
    };
  }

  private async ensureBookExists(bookId: string) {
    const book = await this.bookRepository.findOneBy({ id: bookId });
    if (!book) {
      throw new NotFoundException('Livro não encontrado');
    }
    return book;
  }

  private async nextInventoryCode(): Promise<string> {
    const [{ nextval }] = await this.copyRepository.query<
      { nextval: string }[]
    >(`SELECT nextval('book_copy_inventory_seq') AS nextval`);
    return `LIV-${nextval.padStart(6, '0')}`;
  }
}
