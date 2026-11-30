import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { mkdirSync } from 'fs';
import { open, rename, unlink, writeFile } from 'fs/promises';
import { diskStorage } from 'multer';
import { basename, dirname, extname, join } from 'path';
import { Observable } from 'rxjs';
import sharp from 'sharp';
import { cfg } from '../config/configuration';
import { badRequest } from './app.exception';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

/** Cấu hình multer: lưu file vào uploads/<subdir>, chỉ nhận ảnh/PDF, tối đa 5MB */
export function uploadOptions(subdir: string) {
  return {
    storage: diskStorage({
      destination: (_req: any, _file: any, cb: any) => {
        const dir = join(process.cwd(), cfg().uploadDir, subdir);
        mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (_req: any, file: Express.Multer.File, cb: any) => {
        cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase()}`);
      },
    }),
    fileFilter: (_req: any, file: Express.Multer.File, cb: any) => {
      if (!ALLOWED.includes(file.mimetype)) return cb(badRequest('INVALID_FILE', 'Chỉ nhận ảnh (jpg, png, webp, gif) hoặc PDF'), false);
      cb(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 },
  };
}

/** Đường dẫn công khai của file đã upload */
export function publicUrl(subdir: string, filename: string) {
  return `/uploads/${subdir}/${filename}`;
}

// ============================================================
//  Kiểm tra NỘI DUNG file sau khi upload (không tin mimetype trình duyệt gửi lên):
//  đọc vài byte đầu ("magic bytes") để biết file thật là JPEG/PNG/GIF/WebP/PDF.
//  File giả (vd. .exe đổi đuôi thành .jpg, HTML chứa script) bị xóa ngay và trả lỗi.
// ============================================================
export type DetectedType = { mime: string; ext: string };

export function detectFileType(head: Buffer): DetectedType | null {
  const b = head;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: '.jpg' };
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: '.png' };
  if (b.length >= 6 && ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1'))) return { mime: 'image/gif', ext: '.gif' };
  if (b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', ext: '.webp' };
  if (b.length >= 5 && b.subarray(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: '.pdf' };
  return null;
}

async function readHead(path: string, bytes = 16): Promise<Buffer> {
  const fh = await open(path, 'r');
  try {
    const buf = Buffer.alloc(bytes);
    const { bytesRead } = await fh.read(buf, 0, bytes, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

/** Ghi lại ảnh JPEG/PNG/WebP để bỏ metadata EXIF (vị trí GPS, máy chụp...). GIF giữ nguyên để không mất ảnh động. */
async function stripImageMetadata(path: string, mime: string) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return;
  const out = await sharp(path).rotate().toBuffer(); // sharp mặc định không chép metadata sang file mới
  await writeFile(path, out);
}

/**
 * Kiểm tra một file đã lưu: đúng là ảnh/PDF thật, nằm trong danh sách cho phép.
 * Đổi đuôi file cho khớp nội dung thật và cập nhật file.filename/path/mimetype.
 * File không hợp lệ bị xóa và ném lỗi 400 INVALID_FILE.
 */
export async function verifyUploadedFile(file: Express.Multer.File, opts: { allow?: string[]; stripMetadata?: boolean } = {}) {
  const allow = opts.allow ?? ALLOWED;
  const type = await readHead(file.path).then(detectFileType, () => null);
  if (!type || !allow.includes(type.mime)) {
    await unlink(file.path).catch(() => undefined);
    throw badRequest('INVALID_FILE', `File "${file.originalname}" không phải ảnh hoặc PDF hợp lệ`);
  }
  if (extname(file.filename).toLowerCase() !== type.ext) {
    const filename = `${basename(file.filename, extname(file.filename))}${type.ext}`;
    const path = join(dirname(file.path), filename);
    await rename(file.path, path);
    Object.assign(file, { filename, path });
  }
  file.mimetype = type.mime;
  if (opts.stripMetadata) await stripImageMetadata(file.path, type.mime).catch(() => undefined);
  return file;
}

/**
 * Interceptor chạy SAU FileInterceptor/FilesInterceptor:
 *   @UseInterceptors(FileInterceptor('file', uploadOptions('x')), VerifyUploads)
 * Mọi file trong request phải qua verifyUploadedFile; một file sai thì xóa hết file của request đó.
 */
@Injectable()
export class VerifyUploads implements NestInterceptor {
  async intercept(ctx: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = ctx.switchToHttp().getRequest();
    const files: Express.Multer.File[] = [req.file, ...(Array.isArray(req.files) ? req.files : Object.values(req.files ?? {}).flat())].filter(
      Boolean,
    ) as Express.Multer.File[];
    try {
      for (const f of files) await verifyUploadedFile(f, { stripMetadata: true });
    } catch (e) {
      await Promise.all(files.map((f) => unlink(f.path).catch(() => undefined)));
      throw e;
    }
    return next.handle();
  }
}
