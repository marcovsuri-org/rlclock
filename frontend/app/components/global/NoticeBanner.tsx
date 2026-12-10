import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import useTheme from '~/hooks/useTheme';
import { fetchNotice } from '~/lib/notice';

const createStyles = (isDark: boolean) => {
  // Clears the fixed menu button on the left, and matches it on the right so
  // the notice stays centered.
  const wrapper: React.CSSProperties = {
    padding: '1rem 4.5rem 0',
    display: 'flex',
    justifyContent: 'center',
  };

  const notice: React.CSSProperties = {
    margin: 0,
    maxWidth: '720px',
    minHeight: '38px',
    padding: '0.5rem 1.1rem',
    display: 'flex',
    alignItems: 'center',
    borderRadius: '12px',
    backgroundColor: isDark ? '#B0263E' : 'rgb(154, 31, 54)',
    color: '#FFFFFF',
    fontSize: '1rem',
    fontWeight: 500,
    lineHeight: 1.35,
    textAlign: 'center',
    overflowWrap: 'anywhere',
  };

  return { wrapper, notice };
};

const NoticeBanner: React.FC = () => {
  const { pathname } = useLocation();
  const { isDark } = useTheme();
  const [message, setMessage] = useState('');

  // Check again on every page change so an open tab doesn't go stale
  useEffect(() => {
    const controller = new AbortController();

    fetchNotice(controller.signal)
      .then(setMessage)
      .catch((error) => {
        if (!controller.signal.aborted) console.error('notice:', error);
      });

    return () => controller.abort();
  }, [pathname]);

  const styles = createStyles(isDark);
  const isVisible = message !== '' && !pathname.startsWith('/admin');

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{ overflow: 'hidden' }}
        >
          <div style={styles.wrapper}>
            <p role="status" style={styles.notice}>
              {message}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NoticeBanner;
