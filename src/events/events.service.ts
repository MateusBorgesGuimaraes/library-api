import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { FindEventsDto } from './dto/find-events.dto.js';
import { Event, EventStatus } from './entities/event.entity.js';
import {
  EventRegistration,
  RegistrationStatus,
} from './entities/event-registration.entity.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';
import { slugify } from '../common/utils/slugify.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
    @InjectRepository(EventRegistration)
    private readonly registrationRepository: Repository<EventRegistration>,
    private readonly dataSource: DataSource,
    private readonly imageStorage: ImageStorageService,
  ) {}

  async create(createEventDto: CreateEventDto) {
    const startAt = new Date(createEventDto.startAt);
    const endAt = new Date(createEventDto.endAt);
    this.assertValidPeriod(startAt, endAt);

    const event = this.eventRepository.create({
      ...createEventDto,
      startAt,
      endAt,
      slug: await this.generateUniqueSlug(createEventDto.title),
    });

    return this.eventRepository.save(event);
  }

  findAll(findEventsDto: FindEventsDto) {
    return this.list(findEventsDto, EventStatus.PUBLISHED);
  }

  findAllManage(findEventsDto: FindEventsDto) {
    return this.list(findEventsDto, findEventsDto.status);
  }

  async findPublished(id: string) {
    const event = await this.eventRepository.findOneBy({
      id,
      status: EventStatus.PUBLISHED,
    });
    if (!event) {
      throw new NotFoundException('Evento não encontrado');
    }
    return event;
  }

  async findOne(id: string) {
    const event = await this.eventRepository.findOneBy({ id });
    if (!event) {
      throw new NotFoundException('Evento não encontrado');
    }
    return event;
  }

  async update(id: string, updateEventDto: UpdateEventDto) {
    const event = await this.findOne(id);

    if (event.status === EventStatus.CANCELLED) {
      throw new ConflictException('Eventos cancelados não podem ser editados.');
    }

    const { startAt, endAt, title, capacity, ...data } = updateEventDto;

    const newStartAt = startAt ? new Date(startAt) : event.startAt;
    const newEndAt = endAt ? new Date(endAt) : event.endAt;
    this.assertValidPeriod(newStartAt, newEndAt);

    if (capacity !== undefined) {
      const confirmed = await this.countConfirmed(id);
      if (capacity < confirmed) {
        throw new ConflictException(
          `O evento já possui ${confirmed} inscrições confirmadas, a capacidade não pode ser menor que isso.`,
        );
      }
      event.capacity = capacity;
    }

    if (title !== undefined) {
      if (title !== event.title) {
        event.slug = await this.generateUniqueSlug(title, id);
      }
      event.title = title;
    }

    Object.assign(event, data, { startAt: newStartAt, endAt: newEndAt });

    return this.eventRepository.save(event);
  }

  async publish(id: string) {
    const event = await this.findOne(id);

    if (event.status !== EventStatus.DRAFT) {
      throw new ConflictException(
        'Só é possível publicar eventos em rascunho.',
      );
    }
    if (event.endAt <= new Date()) {
      throw new ConflictException(
        'Não é possível publicar um evento que já terminou.',
      );
    }

    event.status = EventStatus.PUBLISHED;
    return this.eventRepository.save(event);
  }

  async cancel(id: string) {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager.update(
        Event,
        { id, status: EventStatus.PUBLISHED },
        { status: EventStatus.CANCELLED },
      );
      if (!result.affected) {
        await this.findOne(id);
        throw new ConflictException(
          'Só é possível cancelar eventos publicados.',
        );
      }

      await manager
        .createQueryBuilder()
        .update(EventRegistration)
        .set({ status: RegistrationStatus.CANCELLED })
        .where('"eventId" = :id', { id })
        .andWhere('status = :status', { status: RegistrationStatus.CONFIRMED })
        .execute();
    });

    return this.findOne(id);
  }

  async remove(id: string) {
    const event = await this.findOne(id);

    if (
      event.status === EventStatus.PUBLISHED &&
      (await this.countConfirmed(id)) > 0
    ) {
      throw new ConflictException(
        'Cancele o evento antes de excluí-lo, pois ele possui inscrições confirmadas.',
      );
    }

    await this.eventRepository.delete(id);
    await this.imageStorage.remove(event.coverImageUrl);

    return { message: `O evento ${event.title} foi removido com sucesso.` };
  }

  async setCover(id: string, file: Express.Multer.File) {
    const event = await this.findOne(id);
    const previousCover = event.coverImageUrl;

    const newCover = await this.imageStorage.save(file, 'events');
    event.coverImageUrl = newCover;

    try {
      await this.eventRepository.save(event);
    } catch (error) {
      await this.imageStorage.remove(newCover);
      throw error;
    }

    await this.imageStorage.remove(previousCover);
    return { coverImageUrl: newCover };
  }

  async removeCover(id: string) {
    const event = await this.findOne(id);
    const previousCover = event.coverImageUrl;

    event.coverImageUrl = null;
    await this.eventRepository.save(event);
    await this.imageStorage.remove(previousCover);

    return { message: 'Capa removida com sucesso.' };
  }

  private async list(findEventsDto: FindEventsDto, status?: EventStatus) {
    const { page, limit, search, from, to } = findEventsDto;

    const query = this.eventRepository.createQueryBuilder('event');

    if (status) {
      query.andWhere('event.status = :status', { status });
    }
    if (search) {
      query.andWhere('event.title ILIKE :search', { search: `%${search}%` });
    }

    if (from) {
      query.andWhere('event.endAt >= :from', { from });
    }
    if (to) {
      query.andWhere('event.startAt <= :to', { to });
    }

    query
      .orderBy('event.startAt', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [events, total] = await query.getManyAndCount();

    return {
      data: events,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  private countConfirmed(eventId: string) {
    return this.registrationRepository.count({
      where: { event: { id: eventId }, status: RegistrationStatus.CONFIRMED },
    });
  }

  private assertValidPeriod(startAt: Date, endAt: Date) {
    if (endAt <= startAt) {
      throw new BadRequestException(
        'A data de término deve ser posterior à data de início.',
      );
    }
  }

  private async generateUniqueSlug(title: string, excludeId?: string) {
    const base = slugify(title);
    let slug = base;
    let suffix = 1;

    while (
      await this.eventRepository.existsBy({
        slug,
        ...(excludeId && { id: Not(excludeId) }),
      })
    ) {
      slug = `${base}-${++suffix}`;
    }
    return slug;
  }
}
