import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const ImageUpload = (field = 'file') =>
  FileInterceptor(field, {
    limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
        return cb(
          new BadRequestException('Formato inválido. Use JPG, PNG ou WebP.'),
          false,
        );
      }
      cb(null, true);
    },
  });
