import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';

import { Book } from './book.entity.js';

export enum BookCopyStatus {
  AVAILABLE = 'available',
  RESERVED = 'reserved',
  LOANED = 'loaned',
  UNAVAILABLE = 'unavailable',
}

@Entity('book_copies')
export class BookCopy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 50 })
  inventoryCode: string;

  @Column({
    type: 'enum',
    enum: BookCopyStatus,
    default: BookCopyStatus.AVAILABLE,
  })
  status: BookCopyStatus;

  @ManyToOne(() => Book, (book) => book.copies, {
    onDelete: 'RESTRICT',
  })
  book: Relation<Book>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
