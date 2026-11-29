import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MessagesSquare, CalendarCheck, BadgeCheck, ArrowRight } from 'lucide-react';
import { publicApi } from '../../api/accountApi';
import { tutorApi } from '../../api/tutorApi';
import { TutorCard } from '../../components/TutorCard';
import { Button, Field, Select } from '../../components/ui';
import { Card } from '../../components/ui/card';
import { money } from '../../utils/format';
import { useAsync } from '../../utils/useAsync';
import { useMeta } from '../../utils/useMeta';

const PRICE_CAPS = [150000, 200000, 300000, 500000];
const EXAMPLE_FEE = 300000;

/** Phiếu minh họa đường đi của tiền: đây là thứ đặc trưng nhất của TutorHub */
function EscrowSlip({ commission }) {
  const fee = Math.round((EXAMPLE_FEE * commission) / 100);
  const steps = [
    { title: `Bạn trả ${money(EXAMPLE_FEE)}`, note: 'TutorHub giữ hộ, gia sư chưa nhận' },
    { title: 'Buổi học diễn ra', note: 'Thứ Ba, 19:00–21:00' },
    { title: 'Bạn bấm “Xác nhận hoàn tất”', note: 'Có vấn đề thì mở khiếu nại, tiền được đóng băng' },
    { title: `Gia sư nhận ${money(EXAMPLE_FEE - fee)}`, note: `Đã trừ ${commission}% phí nền tảng (${money(fee)})` },
  ];
  return (
    <div className="relative mx-auto w-full max-w-sm rotate-[1.5deg] rounded-b-[var(--radius-md)] bg-surface px-6 pb-6 pt-7 shadow-[0_18px_40px_-18px_rgba(27,35,51,0.35)]">
      <div
        aria-hidden
        className="absolute inset-x-0 -top-2 h-3"
        style={{ background: 'radial-gradient(circle at 8px -2px, transparent 7px, var(--color-surface) 7.5px) 0 0 / 16px 12px repeat-x' }}
      />
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Phiếu học phí</span>
        <span className="tabular text-sm text-muted">BK-000128</span>
      </div>
      <ol className="mt-5 flex flex-col">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span aria-hidden className="absolute left-[11px] top-6 h-[calc(100%-18px)] w-px border-l border-dashed border-line" />
            )}
            <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-violet-tint text-[13px] font-semibold text-violet">
              {i + 1}
            </span>
            <div>
              <div className="font-medium">{s.title}</div>
              <div className="text-sm text-muted">{s.note}</div>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4">
        <span className="text-sm text-ink-soft">Trạng thái tiền</span>
        <span className="rotate-[-6deg] rounded border-2 border-redpen px-2 py-0.5 font-[family-name:var(--font-hand)] text-xl text-redpen">
          Đã giải ngân
        </span>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: Search, title: 'Tìm và hỏi trước', note: 'Lọc theo môn, khu vực, học phí. Nhắn tin hỏi gia sư trước khi đặt, không mất phí.' },
  { icon: CalendarCheck, title: 'Chọn giờ, thanh toán', note: 'Chọn một khung giờ trống trong lịch của gia sư. Học phí được TutorHub giữ hộ.' },
  { icon: BadgeCheck, title: 'Học xong, bạn xác nhận', note: 'Bấm "Xác nhận hoàn tất" thì gia sư mới nhận tiền. Có vấn đề thì mở khiếu nại.' },
];

/** Ba bước, đánh số bằng nét bút đỏ viết tay */
function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <h2 className="text-2xl font-bold">Học với TutorHub trong ba bước</h2>
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {STEPS.map((st, i) => {
          const Icon = st.icon;
          return (
            <li key={st.title} className="relative">
              <span aria-hidden className="font-[family-name:var(--font-hand)] text-5xl leading-none text-redpen">
                {i + 1}.
              </span>
              {i < STEPS.length - 1 && <ArrowRight aria-hidden className="absolute right-2 top-3 hidden size-6 text-line md:block" />}
              <h3 className="mt-3 flex items-center gap-2 text-lg font-semibold">
                <Icon className="size-5 text-violet" aria-hidden /> {st.title}
              </h3>
              <p className="mt-1 text-ink-soft">{st.note}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { data: meta } = useMeta();
  const { data: policies } = useAsync(() => publicApi.policies(), []);
  const { data: featured } = useAsync(() => tutorApi.search({ sort: 'rating', size: 8 }), []);
  const [form, setForm] = useState({ subjectId: '', city: '', maxPrice: '' });
  const commission = policies?.commissionPercent ?? 10;

  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams(Object.entries(form).filter(([, v]) => v));
    navigate(`/tutors?${p.toString()}`);
  };

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <h1 className="text-[38px] font-bold leading-[1.12] sm:text-[48px]">Tìm gia sư hợp với bạn. Học xong, gia sư mới nhận tiền.</h1>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">
              Lọc theo môn, khu vực và mức giá, xem hồ sơ cùng đánh giá của học viên trước. Học phí được TutorHub giữ cho tới khi bạn xác nhận buổi
              học đã diễn ra.
            </p>
            <form
              onSubmit={submit}
              className="oly-paper mt-8 grid gap-3 rounded-[var(--radius-md)] border border-line p-5 pl-16 sm:grid-cols-3 sm:items-end"
            >
              <Field label="Môn học" htmlFor="h-subject">
                <Select id="h-subject" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                  <option value="">Tất cả</option>
                  {meta?.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Thành phố" htmlFor="h-city">
                <Select id="h-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                  <option value="">Tất cả</option>
                  {meta?.cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Học phí mỗi giờ" htmlFor="h-price">
                <Select id="h-price" value={form.maxPrice} onChange={(e) => setForm({ ...form, maxPrice: e.target.value })}>
                  <option value="">Không giới hạn</option>
                  {PRICE_CAPS.map((p) => (
                    <option key={p} value={p}>
                      Tới {money(p)}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-3">
                <Button type="submit" size="md">
                  <Search className="size-4" /> Tìm gia sư
                </Button>
              </div>
            </form>
            {meta && (
              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">Hay được tìm:</span>
                {meta.subjects
                  .filter((s) => ['Toán', 'Tiếng Anh', 'IELTS', 'Vật lý', 'Lập trình Python'].includes(s.name))
                  .map((s) => (
                    <Link
                      key={s.id}
                      to={`/tutors?subjectId=${s.id}`}
                      className="rounded-full border border-line bg-surface px-3 py-1 text-ink-soft hover:border-violet hover:text-violet"
                    >
                      {s.name}
                    </Link>
                  ))}
              </div>
            )}
          </div>
          <EscrowSlip commission={commission} />
        </div>
      </section>

      {/* Dải cam kết: số liệu lấy từ cấu hình hệ thống */}
      <section className="border-b border-line bg-surface">
        <dl className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:grid-cols-3">
          {[
            [`${policies?.fullRefundHours ?? 24} giờ`, 'hủy trước giờ học được hoàn 100%'],
            [`${policies?.autoReleaseHours ?? 48} giờ`, 'để bạn khiếu nại trước khi tiền tới gia sư'],
            [`${commission}%`, 'phí nền tảng, trừ vào phần gia sư nhận'],
          ].map(([v, l]) => (
            <div key={l} className="flex items-baseline gap-3">
              <dt className="tabular shrink-0 text-2xl font-bold text-violet">{v}</dt>
              <dd className="text-ink-soft">{l}</dd>
            </div>
          ))}
        </dl>
      </section>

      {featured?.items?.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Gia sư được học viên chấm điểm cao</h2>
              <p className="mt-1 text-ink-soft">Điểm bút đỏ là điểm trung bình học viên chấm sau mỗi buổi học.</p>
            </div>
            <Link to="/tutors" className="inline-flex items-center gap-1 font-medium text-violet hover:underline">
              Xem tất cả gia sư <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.items.map((t, i) => (
              // Điện thoại chỉ hiện 4 thẻ đầu cho gọn
              <div key={t.id} className={i >= 4 ? 'hidden sm:grid' : 'grid'}>
                <TutorCard t={t} />
              </div>
            ))}
          </div>
        </section>
      )}

      <HowItWorks />

      <section id="giu-tien" className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="max-w-2xl text-2xl font-bold">Tiền học phí của bạn luôn ở một trong ba chỗ</h2>
          <p className="mt-2 max-w-2xl text-ink-soft">Bạn xem được trạng thái này trên từng buổi học, từ lúc thanh toán tới lúc gia sư nhận tiền.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="gap-0 rounded-[var(--radius-md)] border-t-4 border-t-violet p-5 shadow-none">
              <h3 className="text-lg font-semibold text-violet">TutorHub đang giữ</h3>
              <p className="mt-1 text-ink-soft">
                Từ lúc bạn thanh toán tới khi buổi học xong. Hủy trước giờ học ít nhất {policies?.fullRefundHours ?? 24} giờ thì được hoàn đủ 100%.
              </p>
            </Card>
            <Card className="gap-0 rounded-[var(--radius-md)] border-t-4 border-t-ok p-5 shadow-none">
              <h3 className="text-lg font-semibold text-ok">Đã chuyển cho gia sư</h3>
              <p className="mt-1 text-ink-soft">
                Khi bạn bấm xác nhận hoàn tất, hoặc sau {policies?.autoReleaseHours ?? 48} giờ kể từ khi buổi học kết thúc mà bạn không khiếu nại. Gia
                sư nhận học phí trừ {commission}% phí nền tảng.
              </p>
            </Card>
            <Card className="gap-0 rounded-[var(--radius-md)] border-t-4 border-t-redpen p-5 shadow-none">
              <h3 className="text-lg font-semibold text-redpen">Đóng băng hoặc hoàn lại cho bạn</h3>
              <p className="mt-1 text-ink-soft">
                Buổi học có vấn đề, bạn mở khiếu nại trong {policies?.autoReleaseHours ?? 48} giờ. Tiền bị đóng băng, quản trị viên xem tin nhắn và
                bằng chứng rồi quyết định giải ngân hay hoàn tiền.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Lời mời gia sư: một trang vở ô ly lớn */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="oly-paper grid items-center gap-6 rounded-[var(--radius-md)] border border-line px-6 py-10 pl-16 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-[family-name:var(--font-hand)] text-3xl leading-tight text-ink sm:text-4xl">Bạn dạy giỏi? Mở lớp trên TutorHub.</p>
            <p className="mt-2 max-w-xl text-ink-soft">
              Tự đặt học phí và lịch trống. Học viên thanh toán trước nên bạn không lo bị "bùng" tiền, dạy xong là tiền về ví.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to="/register" size="lg">
              Đăng ký làm gia sư
            </Button>
            <Button to="/tutors" size="lg" variant="secondary">
              Tìm gia sư
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
