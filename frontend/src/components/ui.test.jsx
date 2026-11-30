import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useState } from 'react';
import { Button, Modal, StatusBadge, Table, Tabs } from './ui';

describe('Button', () => {
  it('hiện vòng xoay và khóa nút khi loading', () => {
    render(<Button loading>Lưu</Button>);
    expect(screen.getByRole('button', { name: /lưu/i })).toBeDisabled();
  });

  it('variant cũ "danger" dùng màu đỏ của shadcn (destructive)', () => {
    render(<Button variant="danger">Xóa</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'destructive');
  });

  it('có prop "to" thì thành đường link', () => {
    render(
      <MemoryRouter>
        <Button to="/tutors">Tìm</Button>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Tìm' })).toHaveAttribute('href', '/tutors');
  });
});

describe('Modal', () => {
  it('bấm Esc thì gọi onClose', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Khóa tài khoản">
        Nội dung
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Khóa tài khoản' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('đóng thì không render gì', () => {
    render(
      <Modal open={false} onClose={() => {}} title="X">
        Nội dung
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Tabs', () => {
  function Demo() {
    const [v, setV] = useState('A');
    return (
      <>
        <Tabs
          tabs={[
            { value: 'A', label: 'Chờ duyệt', count: 3 },
            { value: 'B', label: 'Đã duyệt' },
          ]}
          value={v}
          onChange={setV}
        />
        <p>đang chọn {v}</p>
      </>
    );
  }
  it('bấm tab thì đổi giá trị, tab đang chọn có aria-selected', async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole('tab', { name: 'Đã duyệt' }));
    expect(screen.getByText('đang chọn B')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Đã duyệt' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Table', () => {
  const columns = [
    { key: 'name', title: 'Tên', sortable: true },
    { key: 'amount', title: 'Số tiền', sortable: true },
  ];
  const rows = [
    { id: 1, name: 'Bình', amount: 300 },
    { id: 2, name: 'An', amount: 100 },
    { id: 3, name: 'Chi', amount: 200 },
  ];
  const names = () =>
    screen
      .getAllByRole('row')
      .slice(1)
      .map((r) => r.cells[0].textContent);

  it('không có dữ liệu thì hiện chữ trống', () => {
    render(<Table columns={columns} rows={[]} empty="Chưa có ai" />);
    expect(screen.getByText('Chưa có ai')).toBeInTheDocument();
  });

  it('bấm tiêu đề cột để sắp xếp tăng rồi giảm', async () => {
    render(<Table columns={columns} rows={rows} />);
    expect(names()).toEqual(['Bình', 'An', 'Chi']);
    await userEvent.click(screen.getByRole('button', { name: /Số tiền/ }));
    expect(names()).toEqual(['An', 'Chi', 'Bình']);
    await userEvent.click(screen.getByRole('button', { name: /Số tiền/ }));
    expect(names()).toEqual(['Bình', 'Chi', 'An']);
  });

  it('ô tìm nhanh lọc các dòng đang hiện', async () => {
    render(<Table columns={columns} rows={rows} searchable />);
    await userEvent.type(screen.getByRole('searchbox'), 'chi');
    expect(names()).toEqual(['Chi']);
  });
});

describe('StatusBadge', () => {
  it('lấy nhãn tiếng Việt từ bảng nhãn', () => {
    render(<StatusBadge map={{ PAID: ['Đã thanh toán', 'ok'] }} value="PAID" />);
    expect(screen.getByText('Đã thanh toán')).toBeInTheDocument();
  });
});
