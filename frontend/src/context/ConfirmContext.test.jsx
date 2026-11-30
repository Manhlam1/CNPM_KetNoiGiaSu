import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ConfirmProvider, useConfirm } from './ConfirmContext';

function Demo() {
  const confirm = useConfirm();
  const [result, setResult] = useState('chưa');
  return (
    <>
      <button onClick={async () => setResult(String(await confirm({ title: 'Duyệt rút tiền?', confirmText: 'Duyệt' })))}>Mở</button>
      <p>kết quả: {result}</p>
    </>
  );
}

describe('useConfirm', () => {
  it('bấm nút đồng ý thì trả về true', async () => {
    render(
      <ConfirmProvider>
        <Demo />
      </ConfirmProvider>,
    );
    await userEvent.click(screen.getByText('Mở'));
    expect(screen.getByRole('alertdialog', { name: 'Duyệt rút tiền?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Duyệt' }));
    expect(await screen.findByText('kết quả: true')).toBeInTheDocument();
  });

  it('bấm Quay lại thì trả về false', async () => {
    render(
      <ConfirmProvider>
        <Demo />
      </ConfirmProvider>,
    );
    await userEvent.click(screen.getByText('Mở'));
    await userEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
    expect(await screen.findByText('kết quả: false')).toBeInTheDocument();
  });
});
