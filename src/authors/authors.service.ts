import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateAuthorDto } from './dto/create-author.dto.js';
import { UpdateAuthorDto } from './dto/update-author.dto.js';
import { Author } from './entities/author.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';

@Injectable()
export class AuthorsService {
  constructor(
    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
  ) {}

  async create(createAuthorDto: CreateAuthorDto) {
    const author = this.authorRepository.create(createAuthorDto);
    if (!author) {
      throw new BadRequestException('Falha ao criar autor.');
    }
    return await this.authorRepository.save(author);
  }

  async findAll(paginationQueryDto: PaginationQueryDto) {
    const { page, limit } = paginationQueryDto;
    const [authors, total] = await this.authorRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: authors,
      meta: {
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const author = await this.authorRepository.findOneBy({ id });
    if (!author) {
      throw new NotFoundException('Autor não encontrado');
    }
    return author;
  }

  async update(id: string, updateAuthorDto: UpdateAuthorDto) {
    const author = await this.authorRepository.preload({
      id,
      ...updateAuthorDto,
    });

    if (!author) {
      throw new NotFoundException('Autor não encontrado');
    }

    return this.authorRepository.save(author);
  }

  async remove(id: string) {
    const author = await this.findOne(id);
    await this.authorRepository.delete(id);

    return { message: `O autor ${author.name} foi removido com suceeso.` };
  }
}
