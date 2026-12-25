'use client';
import { useState, type ReactNode } from 'react';
import { submit } from './actions';

export default function Form({ children }: { children: ReactNode }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  return (
    <form
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        const button = (event.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(event.currentTarget, button);
        if (data.get('mode') === 'hide' && !confirm('Gỡ khỏi website và giữ lại bản nháp?')) return;
        setError('');
        setPending(true);
        try {
          const result = await submit(data);
          if (result.url) {
            location.replace(result.url);
            return;
          }
          setError(result.error || 'Không lưu được.');
        } catch {
          setError('Không thể lưu. Kiểm tra dung lượng ảnh và kết nối.');
        }
        setPending(false);
      }}
    >
      <fieldset disabled={pending}>{children}</fieldset>
      {pending && <p role="status">Đang xử lý…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
