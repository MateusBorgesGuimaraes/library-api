import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  FindOptionsRelations,
  FindOptionsSelect,
  FindOptionsWhere,
  Repository,
} from 'typeorm';
import { FindRegistrationsDto } from './dto/find-registrations.dto.js';
import { Event, EventStatus } from './entities/event.entity.js';
import {
  EventRegistration,
  RegistrationStatus,
} from './entities/event-registration.entity.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';

const REGISTRATION_RELATIONS: FindOptionsRelations<EventRegistration> = {
  user: true,
  event: true,
};

const REGISTRATION_SELECT: FindOptionsSelect<EventRegistration> = {
  id: true,
  status: true,
  createdAt: true,
  user: { id: true, name: true, email: true },
  event: {
    id: true,
    title: true,
    slug: true,
    startAt: true,
    endAt: true,
    location: true,
    status: true,
    coverImageUrl: true,
  },
};

export interface EventActor {
  userId: string;
  policies: RoutePolicies[];
}

@Injectable()
export class EventRegistrationsService {
  constructor(
    @InjectRepository(EventRegistration)
    private readonly registrationRepository: Repository<EventRegistration>,
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
    private readonly dataSource: DataSource,
  ) {}

  async register(eventId: string, userId: string) {
    const registrationId = await this.dataSource.transaction(
      async (manager) => {
        const event = await manager
          .createQueryBuilder(Event, 'event')
          .where('event.id = :eventId', { eventId })
          .setLock('pessimistic_write')
          .getOne();

        if (!event || event.status === EventStatus.DRAFT) {
          throw new NotFoundException('Evento não encontrado');
        }
        if (event.status === EventStatus.CANCELLED) {
          throw new ConflictException('Este evento foi cancelado.');
        }
        if (event.endAt <= new Date()) {
          throw new ConflictException('Este evento já terminou.');
        }

        const existing = await manager.findOne(EventRegistration, {
          where: { event: { id: eventId }, user: { id: userId } },
        });
        if (existing?.status === RegistrationStatus.CONFIRMED) {
          throw new ConflictException('Você já está inscrito neste evento.');
        }

        if (event.capacity !== null) {
          const confirmed = await manager.count(EventRegistration, {
            where: {
              event: { id: eventId },
              status: RegistrationStatus.CONFIRMED,
            },
          });
          if (confirmed >= event.capacity) {
            throw new ConflictException('Este evento está lotado.');
          }
        }

        if (existing) {
          existing.status = RegistrationStatus.CONFIRMED;
          await manager.save(existing);
          return existing.id;
        }

        const registration = manager.create(EventRegistration, {
          event: { id: eventId },
          user: { id: userId },
        });
        await manager.save(registration);
        return registration.id;
      },
    );

    return this.getById(registrationId);
  }

  async findMine(findRegistrationsDto: FindRegistrationsDto, userId: string) {
    return this.list({ user: { id: userId } }, findRegistrationsDto, 'DESC');
  }

  async findByEvent(
    eventId: string,
    findRegistrationsDto: FindRegistrationsDto,
  ) {
    if (!(await this.eventRepository.existsBy({ id: eventId }))) {
      throw new NotFoundException('Evento não encontrado');
    }
    return this.list({ event: { id: eventId } }, findRegistrationsDto, 'ASC');
  }

  async cancel(id: string, actor: EventActor) {
    const registration = await this.getById(id);
    this.assertCanCancel(registration, actor);

    const result = await this.registrationRepository.update(
      { id, status: RegistrationStatus.CONFIRMED },
      { status: RegistrationStatus.CANCELLED },
    );
    if (!result.affected) {
      throw new ConflictException('Esta inscrição já foi cancelada.');
    }

    return this.getById(id);
  }

  private async list(
    baseWhere: FindOptionsWhere<EventRegistration>,
    { page, limit, status }: FindRegistrationsDto,
    direction: 'ASC' | 'DESC',
  ) {
    const where: FindOptionsWhere<EventRegistration> = { ...baseWhere };
    if (status) where.status = status;

    const [registrations, total] =
      await this.registrationRepository.findAndCount({
        where,
        relations: REGISTRATION_RELATIONS,
        select: REGISTRATION_SELECT,
        order: { createdAt: direction },
        skip: (page - 1) * limit,
        take: limit,
      });

    return {
      data: registrations,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  private async getById(id: string) {
    const registration = await this.registrationRepository.findOne({
      where: { id },
      relations: REGISTRATION_RELATIONS,
      select: REGISTRATION_SELECT,
    });
    if (!registration) {
      throw new NotFoundException('Inscrição não encontrada');
    }
    return registration;
  }

  private assertCanCancel(registration: EventRegistration, actor: EventActor) {
    if (actor.policies.includes(RoutePolicies.EVENT_MANAGE_REGISTRATIONS)) {
      return;
    }

    const isOwner = registration.user.id === actor.userId;
    if (isOwner && actor.policies.includes(RoutePolicies.EVENT_CANCEL_OWN)) {
      return;
    }

    throw new ForbiddenException('Você não tem acesso a esta inscrição.');
  }
}
