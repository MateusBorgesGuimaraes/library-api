import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryFailedError, Repository } from 'typeorm';
import { Book } from './entities/book.entity.js';
import { Author } from '../authors/entities/author.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { BookSortBy, FindBooksDto } from './dto/find-books.dto.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly imageStorage: ImageStorageService,
  ) {}

  async create(createBookDto: CreateBookDto) {
    const { authorIds, categoryIds, ...data } = createBookDto;

    const book = this.bookRepository.create({
      ...data,
      authors: await this.findAuthors(authorIds),
      categories: await this.findCategories(categoryIds),
    });

    return this.bookRepository.save(book);
  }

  async findAll(findBooksDto: FindBooksDto) {
    const { page, limit, search, categoryId, authorId, sortBy } = findBooksDto;

    const query = this.bookRepository
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.authors', 'author')
      .leftJoinAndSelect('book.categories', 'category')
      .where('book.isActive = true');

    if (authorId) {
      query.innerJoin(
        'book.authors',
        'filterAuthor',
        'filterAuthor.id = :authorId',
        { authorId },
      );
    }
    if (categoryId) {
      query.innerJoin(
        'book.categories',
        'filterCategory',
        'filterCategory.id = :categoryId',
        { categoryId },
      );
    }
    if (search) {
      query.andWhere('book.title ILIKE :search', { search: `%${search}%` });
    }

    query
      .orderBy(
        sortBy === BookSortBy.CREATED_AT ? 'book.createdAt' : 'book.title',
        sortBy === BookSortBy.CREATED_AT ? 'DESC' : 'ASC',
      )
      .skip((page - 1) * limit)
      .take(limit);

    const [books, total] = await query.getManyAndCount();

    return {
      data: books,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const book = await this.bookRepository.findOne({
      where: { id },
      relations: { authors: true, categories: true },
    });
    if (!book) {
      throw new NotFoundException('Livro não encontrado');
    }
    return book;
  }

  async update(id: string, updateBookDto: UpdateBookDto) {
    const { authorIds, categoryIds, ...data } = updateBookDto;

    const book = await this.bookRepository.preload({ id, ...data });
    if (!book) {
      throw new NotFoundException('Livro não encontrado');
    }

    if (authorIds) book.authors = await this.findAuthors(authorIds);
    if (categoryIds) book.categories = await this.findCategories(categoryIds);

    return this.bookRepository.save(book);
  }

  async remove(id: string) {
    const book = await this.findOne(id);

    try {
      await this.bookRepository.delete(id);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23503'
      ) {
        throw new ConflictException(
          'Não é possível excluir um livro que possui exemplares cadastrados.',
        );
      }
      throw error;
    }

    await this.imageStorage.remove(book.coverImageUrl);
    return { message: `O livro ${book.title} foi removido com sucesso.` };
  }

  async setCover(id: string, file: Express.Multer.File) {
    const book = await this.findOne(id);
    const previousCover = book.coverImageUrl;

    const newCover = await this.imageStorage.save(file, 'covers');
    book.coverImageUrl = newCover;

    try {
      await this.bookRepository.save(book);
    } catch (error) {
      await this.imageStorage.remove(newCover);
      throw error;
    }

    await this.imageStorage.remove(previousCover);
    return { coverImageUrl: newCover };
  }

  async removeCover(id: string) {
    const book = await this.findOne(id);
    const previousCover = book.coverImageUrl;

    book.coverImageUrl = null;
    await this.bookRepository.save(book);
    await this.imageStorage.remove(previousCover);

    return { message: 'Capa removida com sucesso.' };
  }

  private async findAuthors(ids: string[]) {
    const authors = await this.authorRepository.findBy({ id: In(ids) });
    if (authors.length !== new Set(ids).size) {
      throw new BadRequestException(
        'Um ou mais autores não foram encontrados.',
      );
    }
    return authors;
  }

  private async findCategories(ids: string[]) {
    const categories = await this.categoryRepository.findBy({ id: In(ids) });
    if (categories.length !== new Set(ids).size) {
      throw new BadRequestException(
        'Uma ou mais categorias não foram encontradas.',
      );
    }
    return categories;
  }
}
