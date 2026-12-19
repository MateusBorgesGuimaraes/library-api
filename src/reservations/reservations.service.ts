import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  FindOptionsRelations,
  FindOptionsSelect,
  FindOptionsWhere,
  MoreThan,
  Repository,
} from 'typeorm';

import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { FindReservationsDto } from './dto/find-reservations.dto.js';
import {
  Reservation,
  ReservationStatus,
} from './entities/reservation.entity.js';
import { Book } from '../books/entities/book.entity.js';
import {
  BookCopy,
  BookCopyStatus,
} from '../books/entities/book-copy.entity.js';
import { User } from '../users/entities/user.entity.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';

const RESERVATION_TTL_HOURS = 48;
const MAX_PENDING_PER_USER = 3;

const RESERVATION_RELATIONS: FindOptionsRelations<Reservation> = {
  user: true,
  bookCopy: { book: true },
};

const RESERVATION_SELECT: FindOptionsSelect<Reservation> = {
  id: true,
  status: true,
  expiresAt: true,
  fulfilledAt: true,
  createdAt: true,
  updatedAt: true,
  user: { id: true, name: true, email: true },
  bookCopy: {
    id: true,
    inventoryCode: true,
    status: true,
    book: { id: true, title: true, coverImageUrl: true },
  },
};

export interface ReservationActor {
  userId: string;
  policies: RoutePolicies[];
}

@Injectable()
export class ReservationsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ReservationsService.name);

  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    private readonly dataSource: DataSource,
  ) {}

  async onApplicationBootstrap() {
    await this.expireOverdue();
  }

  async create({ bookId }: CreateReservationDto, userId: string) {
    const reservationId = await this.dataSource.transaction(async (manager) => {
      const user = await manager
        .createQueryBuilder(User, 'user')
        .select('user.id')
        .where('user.id = :userId', { userId })
        .setLock('pessimistic_write')
        .getOne();
      if (!user) {
        throw new NotFoundException('Usuário não encontrado');
      }

      const book = await manager.findOneBy(Book, { id: bookId });
      if (!book || !book.isActive) {
        throw new NotFoundException('Livro não encontrado');
      }

      const pendingCount = await manager.count(Reservation, {
        where: { user: { id: userId }, status: ReservationStatus.PENDING },
      });
      if (pendingCount >= MAX_PENDING_PER_USER) {
        throw new ConflictException(
          `Você já atingiu o limite de ${MAX_PENDING_PER_USER} reservas pendentes.`,
        );
      }

      const duplicates = await manager.count(Reservation, {
        where: {
          user: { id: userId },
          status: ReservationStatus.PENDING,
          bookCopy: { book: { id: bookId } },
        },
      });
      if (duplicates > 0) {
        throw new ConflictException(
          'Você já possui uma reserva pendente para este livro.',
        );
      }

      const copy = await manager
        .createQueryBuilder(BookCopy, 'copy')
        .where('copy.book = :bookId', { bookId })
        .andWhere('copy.status = :status', { status: BookCopyStatus.AVAILABLE })
        .orderBy('copy.inventoryCode', 'ASC')
        .limit(1)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getOne();
      if (!copy) {
        throw new ConflictException(
          'Não há exemplares disponíveis deste livro no momento.',
        );
      }

      copy.status = BookCopyStatus.RESERVED;
      await manager.save(copy);

      const reservation = manager.create(Reservation, {
        user: { id: userId },
        bookCopy: { id: copy.id },
        expiresAt: new Date(
          Date.now() + RESERVATION_TTL_HOURS * 60 * 60 * 1000,
        ),
      });
      await manager.save(reservation);

      return reservation.id;
    });

    return this.getById(reservationId);
  }

  async findAll(findReservationsDto: FindReservationsDto, userId?: string) {
    const { page, limit, status } = findReservationsDto;

    const where: FindOptionsWhere<Reservation> = {};
    if (status) where.status = status;
    if (userId) where.user = { id: userId };

    const [reservations, total] = await this.reservationRepository.findAndCount(
      {
        where,
        relations: RESERVATION_RELATIONS,
        select: RESERVATION_SELECT,
        order: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      },
    );

    return {
      data: reservations,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string, actor: ReservationActor) {
    const reservation = await this.getById(id);
    this.assertCanAccess(
      reservation,
      actor,
      RoutePolicies.RESERVATION_READ_OWN,
    );
    return reservation;
  }

  async cancel(id: string, actor: ReservationActor) {
    const reservation = await this.getById(id);
    this.assertCanAccess(
      reservation,
      actor,
      RoutePolicies.RESERVATION_CANCEL_OWN,
    );

    await this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Reservation,
        { id, status: ReservationStatus.PENDING },
        { status: ReservationStatus.CANCELLED },
      );
      if (!result.affected) {
        throw new ConflictException(
          'Só é possível cancelar reservas pendentes.',
        );
      }

      await manager.update(
        BookCopy,
        { id: reservation.bookCopy.id, status: BookCopyStatus.RESERVED },
        { status: BookCopyStatus.AVAILABLE },
      );
    });

    return this.getById(id);
  }

  async fulfill(id: string) {
    const reservation = await this.getById(id);

    await this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const result = await manager.update(
        Reservation,
        { id, status: ReservationStatus.PENDING, expiresAt: MoreThan(now) },
        { status: ReservationStatus.FULFILLED, fulfilledAt: now },
      );
      if (!result.affected) {
        throw new ConflictException(
          reservation.status === ReservationStatus.PENDING
            ? 'Esta reserva expirou.'
            : 'Só é possível atender reservas pendentes.',
        );
      }

      await manager.update(
        BookCopy,
        { id: reservation.bookCopy.id, status: BookCopyStatus.RESERVED },
        { status: BookCopyStatus.LOANED },
      );
    });

    return this.getById(id);
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireOverdue() {
    try {
      await this.dataSource.query(`
        WITH expired AS (
          UPDATE reservations
          SET status = 'expired', "updatedAt" = now()
          WHERE status = 'pending' AND "expiresAt" < now()
          RETURNING "bookCopyId"
        )
        UPDATE book_copies
        SET status = 'available', "updatedAt" = now()
        WHERE id IN (SELECT "bookCopyId" FROM expired)
          AND status = 'reserved'
      `);
    } catch (error) {
      this.logger.error(
        'Falha ao expirar reservas vencidas',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private async getById(id: string) {
    const reservation = await this.reservationRepository.findOne({
      where: { id },
      relations: RESERVATION_RELATIONS,
      select: RESERVATION_SELECT,
    });
    if (!reservation) {
      throw new NotFoundException('Reserva não encontrada');
    }
    return reservation;
  }

  private assertCanAccess(
    reservation: Reservation,
    actor: ReservationActor,
    ownPolicy: RoutePolicies,
  ) {
    if (actor.policies.includes(RoutePolicies.RESERVATION_MANAGE)) return;

    const isOwner = reservation.user.id === actor.userId;
    if (isOwner && actor.policies.includes(ownPolicy)) return;

    throw new ForbiddenException('Você não tem acesso a esta reserva.');
  }
}
