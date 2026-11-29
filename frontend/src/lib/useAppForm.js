// @ts-check
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';

/**
 * useForm + zod dùng chung cho mọi form:
 * - báo lỗi khi rời khỏi ô, sau đó báo ngay khi gõ (mode onTouched)
 * - đổi ngôn ngữ thì kiểm tra lại các ô đang báo lỗi để câu báo lỗi đổi theo
 * @param {import('zod').ZodType} schema
 * @param {Parameters<typeof useForm>[0]} [options]
 */
export function useAppForm(schema, options = {}) {
  const form = useForm({ resolver: zodResolver(schema), mode: 'onTouched', ...options });
  const { i18n } = useTranslation();
  const { trigger, getFieldState, formState } = form;

  useEffect(() => {
    const onChange = () => {
      const names = Object.keys(formState.errors).filter((n) => getFieldState(n).error);
      if (names.length) trigger(names);
    };
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, [i18n, trigger, getFieldState, formState]);

  return form;
}
