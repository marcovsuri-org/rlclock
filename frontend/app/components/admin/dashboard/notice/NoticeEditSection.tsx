import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import AdminSectionContainer from '~/components/admin/dashboard/AdminSectionContainer';
import { fetchNotice, NOTICE_MAX_LENGTH } from '~/lib/notice';
import { createBrowserSupabaseClient } from '~/lib/supabase';

type Props = {
  isDark: boolean;
};

const createStyles = (isDark: boolean) => {
  const border = isDark
    ? '1px solid rgba(240, 169, 181, 0.18)'
    : '1px solid rgba(154, 31, 54, 0.16)';
  const text = isDark ? '#E8EAED' : '#202124';
  const textMuted = isDark ? '#B8BEC5' : '#5F6368';
  const accent = isDark ? '#D85872' : '#B0263E';

  return {
    field: {
      display: 'grid',
      gap: '0.35rem',
    } satisfies CSSProperties,
    label: {
      color: accent,
      fontSize: '0.75rem',
      fontWeight: 700,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    } satisfies CSSProperties,
    input: {
      width: '100%',
      minHeight: '5rem',
      padding: '0.8rem 0.9rem',
      borderRadius: '16px',
      border,
      backgroundColor: isDark ? 'rgba(31, 33, 36, 0.92)' : '#FFFFFF',
      color: text,
      font: 'inherit',
      boxSizing: 'border-box',
      resize: 'vertical',
    } satisfies CSSProperties,
    actionRow: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '1rem',
    } satisfies CSSProperties,
    status: {
      margin: 0,
      marginRight: 'auto',
      color: textMuted,
    } satisfies CSSProperties,
    button: (disabled: boolean): CSSProperties => ({
      minHeight: '2.9rem',
      padding: '0.8rem 1.4rem',
      borderRadius: '16px',
      border: 0,
      backgroundColor: accent,
      color: '#FFFFFF',
      font: 'inherit',
      fontWeight: 700,
      cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.5 : 1,
    }),
  };
};

export default function NoticeEditSection({ isDark }: Props) {
  const styles = createStyles(isDark);
  const [supabase] = useState(() => createBrowserSupabaseClient());
  const [draft, setDraft] = useState('');
  /** What visitors see right now, or null until it has loaded */
  const [live, setLive] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    fetchNotice(controller.signal)
      .then((message) => {
        setLive(message);
        // Keep anything typed before this finished loading
        setDraft((current) => current || message);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Failed to load notice', err);
        setError("Couldn't load the current notice.");
      });

    return () => controller.abort();
  }, []);

  const save = async (message: string) => {
    setSaving(true);
    setError('');

    const { error: insertError } = await supabase
      .from('notices')
      .insert({ message });

    setSaving(false);

    if (insertError) {
      console.error('Failed to save notice', insertError.message);
      setError("Couldn't save the notice. Try again.");
      return;
    }

    setLive(message);
    setDraft(message);
  };

  const message = draft.trim().replace(/\s+/g, ' ');
  const saveDisabled = saving || !message || message === live;
  const removeDisabled = saving || live === '';

  let status = '';
  if (error) status = error;
  else if (saving) status = 'Saving…';
  else if (live === null) status = 'Loading…';
  else if (live === '') status = 'No notice is showing.';
  else if (message === live) status = 'This notice is showing.';
  else status = `Showing now: “${live}”`;

  return (
    <AdminSectionContainer
      id="notice-editor"
      eyebrow="Notice"
      title="Edit Notice"
      description="Show a short message at the top of RL Clock for everyone."
      isDark={isDark}
    >
      <label style={styles.field}>
        <span style={styles.label}>Message</span>
        <textarea
          value={draft}
          maxLength={NOTICE_MAX_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          style={styles.input}
        />
      </label>

      <div style={styles.actionRow}>
        <p role="status" style={styles.status}>
          {status}
        </p>
        <button
          type="button"
          disabled={removeDisabled}
          style={styles.button(removeDisabled)}
          onClick={() => save('')}
        >
          Remove Notice
        </button>
        <button
          type="button"
          disabled={saveDisabled}
          style={styles.button(saveDisabled)}
          onClick={() => save(message)}
        >
          Show Notice
        </button>
      </div>
    </AdminSectionContainer>
  );
}
