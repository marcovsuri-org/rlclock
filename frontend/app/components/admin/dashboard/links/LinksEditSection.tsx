import type { CSSProperties, FormEvent } from 'react';
import { useEffect, useState } from 'react';
import AdminSectionContainer from '~/components/admin/dashboard/AdminSectionContainer';
import {
  fetchNavLinks,
  NAV_LABEL_MAX_LENGTH,
  normalizeUrl,
  type NavLink,
} from '~/lib/navLinks';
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
    list: {
      margin: 0,
      padding: 0,
      listStyle: 'none',
      display: 'grid',
      gap: '0.7rem',
    } satisfies CSSProperties,
    row: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
      padding: '0.6rem 0.6rem 0.6rem 1rem',
      borderRadius: '16px',
      border,
    } satisfies CSSProperties,
    linkText: {
      minWidth: 0,
      overflowWrap: 'anywhere',
    } satisfies CSSProperties,
    linkLabel: {
      margin: 0,
      color: text,
      fontWeight: 600,
    } satisfies CSSProperties,
    muted: {
      margin: 0,
      color: textMuted,
    } satisfies CSSProperties,
    form: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'end',
      gap: '1rem',
    } satisfies CSSProperties,
    field: {
      display: 'grid',
      gap: '0.35rem',
      flex: '1 1 180px',
    } satisfies CSSProperties,
    fieldLabel: {
      color: accent,
      fontSize: '0.75rem',
      fontWeight: 700,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    } satisfies CSSProperties,
    input: {
      width: '100%',
      minHeight: '2.9rem',
      padding: '0.8rem 0.9rem',
      borderRadius: '16px',
      border,
      backgroundColor: isDark ? 'rgba(31, 33, 36, 0.92)' : '#FFFFFF',
      color: text,
      font: 'inherit',
      boxSizing: 'border-box',
    } satisfies CSSProperties,
    addButton: (disabled: boolean): CSSProperties => ({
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
    removeButton: (disabled: boolean): CSSProperties => ({
      flexShrink: 0,
      padding: '0.6rem 1rem',
      borderRadius: '10px',
      border,
      backgroundColor: 'transparent',
      color: accent,
      font: 'inherit',
      fontWeight: 600,
      cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.5 : 1,
    }),
  };
};

export default function LinksEditSection({ isDark }: Props) {
  const styles = createStyles(isDark);
  const [supabase] = useState(() => createBrowserSupabaseClient());
  const [links, setLinks] = useState<NavLink[] | null>(null);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    fetchNavLinks(controller.signal)
      .then(setLinks)
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Failed to load sidebar link', err);
        setError("Couldn't load the links.");
      });

    return () => controller.abort();
  }, []);

  const addLink = async (event: FormEvent) => {
    event.preventDefault();

    const normalizedUrl = normalizeUrl(url);
    if (!normalizedUrl) {
      setError('Enter a web address, like example.com.');
      return;
    }

    setSaving(true);
    setError('');

    const { data, error: insertError } = await supabase
      .from('nav_links')
      .insert({ label: label.trim(), url: normalizedUrl })
      .select('id, label, url')
      .single();

    setSaving(false);

    if (insertError) {
      console.error('Failed to add sidebar link', insertError.message);
      setError("Couldn't add the link. Try again.");
      return;
    }

    setLinks((current) => [...(current ?? []), data]);
    setLabel('');
    setUrl('');
  };

  const removeLink = async (id: number) => {
    setSaving(true);
    setError('');

    // Returns the removed row, because deleting without permission isn't an error
    const { data, error: deleteError } = await supabase
      .from('nav_links')
      .delete()
      .eq('id', id)
      .select('id');

    setSaving(false);

    if (deleteError || data.length === 0) {
      console.error('Failed to remove sidebar link', deleteError?.message);
      setError("Couldn't remove the link. Try again.");
      return;
    }

    setLinks((current) => current?.filter((link) => link.id !== id) ?? null);
  };

  const addDisabled = saving || links === null || !label.trim() || !url.trim();

  return (
    <AdminSectionContainer
      id="links-editor"
      eyebrow="Links"
      title="Edit Sidebar Links"
      description="Add links to the RL Clock sidebar."
      isDark={isDark}
    >
      {links && links.length > 0 ? (
        <ul style={styles.list}>
          {links.map((link) => (
            <li key={link.id} style={styles.row}>
              <div style={styles.linkText}>
                <p style={styles.linkLabel}>{link.label}</p>
                <p style={styles.muted}>{link.url}</p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${link.label}`}
                disabled={saving}
                style={styles.removeButton(saving)}
                onClick={() => removeLink(link.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={addLink} style={styles.form}>
        <label style={styles.field}>
          <span style={styles.fieldLabel}>Name</span>
          <input
            value={label}
            maxLength={NAV_LABEL_MAX_LENGTH}
            onChange={(event) => setLabel(event.target.value)}
            style={styles.input}
          />
        </label>
        <label style={styles.field}>
          <span style={styles.fieldLabel}>Web Address</span>
          <input
            value={url}
            inputMode="url"
            autoCapitalize="none"
            onChange={(event) => setUrl(event.target.value)}
            style={styles.input}
          />
        </label>
        <button
          type="submit"
          disabled={addDisabled}
          style={styles.addButton(addDisabled)}
        >
          Add Link
        </button>
      </form>

      {error ? (
        <p role="alert" style={styles.muted}>
          {error}
        </p>
      ) : null}
    </AdminSectionContainer>
  );
}
