import { assertProductionConfig, cfg, DEV_JWT_SECRET, productionWarnings } from './configuration';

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

describe('chế độ demo', () => {
  const saved = { NODE_ENV: process.env.NODE_ENV, DEMO_MODE: process.env.DEMO_MODE };
  afterEach(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it('production mặc định TẮT demo; dev mặc định bật; ghi rõ DEMO_MODE thì theo giá trị đó', () => {
    delete process.env.DEMO_MODE;
    process.env.NODE_ENV = 'production';
    expect(cfg().demoMode).toBe(false);
    process.env.NODE_ENV = 'development';
    expect(cfg().demoMode).toBe(true);
    process.env.NODE_ENV = 'production';
    process.env.DEMO_MODE = 'true';
    expect(cfg().demoMode).toBe(true);
  });

  it('production: cảnh báo khi bật demo hoặc chưa có SMTP', () => {
    expect(productionWarnings({ NODE_ENV: 'development', DEMO_MODE: 'true' })).toEqual([]);
    const w = productionWarnings({ NODE_ENV: 'production', DEMO_MODE: 'true' });
    expect(w.join(' ')).toMatch(/DEMO_MODE=true/);
    expect(w.join(' ')).toMatch(/SMTP/);
    expect(productionWarnings({ NODE_ENV: 'production', MAIL_TRANSPORT: 'smtp', SMTP_HOST: 'smtp.example.com' })).toEqual([]);
  });
});
