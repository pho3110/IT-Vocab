import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { units, words, workbookWords } from './data.js';
import { SpeechReset, SpeechSettings } from './speech.jsx';
import TranslationPractice from './TranslationPractice.jsx';
import ExamPractice from './ExamPractice.jsx';
import Icon from './components/Icon.jsx';
import Navbar from './components/Navbar.jsx';
import WordLibrary from './components/WordLibrary.jsx';
import StudySession from './components/StudySession.jsx';
import { STORAGE_KEY, emptyProgress, dayKey, shuffle, isDue, isLearned, recordAnswer, validateProgress } from './study.js';

const THEME_KEY = 'it-words-theme-v1';
const ids = new Set(words.map(w => w.id));

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return { progress: raw ? validateProgress(JSON.parse(raw), ids) : emptyProgress(), warning: '' };
  } catch {
    return { progress: emptyProgress(), warning: 'Không đọc được dữ liệu đã lưu. Dữ liệu cũ chưa bị ghi đè; hãy nhập bản sao hoặc cho phép lưu lại trong Cài đặt.' };
  }
}

function readTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' || value === 'auto' ? value : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [initial] = useState(readStored);
  const [progress, setProgress] = useState(initial.progress);
  const [canSave, setCanSave] = useState(!initial.warning);
  const [warning, setWarning] = useState(initial.warning);
  const [theme, setTheme] = useState(readTheme);
  const [page, setPage] = useState('home');
  const [unitId, setUnitId] = useState(null);
  const [session, setSession] = useState(null);
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [offlineReady, setOfflineReady] = useState(false);
  const [pwaError, setPwaError] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [updateWorker, setUpdateWorker] = useState(null);
  const [resetting, setResetting] = useState(false);
  const fileInput = useRef(null);
  const heading = useRef(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = theme;
    const isDark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0f172a' : '#35509a');
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  useEffect(() => {
    if (!canSave) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
    catch { setWarning('Trình duyệt không lưu được tiến độ. Hãy xuất bản sao trước khi đóng ứng dụng.'); }
  }, [progress, canSave]);

  useEffect(() => {
    let timer;
    const sync = () => {
      clearInterval(timer);
      if (!document.hidden && !session) {
        setNow(Date.now());
        timer = setInterval(() => setNow(Date.now()), 60000);
      }
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', sync); };
  }, [session]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [page, unitId, session?.startedAt]);

  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    const install = e => { e.preventDefault(); setInstallPrompt(e); };
    const installed = () => { setInstallPrompt(null); setToast('Đã thêm IT Words vào thiết bị.'); };
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    window.addEventListener('beforeinstallprompt', install);
    window.addEventListener('appinstalled', installed);
    let disposed = false;
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(reg => {
        const ready = () => { if (!disposed) setOfflineReady(true); };
        if (reg.active) ready();
        navigator.serviceWorker.ready.then(ready);
        if (reg.waiting) setUpdateWorker(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller && !disposed) setUpdateWorker(worker);
          });
        });
      }).catch(() => {
        if (!disposed) setPwaError('Chưa lưu được ứng dụng offline. Kiểm tra HTTPS và thử tải lại khi có mạng.');
      });
    }
    return () => {
      disposed = true;
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
      window.removeEventListener('beforeinstallprompt', install);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);

  const { learned, due, reviewed } = useMemo(() => ({
    learned: words.filter(w => isLearned(w, progress)).length,
    due: words.filter(w => isDue(w, progress, now)),
    reviewed: words.filter(w => progress.cards[w.id]).length,
  }), [progress.cards, now]);

  const today = progress.daily[dayKey()] ?? 0;
  const unit = units.find(u => u.id === unitId);
  const percent = list => Math.round((list.filter(w => isLearned(w, progress)).length / list.length) * 100);

  function navigate(next) {
    setSession(null);
    setPage(next);
    setUnitId(null);
    setResetting(false);
  }

  const favorite = useCallback(id => {
    setProgress(p => ({
      ...p,
      favorites: p.favorites.includes(id) ? p.favorites.filter(x => x !== id) : [...p.favorites, id],
    }));
  }, []);

  function start(list, mode, label) {
    if (!list.length) { setToast('Chưa có từ nào trong danh sách này.'); return; }
    setSession({ startedAt: Date.now(), words: shuffle(list), mode, label });
  }

  function answer(id, correct) {
    setProgress(p => recordAnswer(p, id, correct));
  }

  function exportBackup() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `it-words-${dayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('Đã xuất bản sao tiến độ và từ đã lưu.');
  }

  async function importBackup(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Bản sao quá lớn (tối đa 2 MB).');
      const data = validateProgress(JSON.parse(await file.text()), ids);
      setProgress(data);
      setCanSave(true);
      setWarning('');
      setToast('Đã khôi phục tiến độ từ bản sao.');
    } catch (error) {
      setToast(error instanceof SyntaxError ? 'Tệp JSON không hợp lệ. Tiến độ hiện tại vẫn được giữ.' : error.message);
    }
  }

  async function installApp() {
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  function updateApp() {
    if (!updateWorker) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    updateWorker.postMessage({ type: 'SKIP_WAITING' });
  }

  function cycleTheme() {
    setTheme(current => (current === 'light' ? 'dark' : current === 'dark' ? 'auto' : 'light'));
  }

  const currentSectionLabel = session
    ? 'Phiên học'
    : unit
      ? `Unit ${unit.id}`
      : ({
          home: 'Tổng quan',
          units: 'Các unit',
          review: 'Ôn tập',
          library: 'Từ điển',
          translation: 'Luyện dịch',
          exam: 'Đề thi',
          settings: 'Cài đặt',
        })[page];

  return (
    <div className="app">
      <SpeechReset value={`${page}-${unitId}-${session?.startedAt}`} />

      <Navbar
        active={page}
        onNavigate={navigate}
        theme={theme}
        onCycleTheme={cycleTheme}
        online={online}
        offlineReady={offlineReady}
        items={[
          { key: 'home', label: 'Tổng quan', icon: <Icon name="grid" /> },
          { key: 'units', label: 'Các unit', icon: <Icon name="book" /> },
          { key: 'review', label: 'Ôn tập', icon: <Icon name="repeat" />, count: due.length || undefined },
          { key: 'library', label: 'Từ điển của bạn', shortLabel: 'Từ điển', icon: <Icon name="search" /> },
          { key: 'translation', label: 'Luyện dịch', icon: <Icon name="messages" /> },
          { key: 'exam', label: 'Đề thi', icon: <Icon name="briefcase" /> },
          { key: 'settings', label: 'Cài đặt & offline', shortLabel: 'Cài đặt', icon: <Icon name="settings" /> },
        ]}
      />

      <main>
        <div className="content">
          <div className="s4-subbar">
            <span className="breadcrumb">
              IT Words <span>/</span> <strong>{currentSectionLabel}</strong>
            </span>
            <span className="date-pill">
              {new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: 'numeric', month: 'long' }).format(new Date(now))}
            </span>
          </div>

          {warning && <div className="notice warning" role="alert">{warning}</div>}
          {updateWorker && !session && (
            <div className="notice">
              Có phiên bản mới. Tiến độ đã lưu sẽ được giữ.
              <button type="button" onClick={updateApp}>Cập nhật</button>
            </div>
          )}

          {session ? (
            <StudySession
              key={session.startedAt}
              session={session}
              progress={progress}
              onAnswer={answer}
              onFavorite={favorite}
              onExit={() => setSession(null)}
              onRestart={(list, mode) => start(list, mode, session.label)}
              heading={heading}
            />
          ) : (
            <>
              {page === 'home' && (
                <>
                  <div className="page-title">
                    <div>
                      <span className="eyebrow">MỘT CHÚT MỖI NGÀY · FLASHCARDS &amp; MOCK TESTS</span>
                      <h1 ref={heading} tabIndex={-1}>Chào bạn, cùng học nhé!</h1>
                      <p>Hệ thống học từ vựng theo lịch lặp lại ngắt quãng (Spaced Repetition), luyện dịch và đề thi IT tổng hợp.</p>
                    </div>
                  </div>

                  <section className="s4-home-banner">
                    <div>
                      <span className="s4-banner-badge">WORKBOOK ENGLISH FOR IT · 8 UNITS</span>
                      <h2>Lộ trình 350 thuật ngữ &amp; Phòng luyện đề thực chiến</h2>
                      <p>
                        349 mục từ vựng đầy đủ trong 32 bài học của Workbook, kết hợp 50 câu dịch nguyên văn Handout 01
                        và kho đề thi Đọc – Viết – Nói không giới hạn lượt làm.
                      </p>
                      <div className="s4-quick-actions">
                        <button
                          type="button"
                          className="btn primary"
                          onClick={() => {
                            setPage('units');
                            setUnitId(units.find(u => percent(u.lessons.flatMap(l => l.words)) < 100)?.id ?? 1);
                          }}
                        >
                          Bắt đầu khám phá <Icon name="arrow" size={17} />
                        </button>
                        <button type="button" className="btn secondary" onClick={() => navigate('exam')}>
                          <Icon name="briefcase" size={17} /> Vào phòng luyện đề
                        </button>
                      </div>
                    </div>

                    <div className={`s4-goal-box ${today >= 10 ? 'quest-complete' : ''}`} aria-label="Mục tiêu học hôm nay">
                      <div className="s4-goal-head">
                        <h3>{today >= 10 ? 'Hoàn thành mục tiêu ngày!' : 'Mục tiêu hôm nay'}</h3>
                        <span className="quest-score">{Math.min(today, 10)}<small>/10 lượt</small></span>
                      </div>
                      <p style={{ margin: 0, fontSize: '13.5px' }}>
                        {today >= 10
                          ? 'Bạn đã giữ vững chuỗi học hôm nay. Có thể tiếp tục ôn thêm từ mới.'
                          : 'Dành 3–5 phút ôn 10 thẻ từ đến hạn để ghi nhớ dài hạn.'}
                      </p>
                      <div
                        className="quest-progress"
                        role="progressbar"
                        aria-label="Lượt ôn hôm nay"
                        aria-valuemin={0}
                        aria-valuemax={10}
                        aria-valuenow={Math.min(today, 10)}
                      >
                        <span style={{ width: `${Math.min((today / 10) * 100, 100)}%` }} />
                      </div>
                      <button
                        type="button"
                        className="btn primary"
                        disabled={!due.length}
                        onClick={() => start(due.slice(0, 10), 'flashcard', 'Nhiệm vụ hôm nay')}
                      >
                        {today >= 10 ? 'Học thêm 10 thẻ' : 'Ôn ngay hôm nay'} <Icon name="arrow" size={17} />
                      </button>
                    </div>
                  </section>

                  <div className="stats-grid">
                    {[
                      ['book', 'Từ đã gặp', reviewed, `trên tổng ${words.length} thẻ từ`, 'mint'],
                      ['check', 'Đã ghi nhớ', learned, 'đúng ít nhất 2 lần liên tiếp', 'lavender'],
                      ['repeat', 'Cần ôn hôm nay', due.length, 'từ mới & từ đến hạn ôn', 'peach'],
                      ['chart', 'Lượt ôn hôm nay', today, 'mục tiêu 10 lượt/ngày', 'yellow'],
                    ].map(([icon, label, value, caption, color]) => (
                      <div className="stat" key={label}>
                        <div className="stat-top">
                          <span className="stat-label">{label}</span>
                          <span className={`stat-icon ${color}`}><Icon name={icon} size={18} /></span>
                        </div>
                        <strong>{value}<small>{label === 'Từ đã gặp' ? `/${words.length}` : ''}</small></strong>
                        <span className="stat-caption">{caption}</span>
                      </div>
                    ))}
                  </div>

                  <SectionHeading
                    title="Danh sách học phần (Units)"
                    subtitle="Chọn một chủ đề để học Flashcard hoặc làm bài Quiz kiểm tra."
                    action="Xem tất cả 8 unit"
                    onClick={() => navigate('units')}
                  />
                  <div className="unit-grid">
                    {units.slice(0, 4).map(u => (
                      <UnitCard
                        key={u.id}
                        unit={u}
                        percent={percent(u.lessons.flatMap(l => l.words))}
                        onClick={() => { setPage('units'); setUnitId(u.id); }}
                      />
                    ))}
                  </div>

                  <div className="review-banner">
                    <span className="review-illustration"><Icon name="repeat" size={24} /></span>
                    <div>
                      <h3>Lịch ôn tập ngắt quãng (Spaced Repetition)</h3>
                      <p>Ôn tập đúng thời điểm sắp quên theo chu kỳ 1 · 3 · 7 · 14 · 30 ngày.</p>
                    </div>
                    <button type="button" className="btn primary" onClick={() => start(due.slice(0, 10), 'flashcard', 'Ôn tập hôm nay')}>
                      Ôn 10 từ <Icon name="arrow" size={16} />
                    </button>
                  </div>
                </>
              )}

              {page === 'units' && !unit && (
                <>
                  <PageTitle
                    heading={heading}
                    eyebrow="HỌC PHẦN TỪ VỰNG"
                    title="8 unit, một hành trình"
                    description={`${workbookWords.length} mục từ trong Workbook · 32 bài học · 8 chủ đề chuyên ngành CNTT.`}
                  />
                  <div className="unit-grid">
                    {units.map(u => (
                      <UnitCard
                        key={u.id}
                        unit={u}
                        percent={percent(u.lessons.flatMap(l => l.words))}
                        onClick={() => setUnitId(u.id)}
                      />
                    ))}
                  </div>
                  <p className="source-note">
                    Đầy đủ các mục trong bảng WORD / DEFINITION của 32 lesson. Định nghĩa tiếng Anh giữ theo PDF gốc;
                    nghĩa tiếng Việt được biên soạn bổ sung. Thẻ RAM bổ trợ từ bản đầu được giữ nguyên để bảo toàn tiến độ.
                  </p>
                </>
              )}

              {page === 'units' && unit && (
                <>
                  <button type="button" className="back-link" onClick={() => setUnitId(null)}>← Tất cả unit</button>
                  <PageTitle
                    heading={heading}
                    eyebrow={`UNIT ${String(unit.id).padStart(2, '0')}`}
                    title={unit.title}
                    description={unit.subtitle}
                  />
                  <div className="unit-summary">
                    <span><strong>{unit.lessons.flatMap(l => l.words).length}</strong> từ vựng</span>
                    <span><strong>4</strong> bài học</span>
                    <span><strong>{percent(unit.lessons.flatMap(l => l.words))}%</strong> đã ghi nhớ</span>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => start(unit.lessons.flatMap(l => l.words), 'flashcard', `Unit ${unit.id}: ${unit.title}`)}
                    >
                      Học cả unit <Icon name="arrow" size={17} />
                    </button>
                  </div>
                  <div className="lesson-list">
                    {unit.lessons.map(l => (
                      <section className="lesson" key={l.id}>
                        <div className="lesson-heading">
                          <span className="lesson-id">{l.id}</span>
                          <div>
                            <h2>{l.title}</h2>
                            <p>{l.subtitle} · {l.words.length} từ</p>
                          </div>
                          <span className="lesson-percent">{percent(l.words)}% nhớ</span>
                        </div>
                        <div className="word-chips">
                          {l.words.map(w => <span key={w.id}>{w.term}</span>)}
                        </div>
                        <div className="lesson-actions">
                          <button type="button" className="btn primary" onClick={() => start(l.words, 'flashcard', `${l.id} · ${l.title}`)}>
                            <Icon name="book" size={17} /> Học flashcard
                          </button>
                          <button type="button" className="btn secondary" onClick={() => start(l.words, 'quiz', `${l.id} · ${l.title}`)}>
                            Làm quiz <Icon name="arrow" size={17} />
                          </button>
                        </div>
                      </section>
                    ))}
                  </div>
                </>
              )}

              {page === 'review' && (
                <>
                  <PageTitle
                    heading={heading}
                    eyebrow="SPACED REPETITION"
                    title="Ôn tập từ vựng"
                    description="Từ chưa nhớ sẽ lặp lại sau 10 phút. Từ nhớ đúng được giãn lịch 1, 3, 7, 14 rồi 30 ngày."
                  />
                  <div className="review-options">
                    {[
                      [due, 'repeat', 'Ôn hôm nay', 'Từ mới và từ đã đến hạn ôn tập, tối đa 10 từ mỗi phiên.'],
                      [words.filter(w => progress.cards[w.id]?.streak === 0), 'tool', 'Từ hay quên', 'Những từ bạn đánh dấu chưa nhớ ở lượt gần nhất.'],
                      [words.filter(w => progress.favorites.includes(w.id)), 'star', 'Từ đã lưu', 'Danh sách từ bạn gắn sao để luyện tập riêng.'],
                    ].map(([list, icon, title, desc]) => (
                      <section className="review-option" key={title}>
                        <span className="stat-icon lavender"><Icon name={icon} /></span>
                        <h2>{title}</h2>
                        <p>{desc}</p>
                        <strong>{list.length}<small> từ</small></strong>
                        <button type="button" className="btn primary" disabled={!list.length} onClick={() => start(list.slice(0, 10), 'flashcard', title)}>
                          Học flashcard
                        </button>
                        <button type="button" className="btn secondary" disabled={!list.length} onClick={() => start(list.slice(0, 10), 'quiz', title)}>
                          Làm quiz
                        </button>
                      </section>
                    ))}
                  </div>
                  <div className="notice">
                    “Đã ghi nhớ” nghĩa là trả lời đúng ít nhất 2 lần liên tiếp. Cả Flashcard và Quiz đều cập nhật chung lịch ôn.
                  </div>
                </>
              )}

              {page === 'library' && (
                <>
                  <PageTitle
                    heading={heading}
                    eyebrow="SỔ TỪ VỰNG · 350 MỤC"
                    title="Từ điển của bạn"
                    description="Tìm nhanh bằng tiếng Anh hoặc tiếng Việt không dấu, gắn sao từ cần chú ý."
                  />
                  <WordLibrary progress={progress} onFavorite={favorite} />
                </>
              )}

              {page === 'translation' && <TranslationPractice />}
              {page === 'exam' && <ExamPractice />}

              {page === 'settings' && (
                <>
                  <PageTitle
                    heading={heading}
                    eyebrow="THIẾT LẬP & DỮ LIỆU"
                    title="Cài đặt & học offline"
                    description="Không cần đăng nhập. Mọi tiến độ học, bản nháp và ghi âm lưu trực tiếp trên trình duyệt của bạn."
                  />

                  <section className="settings-card">
                    <h2>Chế độ giao diện</h2>
                    <p>Mặc định dùng nền sáng học thuật kiểu STUDY4 dễ đọc văn bản dài; bạn có thể chuyển sang Chế độ Tối khi học ban đêm.</p>
                    <div className="theme-Segment" role="group" aria-label="Chế độ giao diện">
                      {[['light', 'sun', 'Chế độ Sáng'], ['dark', 'moon', 'Chế độ Tối'], ['auto', 'sliders', 'Theo thiết bị']].map(([key, icon, label]) => (
                        <button
                          key={key}
                          type="button"
                          className={`btn ${theme === key ? 'primary' : 'secondary'}`}
                          aria-pressed={theme === key}
                          onClick={() => setTheme(key)}
                        >
                          <Icon name={icon} size={17} /> {label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="settings-card">
                    <h2>Cài ứng dụng &amp; học offline</h2>
                    <p>
                      {offlineReady
                        ? 'Ứng dụng đã lưu bộ nhớ offline trên trình duyệt này — mở được ngay cả khi tắt mạng.'
                        : import.meta.env.DEV
                          ? 'Bạn đang chạy môi trường phát triển. Chạy npm run build rồi npm run preview để kiểm tra offline.'
                          : 'Đang chuẩn bị bộ nhớ offline. Lần đầu cần mở qua HTTPS khi có kết nối mạng.'}
                    </p>
                    {pwaError && <p className="error-text" role="alert">{pwaError}</p>}
                    {installPrompt && (
                      <button type="button" className="btn primary" onClick={installApp}>
                        <Icon name="download" size={17} /> Cài IT Words
                      </button>
                    )}
                    <ol>
                      <li><strong>Android:</strong> mở đường dẫn HTTPS bằng Chrome → menu ⋮ → Cài ứng dụng / Thêm vào màn hình chính.</li>
                      <li><strong>iPhone:</strong> mở bằng Safari → Chia sẻ → Thêm vào Màn hình chính.</li>
                      <li>Mở ứng dụng đã cài khi có mạng, chờ nhãn “Sẵn sàng offline”, sau đó có thể học ở chế độ máy bay.</li>
                    </ol>
                  </section>

                  <section className="settings-card">
                    <h2>Sao lưu &amp; khôi phục tiến độ</h2>
                    <p>Xuất tệp JSON để chuyển sang máy khác hoặc lưu dự phòng trước khi xóa dữ liệu trình duyệt.</p>
                    <div className="button-row">
                      <button type="button" className="btn primary" onClick={exportBackup}>
                        <Icon name="download" size={17} /> Xuất bản sao
                      </button>
                      <button type="button" className="btn secondary" onClick={() => fileInput.current.click()}>
                        <Icon name="upload" size={17} /> Nhập bản sao
                      </button>
                    </div>
                    <input ref={fileInput} type="file" accept=".json,application/json" onChange={importBackup} hidden />
                    {!canSave && (
                      <button type="button" className="btn secondary" onClick={() => { setCanSave(true); setWarning(''); }}>
                        Cho phép lưu tiến độ mới
                      </button>
                    )}
                  </section>

                  <SpeechSettings />

                  <section className="settings-card">
                    <h2>Về nguồn học liệu</h2>
                    <p>
                      {workbookWords.length} mục từ đầy đủ trong bảng từ vựng của 8 unit, 32 lesson thuộc{' '}
                      <em>Workbook of English for Information Technology</em> (2016) kèm số trang đối chiếu và 1 thẻ RAM bổ trợ.
                    </p>
                  </section>

                  <section className="settings-card danger-zone">
                    <h2>Đặt lại tiến độ</h2>
                    <p>Xóa lịch sử ôn tập từ vựng và các từ gắn sao trên thiết bị này. Ngân hàng từ vựng vẫn giữ nguyên.</p>
                    {resetting ? (
                      <div className="button-row">
                        <button
                          type="button"
                          className="btn danger"
                          onClick={() => {
                            setProgress(emptyProgress());
                            setCanSave(true);
                            setWarning('');
                            setResetting(false);
                            setToast('Đã đặt lại tiến độ.');
                          }}
                        >
                          Xác nhận xóa tiến độ
                        </button>
                        <button type="button" className="btn secondary" onClick={() => setResetting(false)}>Hủy</button>
                      </div>
                    ) : (
                      <button type="button" className="btn secondary" onClick={() => setResetting(true)}>Đặt lại tiến độ</button>
                    )}
                  </section>
                </>
              )}
            </>
          )}

          <footer className="page-footer">
            <span>IT Words · Luyện từ vựng &amp; đề thi tiếng Anh CNTT</span>
            <span>8 unit · {words.length} từ · Offline PWA</span>
          </footer>
        </div>
      </main>

      {toast && (
        <div className="toast" role="status">
          {toast}
          <button type="button" aria-label="Đóng thông báo" onClick={() => setToast('')}>
            <Icon name="x" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

function PageTitle({ heading, eyebrow, title, description }) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1 tabIndex={-1} ref={heading}>{title}</h1>
        <p>{description}</p>
      </div>
    </div>
  );
}

function SectionHeading({ title, subtitle, action, onClick }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <button type="button" className="text-button" onClick={onClick}>
        {action} <Icon name="arrow" size={16} />
      </button>
    </div>
  );
}

function UnitCard({ unit, percent, onClick }) {
  return (
    <button type="button" className="unit-card" onClick={onClick}>
      <div className="unit-card-top">
        <span className="unit-icon"><Icon name={unit.icon} size={22} /></span>
        <span className="unit-number">UNIT {String(unit.id).padStart(2, '0')}</span>
        <span className="unit-open"><Icon name={percent === 100 ? 'check' : 'arrow'} size={18} /></span>
      </div>
      <h3>{unit.title}</h3>
      <p>{unit.subtitle}</p>
      <div className="unit-meta">
        <span>4 bài học · {unit.lessons.flatMap(l => l.words).length} từ</span>
        <span>{percent}% ghi nhớ</span>
      </div>
      <div className="progress-track"><span style={{ width: `${percent}%` }} /></div>
      <span className="unit-cta">
        {percent === 100 ? 'Ôn tập lại' : percent > 0 ? 'Học tiếp' : 'Vào học ngay'} <Icon name="arrow" size={15} />
      </span>
    </button>
  );
}
