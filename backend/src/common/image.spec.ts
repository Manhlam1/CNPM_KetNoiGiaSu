import { mkdtempSync, existsSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import sharp from 'sharp';
import { AVATAR_SIZE, optimizeAvatar } from './image';

describe('optimizeAvatar', () => {
  const dir = mkdtempSync(join(tmpdir(), 'avatar-'));

  it('cắt vuông, thu nhỏ, đổi sang webp và xóa file gốc', async () => {
    const src = join(dir, 'a.png');
    await sharp({ create: { width: 1600, height: 900, channels: 3, background: '#4a3aa6' } }).png().toFile(src);
    const name = await optimizeAvatar(src);
    expect(name).toBe('a.webp');
    expect(existsSync(src)).toBe(false);
    const meta = await sharp(join(dir, name)).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([AVATAR_SIZE, AVATAR_SIZE, 'webp']);
  });

  it('báo lỗi rõ ràng khi file không phải ảnh thật', async () => {
    const src = join(dir, 'fake.jpg');
    writeFileSync(src, 'not an image');
    await expect(optimizeAvatar(src)).rejects.toMatchObject({ message: expect.stringContaining('Không đọc được') });
    expect(existsSync(src)).toBe(false);
  });
});
