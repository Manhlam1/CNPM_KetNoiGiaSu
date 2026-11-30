import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { vi } from 'date-fns/locale';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Button as UIButton } from './ui/button';
import { cn } from '@/lib/utils';

// Ngày trong app được lưu dạng chuỗi "YYYY-MM-DD" (theo giờ Việt Nam).
// Calendar làm việc với Date, nên đổi qua lại ở giữa trưa để không lệch ngày vì múi giờ.
const toDate = (key) => (key ? new Date(`${key}T12:00:00`) : undefined);
const toKey = (d) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');
const pretty = (key, compact) =>
  key
    ? new Intl.DateTimeFormat(
        'vi-VN',
        compact ? { day: '2-digit', month: '2-digit' } : { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' },
      ).format(toDate(key))
    : '';

/**
 * Ô chọn ngày (thay cho <input type="date">): bấm vào hiện lịch tháng tiếng Việt.
 *   <DatePicker value="2026-12-01" onChange={(key) => …} min="2026-11-30" />
 * - min / max: chuỗi "YYYY-MM-DD", ngày ngoài khoảng bị mờ đi
 * - compact: chỉ hiện ngày/tháng (dùng ở thanh công cụ chật)
 * - isAvailable(key): nếu truyền, chỉ những ngày trả true mới chọn được (và được tô đậm)
 */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  isAvailable,
  compact,
  placeholder = 'Chọn ngày',
  className,
  required,
  'aria-label': ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const disabled = [];
  if (min) disabled.push({ before: toDate(min) });
  if (max) disabled.push({ after: toDate(max) });
  if (isAvailable) disabled.push((d) => !isAvailable(toKey(d)));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <UIButton
          id={id}
          type="button"
          variant="outline"
          aria-label={ariaLabel}
          aria-required={required || undefined}
          className={cn('w-full justify-start bg-surface font-normal', !value && 'text-muted', className)}
        >
          <CalendarDays className="size-4 text-muted" aria-hidden />
          {value ? pretty(value, compact) : placeholder}
        </UIButton>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={vi}
          weekStartsOn={1}
          selected={toDate(value)}
          defaultMonth={toDate(value || min)}
          disabled={disabled}
          modifiers={isAvailable ? { available: (d) => isAvailable(toKey(d)) } : undefined}
          modifiersClassNames={{ available: 'font-semibold text-violet' }}
          onSelect={(d) => {
            onChange(toKey(d));
            setOpen(false);
          }}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}

export { toKey as dateKeyOf };
