import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity.js';
import { Repository } from 'typeorm';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: CreateCategoryDto) {
    const slug = this.slugfy(createCategoryDto.name);
    const category = this.categoryRepository.create({
      name: createCategoryDto.name,
      slug: slug,
    });
    if (!category) {
      throw new BadRequestException('Falha ao criar categoria.');
    }
    return await this.categoryRepository.save(category);
  }

  private slugfy(text: string) {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-');
  }

  async findAll() {
    const categories = await this.categoryRepository.find();
    if (!categories || categories.length < 0) {
      throw new NotFoundException('Categorias não encontradas.');
    }

    return categories;
  }

  async findOne(id: string) {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    const data = {
      name: updateCategoryDto.name,
      slug: this.slugfy(updateCategoryDto.name as string),
    };
    const category = await this.categoryRepository.preload({
      id,
      ...data,
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada');
    }

    return this.categoryRepository.save(category);
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    await this.categoryRepository.delete(id);

    return {
      message: `A categoria de nome ${category.name} foi removida com suceeso.`,
    };
  }
}
