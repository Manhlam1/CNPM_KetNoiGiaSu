// @ts-check
// Định dạng tiền và thời gian theo Việt Nam (Asia/Ho_Chi_Minh)
const TZ = 'Asia/Ho_Chi_Minh';
const nf = new Intl.NumberFormat('vi-VN');

/** @typedef {string | number | Date | null | undefined} DateLike */

/** @param {number | null | undefined} n số đồng @returns {string} "1.234.000đ" */
export const money = (n) => (n === null || n === undefined ? '—' : `${nf.format(Math.round(n))}đ`);
/** @param {number | null | undefined} n */
export const number = (n) => (n === null || n === undefined ? '—' : nf.format(n));

/** @param {Intl.DateTimeFormatOptions} opts */
const dtf = (opts) => new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, ...opts });

/** @param {DateLike} d @returns {string} */
export const dateTime = (d) =>
  d
    ? dtf({ hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(
        new Date(/** @type {string | number | Date} */ (d)),
      )
    : '—';
/** @param {DateLike} d @returns {string} */
export const date = (d) =>
  d ? dtf({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(/** @type {string | number | Date} */ (d))) : '—';
/** @param {DateLike} d @returns {string} */
export const time = (d) => (d ? dtf({ hour: '2-digit', minute: '2-digit' }).format(new Date(/** @type {string | number | Date} */ (d))) : '—');
/** @param {DateLike} d @returns {string} */
export const weekday = (d) => (d ? dtf({ weekday: 'long' }).format(new Date(/** @type {string | number | Date} */ (d))) : '—');
/** @param {DateLike} d @returns {string} */
export const shortDay = (d) =>
  d ? dtf({ weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(/** @type {string | number | Date} */ (d))) : '—';

/**
 * "Thứ Hai, 06/10 · 19:00–21:00"
 * @param {DateLike} start
 * @param {DateLike} end
 */
export const lessonTime = (start, end) => {
  if (!start) return '—';
  const s = new Date(/** @type {string | number | Date} */ (start));
  const day = dtf({ weekday: 'long', day: '2-digit', month: '2-digit' }).format(s);
  return `${day[0].toUpperCase()}${day.slice(1)}, ${time(start)}–${time(end)}`;
};

/**
 * Khóa ngày theo giờ VN: "2026-10-06"
 * @param {string | number | Date} d
 */
export const vnDateKey = (d) => {
  const parts = dtf({ year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(d));
  /** @param {Intl.DateTimeFormatPartTypes} t */
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
};

/** "5 phút trước", "2 ngày trước"... quá 7 ngày thì ghi ngày @param {DateLike} d */
export const relative = (d) => {
  if (!d) return '';
  const diff = (Date.now() - new Date(/** @type {string | number | Date} */ (d)).getTime()) / 1000;
  if (diff < 60) return 'vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} ngày trước`;
  return date(d);
};

/** Hai chữ cái đầu của hai từ cuối: "Nguyễn Thu Trang" -> "TT" @param {string} [name] */
export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
