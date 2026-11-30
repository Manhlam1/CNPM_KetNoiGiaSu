import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import sharp from 'sharp';
import { detectFileType, verifyUploadedFile } from './upload';

const dir = mkdtempSync(join(tmpdir(), 'upload-'));
const fakeMulter = (filename: string, mimetype: string) =>
  ({ filename, path: join(dir, filename), originalname: filename, mimetype }) as Express.Multer.File;

describe('detectFileType', () => {
  it('nhận đúng ảnh và PDF theo byte đầu file', () => {
    expect(detectFileType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg');
    expect(detectFileType(Buffer.from('89504e470d0a1a0a', 'hex'))?.mime).toBe('image/png');
    expect(detectFileType(Buffer.from('GIF89a......'))?.mime).toBe('image/gif');
    expect(detectFileType(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))?.mime).toBe('image/webp');
    expect(detectFileType(Buffer.from('%PDF-1.7'))?.mime).toBe('application/pdf');
  });

  it('không nhận file khác dù đuôi là .jpg', () => {
    expect(detectFileType(Buffer.from('<html><script>alert(1)</script>'))).toBeNull();
    expect(detectFileType(Buffer.from('MZ\x90\0'))).toBeNull(); // file .exe
  });
});

describe('verifyUploadedFile', () => {
  it('file giả mạo ảnh bị xóa và báo lỗi', async () => {
    const f = fakeMulter('evil.jpg', 'image/jpeg');
    writeFileSync(f.path, '<svg onload=alert(1)>');
    await expect(verifyUploadedFile(f)).rejects.toMatchObject({ errorCode: 'INVALID_FILE' });
    expect(existsSync(f.path)).toBe(false);
  });

  it('đổi đuôi cho khớp nội dung thật và bỏ metadata EXIF', async () => {
    const f = fakeMulter('photo.pdf', 'application/pdf'); // trình duyệt khai sai: thực ra là JPEG
    await sharp({ create: { width: 40, height: 30, channels: 3, background: '#4a3aa6' } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: 'GPS-secret' } } })
      .toFile(f.path);
    expect(readFileSync(f.path).includes('GPS-secret')).toBe(true);
    await verifyUploadedFile(f, { stripMetadata: true });
    expect(f.filename).toBe('photo.jpg');
    expect(f.mimetype).toBe('image/jpeg');
    expect(readFileSync(f.path).includes('GPS-secret')).toBe(false);
  });

  it('chỉ nhận loại được phép', async () => {
    const f = fakeMulter('doc.pdf', 'application/pdf');
    writeFileSync(f.path, '%PDF-1.4\n%test');
    await expect(verifyUploadedFile(f, { allow: ['image/png'] })).rejects.toMatchObject({ errorCode: 'INVALID_FILE' });
  });
});
