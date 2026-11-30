import { Link } from 'react-router-dom';
import { MapPin, MonitorSmartphone, CalendarClock } from 'lucide-react';
import { Avatar, Badge } from './ui';
import { Card } from './ui/card';
import { money, shortDay, time } from '../utils/format';
import { TEACHING_MODE } from '../utils/labels';

/**
 * Thẻ gia sư dạng lưới (dùng ở trang chủ). Đầu thẻ là một mẩu giấy ô ly,
 * avatar "dán" lên trang vở, điểm bút đỏ ở góc như cô giáo chấm bài.
 * Cả thẻ bấm được để mở hồ sơ.
 */
export function TutorCard({ t }) {
  const extra = t.subjects.length - 2;
  return (
    <Card className="group relative gap-0 overflow-hidden rounded-[var(--radius-md)] py-0 shadow-none transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(27,35,51,0.35)]">
      <div aria-hidden className="oly-paper h-20 border-b border-line" />
      {/* Điểm bút đỏ chấm ở góc trang vở */}
      {t.ratingCount > 0 && t.ratingAvg ? (
        <div
          className="absolute right-4 top-4 grid size-12 rotate-[-8deg] place-items-center rounded-full border-2 border-redpen bg-surface/85 font-[family-name:var(--font-hand)] text-[22px] leading-none text-redpen"
          aria-label={`Điểm đánh giá ${t.ratingAvg} trên 5, ${t.ratingCount} đánh giá`}
        >
          {Number(t.ratingAvg).toFixed(1)}
        </div>
      ) : (
        <span className="absolute right-4 top-5 rotate-[-4deg] rounded bg-surface/85 px-1.5 font-[family-name:var(--font-hand)] text-lg text-violet">
          Gia sư mới
        </span>
      )}

      <div className="-mt-9 flex flex-1 flex-col px-5 pb-5">
        <Avatar name={t.fullName} url={t.avatarUrl} size={64} className="ring-4 ring-surface" />
        <h3 className="mt-3 text-[17px] font-semibold leading-snug">
          <Link to={`/tutors/${t.id}`} className="after:absolute after:inset-0 group-hover:text-violet">
            {t.fullName}
          </Link>
        </h3>
        <p className="mt-0.5 line-clamp-2 min-h-[2lh] text-sm text-ink-soft">{t.headline}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {t.subjects.slice(0, 2).map((s) => (
            <Badge key={s.id} tone="violet">
              {s.name}
            </Badge>
          ))}
          {extra > 0 && <Badge>+{extra}</Badge>}
        </div>

        <div className="mt-3 mb-4 flex flex-col gap-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" /> {t.city}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MonitorSmartphone className="size-3.5 shrink-0" /> {TEACHING_MODE[t.teachingMode]}
          </span>
          {t.nextSlotAt && (
            <span className="inline-flex items-center gap-1.5 text-ok">
              <CalendarClock className="size-3.5 shrink-0" /> Trống {shortDay(t.nextSlotAt)}, {time(t.nextSlotAt)}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-3.5">
          <div className="whitespace-nowrap">
            <span className="tabular text-lg font-bold">{money(t.hourlyRate)}</span>
            <span className="text-sm text-muted"> /giờ</span>
          </div>
          {t.ratingCount > 0 && <span className="text-xs whitespace-nowrap text-muted">{t.ratingCount} đánh giá</span>}
        </div>
      </div>
    </Card>
  );
}
