import { describe, expect, it } from 'vitest';
import { initials, lessonTime, money, relative, vnDateKey } from './format';

describe('format', () => {
  it('money: thêm dấu chấm hàng nghìn và chữ đ, làm tròn', () => {
    expect(money(300000)).toBe('300.000đ');
    expect(money(1499.6)).toBe('1.500đ');
    expect(money(null)).toBe('—');
  });

  it('initials: lấy chữ cái đầu của hai từ cuối (tên tiếng Việt)', () => {
    expect(initials('Nguyễn Văn An')).toBe('VA');
    expect(initials('  minh  ')).toBe('M');
    expect(initials()).toBe('');
  });

  it('vnDateKey: tính ngày theo giờ Việt Nam, không theo UTC', () => {
    // 18:00 UTC ngày 5 = 01:00 ngày 6 ở Việt Nam
    expect(vnDateKey('2026-10-05T18:00:00Z')).toBe('2026-10-06');
  });

  it('lessonTime: viết hoa chữ đầu và nối giờ bắt đầu–kết thúc', () => {
    const s = lessonTime('2026-10-06T12:00:00Z', '2026-10-06T14:00:00Z');
    expect(s).toMatch(/^Thứ Ba, 06\/10, 19:00–21:00$/);
  });

  it('relative: hiển thị thời gian tương đối', () => {
    expect(relative(new Date(Date.now() - 5 * 1000))).toBe('vừa xong');
    expect(relative(new Date(Date.now() - 3 * 60 * 1000))).toBe('3 phút trước');
    expect(relative(new Date(Date.now() - 2 * 3600 * 1000))).toBe('2 giờ trước');
  });
});
