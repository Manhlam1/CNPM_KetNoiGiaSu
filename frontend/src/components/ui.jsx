// ============================================================
//  Bộ component giao diện dùng chung (TV2 phụ trách)
//
//  Từ 30/11/2026: các component cơ bản được dựng trên shadcn/ui
//  (code gốc nằm trong thư mục components/ui/: button.jsx, input.jsx, dialog.jsx…).
//  File này giữ NGUYÊN cách gọi cũ (<Button variant="secondary">,
//  <Modal open onClose>, <Tabs tabs value onChange>…) nên các trang
//  không phải sửa. Trang mới có thể import thẳng shadcn, ví dụ:
//    import { Button } from '@/components/ui/button';
// ============================================================
import { cloneElement, isValidElement, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, ArrowUpDown, Search } from 'lucide-react';
import { initials, money } from '../utils/format';
import { cn } from '@/lib/utils';
import { Button as UIButton } from './ui/button';
import { Input as UIInput } from './ui/input';
import { Textarea as UITextarea } from './ui/textarea';
import { NativeSelect } from './ui/native-select';
import { Label } from './ui/label';
import { Badge as UIBadge } from './ui/badge';
import { Alert as UIAlert } from './ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Tabs as UITabs, TabsList, TabsTrigger } from './ui/tabs';
import { Table as UITable, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Avatar as UIAvatar, AvatarImage, AvatarFallback } from './ui/avatar';
import { Card } from './ui/card';
import { Skeleton } from './ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

/** Ghép class (giữ tên cũ `cx`; nay dùng cn của shadcn để gộp class Tailwind đúng thứ tự) */
const cx = cn;
export { cx, cn };

// Tên variant cũ của TutorHub -> variant của shadcn
const VARIANT = { primary: 'default', secondary: 'outline', ghost: 'ghost', danger: 'destructive', ok: 'ok' };
const SIZE = { sm: 'sm', md: 'default', lg: 'lg' };

/**
 * Chú thích nhỏ khi rê chuột hoặc focus bàn phím vào một nút chỉ có icon.
 *   <Hint label="Xóa lịch"><button aria-label="Xóa lịch">…</button></Hint>
 */
export function Hint({ label, children, side = 'top' }) {
  if (!label) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Nút chỉ có icon thì cần aria-label; nút sẽ tự có tooltip hiện đúng chữ đó. */
export function Button({ variant = 'primary', size = 'md', loading, disabled, to, className, children, type = 'button', tooltip, ...rest }) {
  const v = VARIANT[variant] || variant;
  const s = SIZE[size] || size;
  const iconOnly = typeof children !== 'string' && !Array.isArray(children) && rest['aria-label'];
  const tip = tooltip ?? (iconOnly ? rest['aria-label'] : null);
  if (tip && !to) {
    const { 'aria-label': _a, ...others } = rest;
    return (
      <Hint label={tip}>
        <span className="inline-flex">
          <Button
            variant={variant}
            size={size}
            loading={loading}
            disabled={disabled}
            className={className}
            type={type}
            tooltip={false}
            aria-label={rest['aria-label']}
            {...others}
          >
            {children}
          </Button>
        </span>
      </Hint>
    );
  }
  if (to) {
    return (
      <UIButton asChild variant={v} size={s} className={className}>
        <Link to={to} {...rest}>
          {children}
        </Link>
      </UIButton>
    );
  }
  return (
    <UIButton type={type} variant={v} size={s} className={className} disabled={disabled || loading} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </UIButton>
  );
}

export function Field({ label, hint, error, children, className, htmlFor }) {
  // Tự nối <label> với ô nhập (để trình đọc màn hình đọc đúng tên ô) khi trang không truyền htmlFor/id
  const autoId = useId();
  const only = isValidElement(children) ? children : null;
  const id = htmlFor || only?.props.id || autoId;
  const hintId = `${id}-hint`;
  const control = only
    ? cloneElement(only, {
        id: only.props.id || (htmlFor ? undefined : id),
        'aria-describedby': error || hint ? hintId : undefined,
        'aria-invalid': error ? true : undefined,
      })
    : children;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      {label && (
        <Label htmlFor={id} className="text-ink-soft">
          {label}
        </Label>
      )}
      {control}
      {error ? (
        <p id={hintId} className="text-sm text-redpen-dark" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input(props) {
  return <UIInput {...props} />;
}

/** Select gốc của trình duyệt (vẫn dùng <option> như cũ), giao diện shadcn */
export function Select({ children, ...rest }) {
  return <NativeSelect {...rest}>{children}</NativeSelect>;
}

export function Textarea({ rows = 4, ...rest }) {
  return <UITextarea rows={rows} {...rest} />;
}

export function Badge({ tone = 'neutral', children, className }) {
  return (
    <UIBadge variant={tone} className={className}>
      {children}
    </UIBadge>
  );
}

/** Hiển thị trạng thái từ bảng nhãn [label, tone] */
export function StatusBadge({ map, value, className }) {
  const [label, tone] = map[value] || [value, 'neutral'];
  return (
    <Badge tone={tone} className={className}>
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {label}
    </Badge>
  );
}

export function Money({ value, className }) {
  return <span className={cx('tabular font-semibold', className)}>{money(value)}</span>;
}

/**
 * "Điểm bút đỏ": điểm đánh giá trung bình viết tay trong vòng tròn đỏ,
 * như cô giáo chấm điểm. Là chi tiết nhận diện của TutorHub.
 */
export function GradeMark({ score, count, size = 'md', animate = false }) {
  const has = count > 0 && score;
  const dims = size === 'lg' ? 'size-[72px] text-[34px]' : size === 'sm' ? 'size-10 text-[19px]' : 'size-14 text-[26px]';
  return (
    <div className="flex items-center gap-2">
      <div
        className={cx(
          'grid place-items-center rounded-full border-2 font-[family-name:var(--font-hand)] leading-none',
          has ? 'border-redpen text-redpen' : 'border-line text-muted',
          animate && has && 'stamp-in',
          dims,
        )}
        style={{ transform: 'rotate(-8deg)' }}
        aria-label={has ? `Điểm đánh giá ${score} trên 5` : 'Chưa có đánh giá'}
      >
        {has ? Number(score).toFixed(1) : '–'}
      </div>
      {count !== undefined && (
        <div className="text-sm leading-tight text-muted">
          {has ? (
            <>
              <span className="text-ink-soft">/5</span>
              <br />
              {count} đánh giá
            </>
          ) : (
            'Chưa có đánh giá'
          )}
        </div>
      )}
    </div>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx('size-5 animate-spin text-violet', className)} aria-label="Đang tải" />;
}

/**
 * Khung chờ khi trang đang tải: hình dạng giống trang thật (tiêu đề, ô số liệu, danh sách)
 * nên người dùng không thấy trang "nhảy" khi dữ liệu về. Dùng cho mọi trang và khi tải trang lười (lazy).
 */
export function PageLoader() {
  return (
    <div className="animate-in fade-in-0 duration-300" role="status" aria-label="Đang tải">
      <div className="mb-6 space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2 rounded-[var(--radius-md)] border border-line bg-surface p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-32" />
          </div>
        ))}
      </div>
      <div className="rounded-[var(--radius-md)] border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <Skeleton className="h-5 w-40" />
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line/70 px-5 py-3.5 last:border-0">
            <Skeleton className="size-9 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export { Skeleton };

export function EmptyState({ title, children, action }) {
  return (
    <div className="oly-paper rounded-[var(--radius-md)] border border-line px-6 py-10 pl-16">
      <p className="font-[family-name:var(--font-hand)] text-2xl text-ink">{title}</p>
      {children && <div className="mt-1 max-w-prose text-ink-soft">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const ALERT_TONE = {
  ok: 'bg-ok-tint text-ok',
  warn: 'bg-warn-tint text-warn',
  bad: 'bg-redpen-tint text-redpen-dark',
  info: 'bg-info-tint text-info',
  violet: 'bg-violet-tint text-violet',
  neutral: 'bg-wash text-ink-soft',
};

export function Alert({ tone = 'info', children, className }) {
  return (
    <UIAlert className={cx('block rounded-[var(--radius-sm)] border-transparent px-4 py-3 text-[15px]', ALERT_TONE[tone], className)}>
      {children}
    </UIAlert>
  );
}

/** Hộp thoại (Radix Dialog qua shadcn): có khóa focus, Esc để đóng, đọc được bằng trình đọc màn hình */
export function Modal({ open, onClose, title, description, children, footer, width = 'max-w-lg' }) {
  // width cũ dạng "max-w-xl" -> cần thêm "sm:" vì shadcn đặt sẵn sm:max-w-lg
  const w = width
    .split(' ')
    .map((c) => (c.startsWith('max-w-') ? `${c} sm:${c}` : c))
    .join(' ');
  return (
    <Dialog open={!!open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className={cx('gap-0 p-0', w)}>
        <DialogHeader className="border-b border-line px-5 py-4 pr-12">
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          <DialogDescription className={description ? '' : 'sr-only'}>{description || title}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <DialogFooter className="border-t border-line px-5 py-3">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

/** Phân trang. Truyền thêm pageSize + onPageSizeChange để hiện ô chọn "10 / 20 / 50 dòng". */
export function Pagination({ page, totalPages, onChange, pageSize, onPageSizeChange, sizes = [10, 20, 50] }) {
  const showNav = totalPages && totalPages > 1;
  if (!showNav && !onPageSizeChange) return null;
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-end gap-2 text-sm" aria-label="Phân trang">
      {onPageSizeChange && (
        <label className="mr-auto flex items-center gap-2 text-ink-soft">
          Hiện
          <NativeSelect value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))} size="sm" className="w-20">
            {sizes.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </NativeSelect>
          dòng
        </label>
      )}
      {showNav && (
        <>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước">
            <ChevronLeft className="size-4" />
          </Button>
          <span className="tabular px-2 text-ink-soft">
            Trang {page} / {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Trang sau">
            <ChevronRight className="size-4" />
          </Button>
        </>
      )}
    </nav>
  );
}

export function Avatar({ name, url, size = 40, className }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  return (
    <UIAvatar style={style} className={cx('shrink-0', className)}>
      {url && <AvatarImage src={url} alt={name} loading="lazy" decoding="async" className="object-cover" />}
      <AvatarFallback className="bg-violet-tint font-semibold text-violet" style={{ fontSize: style.fontSize }}>
        {initials(name)}
      </AvatarFallback>
    </UIAvatar>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className, padded = true }) {
  return (
    <Card className={cx('gap-0 rounded-[var(--radius-md)] py-0 shadow-none', className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </Card>
  );
}

/** Thanh tab kiểu gạch chân (shadcn Tabs, variant "line") — chỉ điều khiển giá trị, nội dung do trang tự render */
export function Tabs({ tabs, value, onChange }) {
  return (
    <UITabs value={value} onValueChange={onChange} className="mb-4">
      <TabsList variant="line" className="h-auto w-full justify-start gap-1 rounded-none border-b border-line p-0">
        {tabs.map((t) => (
          <TabsTrigger
            key={t.value}
            value={t.value}
            // Trang tự render nội dung theo tab nên không có TabsContent: bỏ aria-controls trỏ vào phần tử không tồn tại
            aria-controls={undefined}
            className="flex-none rounded-none px-3 py-2 text-[15px] font-normal text-ink-soft after:bg-violet data-[state=active]:font-semibold data-[state=active]:text-violet group-data-[orientation=horizontal]/tabs:after:bottom-[-1px]"
          >
            {t.label}
            {t.count !== undefined && <span className="tabular text-sm text-muted">{t.count}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
    </UITabs>
  );
}

const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
const fold = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/**
 * Bảng dữ liệu, cuộn ngang trên màn hình nhỏ.
 * - columns[i].sortable: bấm tiêu đề để sắp xếp (tăng → giảm → bỏ). Giá trị sắp xếp lấy từ
 *   columns[i].sortValue(row) nếu có, không thì row[key]. Chỉ sắp xếp các dòng của trang đang xem.
 * - searchable: hiện ô "Tìm nhanh" lọc các dòng đang xem (không dấu, không phân biệt hoa thường).
 *   Mặc định tìm trên mọi giá trị của dòng; truyền searchText(row) để chỉ định.
 */
export function Table({ columns, rows, empty = 'Chưa có dữ liệu', rowKey = 'id', onRowClick, searchable, searchText, toolbar }) {
  const [sort, setSort] = useState(null); // { key, dir: 1 | -1 }
  const [q, setQ] = useState('');

  const view = useMemo(() => {
    let out = rows;
    if (q.trim()) {
      const needle = fold(q.trim());
      const text =
        searchText ||
        ((r) =>
          Object.values(r)
            .map((v) => (v && typeof v === 'object' ? Object.values(v).join(' ') : v))
            .join(' '));
      out = out.filter((r) => fold(text(r)).includes(needle));
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const get = col?.sortValue || ((r) => r[sort.key]);
      out = [...out].sort((a, b) => {
        const x = get(a);
        const y = get(b);
        if (x == null) return 1;
        if (y == null) return -1;
        const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y));
        return cmp * sort.dir;
      });
    }
    return out;
  }, [rows, q, sort, columns, searchText]);

  const toggleSort = (key) => setSort((s) => (!s || s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));

  return (
    <div>
      {(searchable || toolbar) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          {searchable && (
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <UIInput
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm nhanh trong trang này…"
                aria-label="Tìm nhanh trong bảng"
                className="h-9 pl-9"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}
      <UITable className="text-[14.5px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const SortIcon = active ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <TableHead
                  key={c.key}
                  className={cx('h-auto px-4 py-2.5 text-sm font-medium text-muted', c.className)}
                  aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className={cx('-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-ink', active && 'text-ink')}
                    >
                      {c.title}
                      <SortIcon className={cx('size-3.5', !active && 'opacity-40')} aria-hidden />
                    </button>
                  ) : (
                    c.title
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {view.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="px-4 py-10 text-center">
                <p className="font-[family-name:var(--font-hand)] text-xl text-ink-soft">{q && rows.length ? 'Không có dòng nào khớp' : empty}</p>
              </TableCell>
            </TableRow>
          )}
          {view.map((r) => (
            <TableRow
              key={r[rowKey]}
              className={cx('border-line/70', onRowClick ? 'cursor-pointer hover:bg-wash' : 'hover:bg-transparent')}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
            >
              {columns.map((c) => (
                <TableCell key={c.key} className={cx('px-4 py-3 whitespace-normal', c.className)}>
                  {c.render ? c.render(r) : r[c.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </UITable>
    </div>
  );
}

export function Stat({ label, value, sub }) {
  return (
    <div>
      <div className="text-sm text-muted">{label}</div>
      <div className="tabular mt-0.5 text-2xl font-bold">{value}</div>
      {sub && <div className="text-sm text-ink-soft">{sub}</div>}
    </div>
  );
}
