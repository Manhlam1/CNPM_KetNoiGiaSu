import { unlink } from 'fs/promises';
import { basename, dirname, extname, join } from 'path';
import sharp from 'sharp';
import { badRequest } from './app.exception';

/** Kích thước ảnh đại diện lưu trên máy chủ (vuông). Giao diện hiển thị tối đa 168px nên 320px đủ nét trên màn hình retina. */
export const AVATAR_SIZE = 320;

/**
 * Chuẩn hóa ảnh đại diện vừa upload: xoay đúng chiều theo EXIF, cắt vuông giữa ảnh,
 * thu về AVATAR_SIZE px, lưu WebP, xóa metadata (vị trí GPS...) và xóa file gốc.
 * Ảnh 4-5MB từ điện thoại thường còn 15-30KB.
 * @returns tên file mới (đuôi .webp) trong cùng thư mục
 */
export async function optimizeAvatar(filePath: string): Promise<string> {
  const outName = `${basename(filePath, extname(filePath))}.webp`;
  const outPath = join(dirname(filePath), outName);
  try {
    await sharp(filePath, { animated: false })
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover', position: 'attention', withoutEnlargement: false })
      .webp({ quality: 82, effort: 4 })
      .toFile(outPath);
  } catch {
    await unlink(filePath).catch(() => undefined);
    throw badRequest('INVALID_FILE', 'Không đọc được file ảnh, hãy thử ảnh khác');
  }
  if (outPath !== filePath) await unlink(filePath).catch(() => undefined);
  return outName;
}
