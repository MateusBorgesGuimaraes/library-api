import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { FindPostsDto, PostSortBy } from './dto/find-posts.dto.js';
import { Post, PostStatus } from './entities/post.entity.js';
import { PostCategory } from './entities/post-category.entity.js';
import { User } from '../users/entities/user.entity.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';
import { slugify } from '../common/utils/slugify.js';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(PostCategory)
    private readonly categoryRepository: Repository<PostCategory>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly imageStorage: ImageStorageService,
  ) {}

  async create(authorId: string, createPostDto: CreatePostDto) {
    const { categoryIds, ...data } = createPostDto;

    const post = this.postRepository.create({
      ...data,
      slug: await this.generateUniqueSlug(data.title),
      author: await this.findUser(authorId),
      categories: categoryIds ? await this.findCategories(categoryIds) : [],
    });

    return this.postRepository.save(post);
  }

  async findAll(findPostsDto: FindPostsDto) {
    return this.list(findPostsDto, PostStatus.PUBLISHED);
  }

  async findAllManage(findPostsDto: FindPostsDto) {
    return this.list(findPostsDto, findPostsDto.status);
  }

  private async list(findPostsDto: FindPostsDto, status?: PostStatus) {
    const { limit, page, categoryId, search, sortBy } = findPostsDto;

    const query = this.postRepository
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.categories', 'category');

    if (status) {
      query.andWhere('post.status = :status', { status });
    }

    if (categoryId) {
      query.innerJoin(
        'post.categories',
        'filterCategory',
        'filterCategory.id = :categoryId',
        { categoryId },
      );
    }

    if (search) {
      query.andWhere('post.title ILIKE :search', { search: `%${search}%` });
    }

    query
      .orderBy(
        sortBy === PostSortBy.CREATED_AT ? 'post.createdAt' : 'post.title',
        sortBy === PostSortBy.CREATED_AT ? 'DESC' : 'ASC',
      )
      .skip((page - 1) * limit)
      .take(limit);

    const [posts, total] = await query.getManyAndCount();

    return {
      data: posts,
      meta: { total, page, limit, lastPage: Math.ceil(total / limit) },
    };
  }

  async findPublished(id: string) {
    const post = await this.postRepository.findOne({
      where: { id, status: PostStatus.PUBLISHED },
      relations: { author: true, categories: true },
    });
    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }
    return post;
  }

  async findOne(id: string) {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: { author: true, categories: true },
    });
    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }
    return post;
  }

  async update(id: string, updatePostDto: UpdatePostDto) {
    const { categoryIds, ...data } = updatePostDto;

    const current = await this.postRepository.findOne({
      where: { id },
      select: { id: true, title: true },
    });
    if (!current) {
      throw new NotFoundException('Post não encontrado');
    }

    const post = await this.postRepository.preload({ id, ...data });
    if (!post) {
      throw new NotFoundException('Post não encontrado');
    }

    if (data.title && data.title !== current.title) {
      post.slug = await this.generateUniqueSlug(data.title, id);
    }

    if (categoryIds) post.categories = await this.findCategories(categoryIds);

    return this.postRepository.save(post);
  }

  async publish(id: string) {
    const post = await this.findOne(id);

    if (post.status === PostStatus.PUBLISHED) {
      throw new ConflictException('O post já está publicado.');
    }

    post.status = PostStatus.PUBLISHED;
    post.publishedAt = new Date();

    return this.postRepository.save(post);
  }

  async remove(id: string) {
    const post = await this.findOne(id);

    await this.postRepository.delete(id);
    await this.imageStorage.remove(post.coverImageUrl);

    return { message: `O post ${post.title} foi removido com sucesso.` };
  }

  async setCover(id: string, file: Express.Multer.File) {
    const post = await this.findOne(id);
    const previousCover = post.coverImageUrl;

    const newCover = await this.imageStorage.save(file, 'posts');
    post.coverImageUrl = newCover;

    try {
      await this.postRepository.save(post);
    } catch (error) {
      await this.imageStorage.remove(newCover);
      throw error;
    }

    await this.imageStorage.remove(previousCover);
    return { coverImageUrl: newCover };
  }

  async removeCover(id: string) {
    const post = await this.findOne(id);
    const previousCover = post.coverImageUrl;

    post.coverImageUrl = null;
    await this.postRepository.save(post);
    await this.imageStorage.remove(previousCover);

    return { message: 'Capa removida com sucesso.' };
  }

  private async findCategories(ids: string[]) {
    const categories = await this.categoryRepository.findBy({ id: In(ids) });
    if (categories.length !== new Set(ids).size) {
      throw new BadRequestException(
        'Uma ou mais categorias não foram encontradas.',
      );
    }
    return categories;
  }

  private async findUser(id: string) {
    const author = await this.userRepository.findOneBy({ id });
    if (!author) {
      throw new BadRequestException('Autor não encontrado.');
    }
    return author;
  }

  private async generateUniqueSlug(title: string, excludeId?: string) {
    const base = slugify(title);
    let slug = base;
    let suffix = 1;

    while (
      await this.postRepository.existsBy({
        slug,
        ...(excludeId && { id: Not(excludeId) }),
      })
    ) {
      slug = `${base}-${++suffix}`;
    }
    return slug;
  }
}
