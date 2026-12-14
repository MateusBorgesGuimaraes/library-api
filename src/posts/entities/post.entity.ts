import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity.js';
import { PostCategory } from './post-category.entity.js';
import { type Relation } from 'typeorm';

export enum PostStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 180 })
  title: string;

  @Column({ unique: true, length: 200 })
  slug: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', nullable: true, length: 500 })
  coverImageUrl: string | null;

  @Column({
    type: 'enum',
    enum: PostStatus,
    default: PostStatus.DRAFT,
  })
  status: PostStatus;

  @Column({ type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @ManyToOne(() => User, (user) => user.posts, {
    onDelete: 'RESTRICT',
  })
  author: Relation<User>;

  @ManyToMany(() => PostCategory, (category) => category.posts)
  @JoinTable({ name: 'post_categories_relation' })
  categories: PostCategory[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
