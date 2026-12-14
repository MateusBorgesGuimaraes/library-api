import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  JoinTable,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';

import { Author } from '../../authors/entities/author.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { BookCopy } from './book-copy.entity.js';

@Entity('books')
export class Book {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 180 })
  title: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  isbn: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  publisher: string | null;

  @Column({ type: 'int', nullable: true })
  publicationYear: number | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  language: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  coverImageUrl: string | null;

  @Column({ default: true })
  isActive: boolean;

  @ManyToMany(() => Author, (author) => author.books)
  @JoinTable({ name: 'book_authors' })
  authors: Relation<Author[]>;

  @ManyToMany(() => Category, (category) => category.books)
  @JoinTable({ name: 'book_categories' })
  categories: Relation<Category[]>;

  @OneToMany(() => BookCopy, (copy) => copy.book)
  copies: Relation<BookCopy[]>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
