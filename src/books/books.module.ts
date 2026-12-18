import { Module } from '@nestjs/common';
import { BooksService } from './books.service.js';
import { BooksController } from './books.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Book } from './entities/book.entity.js';
import { BookCopy } from './entities/book-copy.entity.js';
import { Author } from '../authors/entities/author.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { StorageModule } from '../common/storage/storage.module.js';
import { BookCopiesController } from './book-copies.controller.js';
import { BookCopiesService } from './book-copies.service.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Book, BookCopy, Author, Category, StorageModule]),
  ],
  controllers: [BooksController, BookCopiesController],
  providers: [BooksService, BookCopiesService, ImageStorageService],
  exports: [BooksService, BookCopiesService],
})
export class BooksModule {}
