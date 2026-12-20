import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { PostCategory } from '../posts/entities/post-category.entity.js';
import { CreatePostCategoryDto } from './dto/create-post-category.dto.js';
import { UpdatePostCategoryDto } from './dto/update-post-category.dto.js';
import { slugify } from '../common/utils/slugify.js';

@Injectable()
export class PostCategoriesService {
  constructor(
    @InjectRepository(PostCategory)
    private readonly categoryRepository: Repository<PostCategory>,
  ) {}

  async create(createDto: CreatePostCategoryDto) {
    const category = this.categoryRepository.create({
      ...createDto,
      slug: slugify(createDto.name),
    });

    return this.save(category);
  }

  findAll() {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string) {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException('Categoria não encontrada');
    }
    return category;
  }

  async update(id: string, updateDto: UpdatePostCategoryDto) {
    const category = await this.categoryRepository.preload({
      id,
      ...updateDto,
    });
    if (!category) {
      throw new NotFoundException('Categoria não encontrada');
    }

    if (updateDto.name) category.slug = slugify(updateDto.name);

    return this.save(category);
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    await this.categoryRepository.delete(id);

    return {
      message: `A categoria ${category.name} foi removida com sucesso.`,
    };
  }

  private async save(category: PostCategory) {
    try {
      return await this.categoryRepository.save(category);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('Já existe uma categoria com esse nome.');
      }
      throw error;
    }
  }
}
