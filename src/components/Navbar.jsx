import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function Navbar({ items, active, onNavigate, theme, onCycleTheme, online, offlineReady }) {
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 1024px)').matches);
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const backdropPress = useRef(false);

  useEffect(() => {
    const media = matchMedia('(max-width: 1024px)');
    const change = () => {
      setCompact(media.matches);
      if (!media.matches) setOpen(false);
    };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const primaryTabs = items.slice(0, 3);
  const extraTabs = items.slice(3);
  const moreActive = open || extraTabs.some(item => item.key === active);
  const themeLabel = theme === 'light' ? 'Sáng' : theme === 'dark' ? 'Tối' : 'Tự động';

  return (
    <>
      <header className="s4-header">
        <div className="s4-header-inner">
          <a
            className="s4-brand"
            href="#home"
            aria-label="Trang chủ IT Words"
            onClick={e => { e.preventDefault(); onNavigate('home'); }}
          >
            <span className="s4-logo-box">IT4</span>
            <span className="s4-brand-text">
              <span className="s4-brand-title">IT Words</span>
              <span className="s4-brand-sub">Flashcards &amp; Luyện đề IT</span>
            </span>
          </a>

          {!compact && (
            <nav className="s4-desktop-nav" aria-label="Điều hướng chính">
              {items.map(item => (
                <button
                  key={item.key}
                  type="button"
                  aria-label={item.label}
                  aria-current={active === item.key ? 'page' : undefined}
                  className={`s4-nav-link ${active === item.key ? 'active' : ''}`}
                  onClick={() => onNavigate(item.key)}
                >
                  {item.icon}
                  <span>{item.shortLabel || item.label}</span>
                  {item.count !== undefined && <span className="nav-count">{item.count}</span>}
                </button>
              ))}
            </nav>
          )}

          <div className="s4-header-right">
            <button
              type="button"
              className="theme-toggle"
              aria-label={`Giao diện: ${themeLabel}`}
              onClick={onCycleTheme}
            >
              <Icon name={theme === 'light' ? 'sun' : theme === 'dark' ? 'moon' : 'sliders'} size={16} />
              <span>{themeLabel}</span>
            </button>
            <button
              type="button"
              className={`connection ${!online ? 'offline' : ''}`}
              onClick={() => onNavigate('settings')}
            >
              <span className="status-dot" />
              {!online ? 'Đang offline' : offlineReady ? 'Sẵn sàng offline' : 'Đang online'}
              <Icon name="wifi" size={15} />
            </button>
          </div>
        </div>
      </header>

      {compact && (
        <nav className="s4-mobile-tabbar" aria-label="Điều hướng chính">
          {primaryTabs.map(item => (
            <button
              key={item.key}
              type="button"
              aria-label={item.label}
              aria-current={!moreActive && active === item.key ? 'page' : undefined}
              className={`s4-tab-btn ${!moreActive && active === item.key ? 'active' : ''}`}
              onClick={() => onNavigate(item.key)}
            >
              {item.icon}
              <span>{item.shortLabel || item.label}</span>
              {item.count !== undefined && <span className="nav-count">{item.count}</span>}
            </button>
          ))}
          <button
            type="button"
            aria-label="Thêm"
            aria-current={moreActive ? 'page' : undefined}
            className={`s4-tab-btn ${moreActive ? 'active' : ''}`}
            onClick={() => setOpen(true)}
          >
            <Icon name="more" size={22} />
            <span>Thêm</span>
          </button>
        </nav>
      )}

      <dialog
        ref={dialog}
        className="nav-sheet"
        aria-labelledby="nav-sheet-title"
        onClose={() => setOpen(false)}
        onPointerDown={event => { backdropPress.current = event.target === event.currentTarget; }}
        onPointerUp={event => {
          if (backdropPress.current && event.target === event.currentTarget) setOpen(false);
          backdropPress.current = false;
        }}
      >
        <div className="nav-sheet-content">
          <div className="nav-sheet-heading">
            <h2 id="nav-sheet-title">Danh mục học tập</h2>
            <button type="button" className="nav-sheet-close" aria-label="Đóng menu" onClick={() => setOpen(false)}>×</button>
          </div>
          <div className="nav-sheet-links">
            {extraTabs.map(item => (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                aria-current={active === item.key ? 'page' : undefined}
                onClick={() => { setOpen(false); onNavigate(item.key); }}
              >
                <span className="nav-sheet-icon">{item.icon}</span>
                <span>{item.shortLabel || item.label}</span>
                <span className="nav-sheet-arrow" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
