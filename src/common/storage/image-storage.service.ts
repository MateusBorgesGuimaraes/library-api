import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileTypeFromBuffer } from 'file-type';

export const UPLOADS_PUBLIC_PREFIX = '/uploads';
export type UploadFolder = 'covers' | 'events' | 'posts';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class ImageStorageService {
  readonly rootDir: string;

  constructor(config: ConfigService) {
    this.rootDir = resolve(
      process.cwd(),
      config.get<string>('UPLOADS_DIR') ?? 'dev-images',
    );
  }

  async save(file: Express.Multer.File, folder: UploadFolder): Promise<string> {
    const type = await fileTypeFromBuffer(file.buffer);
    const ext = type ? ALLOWED_TYPES[type.mime] : undefined;

    if (!ext) {
      throw new BadRequestException('Formato inválido. Use JPG, PNG ou WebP.');
    }

    const dir = join(this.rootDir, folder);
    await mkdir(dir, { recursive: true });

    const filename = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, filename), file.buffer);

    return `${UPLOADS_PUBLIC_PREFIX}/${folder}/${filename}`;
  }

  async remove(publicPath: string | null | undefined): Promise<void> {
    if (!publicPath?.startsWith(`${UPLOADS_PUBLIC_PREFIX}/`)) return;

    const target = resolve(
      this.rootDir,
      publicPath.slice(UPLOADS_PUBLIC_PREFIX.length + 1),
    );
    if (!target.startsWith(this.rootDir + sep)) return;

    await unlink(target).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err;
    });
  }
}
