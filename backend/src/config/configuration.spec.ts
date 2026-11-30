import { assertProductionConfig, DEV_JWT_SECRET } from './configuration';

describe('assertProductionConfig', () => {
  const strong = 'a'.repeat(48);

  it('không kiểm tra khi chạy dev/test', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'development' })).not.toThrow();
    expect(() => assertProductionConfig({})).not.toThrow();
  });

  it('production: thiếu, còn giá trị mẫu hoặc quá ngắn thì dừng khởi động', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production' })).toThrow(/chưa đặt JWT_SECRET/);
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: 'change-me-to-a-long-random-string' })).toThrow(/giá trị mẫu/);
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: DEV_JWT_SECRET })).toThrow(/giá trị mẫu/);
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: 'short-secret' })).toThrow(/quá ngắn/);
  });

  it('production với khóa đủ mạnh thì chạy bình thường', () => {
    expect(() => assertProductionConfig({ NODE_ENV: 'production', JWT_SECRET: strong })).not.toThrow();
  });
});
