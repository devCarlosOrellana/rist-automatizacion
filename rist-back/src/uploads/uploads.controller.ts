import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  Get,
  Param,
  Res,
  Logger,
} from '@nestjs/common';
import {
  FileInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Response } from 'express';
import { existsSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

const UPLOADS_DIR = join(process.cwd(), 'uploads');

// Tipos permitidos
const ALLOWED_MIME: Record<string, string[]> = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  audio: ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/aac'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

const ALL_ALLOWED = [
  ...ALLOWED_MIME.image,
  ...ALLOWED_MIME.audio,
  ...ALLOWED_MIME.video,
];

// Límites de tamaño (en bytes)
const MAX_SIZE: Record<string, number> = {
  image: 10 * 1024 * 1024,   // 10 MB
  audio: 16 * 1024 * 1024,   // 16 MB
  video: 50 * 1024 * 1024,   // 50 MB
};

function getMediaType(mime: string): string {
  if (ALLOWED_MIME.image.includes(mime)) return 'image';
  if (ALLOWED_MIME.audio.includes(mime)) return 'audio';
  if (ALLOWED_MIME.video.includes(mime)) return 'video';
  return 'unknown';
}

const storageConfig = diskStorage({
  destination: (_req: any, file, cb) => {
    const tenantId = _req.user?.tenantId || 'general';
    const mediaType = getMediaType(file.mimetype);
    const dir = join(UPLOADS_DIR, tenantId, mediaType);

    // Crear directorio si no existe
    const { mkdirSync } = require('fs');
    mkdirSync(dir, { recursive: true });

    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${uuid()}${extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req: any, file: any, cb: any) => {
  if (ALL_ALLOWED.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}. Permitidos: imágenes (jpg, png, webp), audio (mp3, ogg, wav), video (mp4, webm)`,
      ),
      false,
    );
  }
};

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  private readonly logger = new Logger('Uploads');

  // ─── Subir un archivo ──────────────────────────────────
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: storageConfig,
      fileFilter,
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
    }),
  )
  uploadOne(
    @CurrentUser('tenantId') tenantId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }

    const mediaType = getMediaType(file.mimetype);
    const maxSize = MAX_SIZE[mediaType] || MAX_SIZE.image;

    if (file.size > maxSize) {
      // Eliminar archivo que excede el tamaño
      const { unlinkSync } = require('fs');
      try { unlinkSync(file.path); } catch { }
      throw new BadRequestException(
        `Archivo demasiado grande. Máximo ${Math.round(maxSize / 1024 / 1024)}MB para ${mediaType}`,
      );
    }

    const url = `/uploads/${tenantId}/${mediaType}/${file.filename}`;

    this.logger.log(
      `✅ ${mediaType} subido: ${file.originalname} (${(file.size / 1024).toFixed(1)}KB) → ${url}`,
    );

    return {
      url,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      mediaType,
    };
  }

  // ─── Subir múltiples archivos ──────────────────────────
  @Post('batch')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { files: { type: 'array', items: { type: 'string', format: 'binary' } } },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      storage: storageConfig,
      fileFilter,
      limits: { fileSize: 50 * 1024 * 1024 },
    }),
  )
  uploadMultiple(
    @CurrentUser('tenantId') tenantId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No se recibieron archivos');
    }

    this.logger.log(`📦 Batch upload: ${files.length} archivos`);

    return files.map((file) => {
      const mediaType = getMediaType(file.mimetype);
      const url = `/uploads/${tenantId}/${mediaType}/${file.filename}`;
      return {
        url,
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        mediaType,
      };
    });
  }

  // ─── Servir archivos estáticos ─────────────────────────
  @Get(':tenantId/:type/:filename')
  serveFile(
    @Param('tenantId') tenantId: string,
    @Param('type') type: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    // Sanitizar para evitar path traversal
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeType = type.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '');

    const filePath = join(UPLOADS_DIR, safeTenant, safeType, safeFilename);

    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'Archivo no encontrado' });
    }

    // Cache de 7 días para archivos estáticos
    res.setHeader('Cache-Control', 'public, max-age=604800');
    return res.sendFile(filePath);
  }
}
