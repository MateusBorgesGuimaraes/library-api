import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  JoinTable,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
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

  @Column({ unique: true, nullable: true, length: 20 })
  isbn: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ nullable: true, length: 100 })
  publisher: string | null;

  @Column({ type: 'int', nullable: true })
  publicationYear: number | null;

  @Column({ nullable: true, length: 100 })
  language: string | null;

  @Column({ nullable: true, length: 500 })
  coverImageUrl: string | null;

  @Column({ default: true })
  isActive: boolean;

  @ManyToMany(() => Author, (author) => author.books)
  @JoinTable({ name: 'book_authors' })
  authors: Author[];

  @ManyToMany(() => Category, (category) => category.books)
  @JoinTable({ name: 'book_categories' })
  categories: Category[];

  @OneToMany(() => BookCopy, (copy) => copy.book)
  copies: BookCopy[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
