import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { UpdateDateColumn } from 'typeorm/browser';
import { CreateDateColumn } from 'typeorm/browser';
import { OneToMany } from 'typeorm/browser';
import { Reservation } from '../../reservations/entities/reservation.entity.js';
import { EventRegistration } from '../../events/entities/event-registration.entity.js';
import { Post } from '../../posts/entities/post.entity.js';

export enum UserRole {
  USER = 'user',
  EDITOR = 'editor',
  ADMIN = 'admin',
}

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ unique: true, length: 180 })
  email: string;

  @Column({ select: false })
  password: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  @OneToMany(() => Reservation, (reservation) => reservation.user)
  reservations: Reservation[];

  @OneToMany(() => Post, (post) => post.author)
  posts: Post[];

  @OneToMany(() => EventRegistration, (registration) => registration.user)
  eventRegistrations: EventRegistration[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
