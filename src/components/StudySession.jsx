import { useEffect, useRef, useState } from 'react';
import { words, wordById } from '../data.js';
import { SpeechReset, useReadWord } from '../speech.jsx';
import { quizOptions } from '../study.js';
import Icon, { WordSource } from './Icon.jsx';

function SessionCelebration() {
  const [burst, setBurst] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBurst(false), 1200);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="session-celebration" aria-hidden="true">
      <span className="celebration-symbol">✓</span>
      {burst && (
        <span className="celebration-stars">
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              style={{
                '--burst-x': `${Math.cos(i * Math.PI / 4) * 68}px`,
                '--burst-y': `${Math.sin(i * Math.PI / 4) * 50}px`,
              }}
            >
              ✦
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

export default function StudySession({ session, progress, onAnswer, onFavorite, onExit, onRestart, heading }) {
  const readWord = useReadWord();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState([]);
  const [options, setOptions] = useState(() => quizOptions(session.words[0], words));
  const [leaving, setLeaving] = useState(false);
  const answerLock = useRef(false);
  const card = useRef(null);
  const word = session.words[index];
  const finished = index >= session.words.length;

  function next() {
    answerLock.current = false;
    setIndex(i => i + 1);
    setFlipped(false);
    setSelected(null);
    if (session.words[index + 1]) setOptions(quizOptions(session.words[index + 1], words));
    requestAnimationFrame(() => card.current?.focus());
  }

  function mark(remembered) {
    if (answerLock.current) return;
    answerLock.current = true;
    onAnswer(word.id, remembered);
    setResults(r => [...r, { id: word.id, correct: remembered }]);
    next();
  }

  function choose(option) {
    if (answerLock.current) return;
    answerLock.current = true;
    setSelected(option);
    const correct = option === word.meaning;
    if (correct) readWord(word);
    onAnswer(word.id, correct);
    setResults(r => [...r, { id: word.id, correct }]);
  }

  const wrong = results.filter(r => !r.correct).map(r => wordById[r.id]);
  const streak = results.reduce((count, result) => (result.correct ? count + 1 : 0), 0);
  const streakMilestone = streak >= 5 ? Math.floor(streak / 5) * 5 : streak >= 3 ? 3 : 0;

  return (
    <div className="study-page">
      <button type="button" className="back-link" onClick={() => (finished ? onExit() : setLeaving(true))}>
        ← Trở về bài học
      </button>

      {leaving && (
        <div className="notice warning">
          <span>Kết thúc phiên học? Các câu đã trả lời được lưu.</span>
          <button type="button" onClick={onExit}>Kết thúc</button>
          <button type="button" onClick={() => setLeaving(false)}>Học tiếp</button>
        </div>
      )}

      <div className="page-title">
        <div>
          <span className="eyebrow">{session.mode === 'quiz' ? 'LUYỆN TẬP QUIZ' : 'FLASHCARDS'}</span>
          <h1 tabIndex={-1} ref={heading}>{session.label}</h1>
          <p>{session.mode === 'quiz' ? 'Chọn nghĩa tiếng Việt đúng của thuật ngữ.' : 'Nhớ nghĩa trước khi lật thẻ để tối ưu ghi nhớ ngắt quãng.'}</p>
        </div>
      </div>

      {finished ? (
        <section className="session-result">
          <SessionCelebration />
          <h2>Thêm một bước tiến!</h2>
          <p>
            Bạn nhớ đúng <strong>{results.filter(r => r.correct).length}/{results.length}</strong> từ trong phiên này.
          </p>
          <div className="result-track">
            <span style={{ width: `${(results.filter(r => r.correct).length / results.length) * 100}%` }} />
          </div>
          <p className="fine-print">Hệ thống Spaced Repetition đã tự động xếp lịch ôn tiếp theo.</p>
          <div className="button-row">
            {!!wrong.length && (
              <button type="button" className="btn primary" onClick={() => onRestart(wrong, session.mode)}>
                Luyện lại {wrong.length} từ chưa nhớ
              </button>
            )}
            <button type="button" className="btn secondary" onClick={() => onRestart(session.words, session.mode)}>Học lại</button>
            <button type="button" className="btn secondary" onClick={onExit}>Về bài học</button>
          </div>
          {!!wrong.length && (
            <div className="wrong-list">
              {wrong.map(w => (
                <div key={w.id}>
                  <strong>{w.term}</strong>
                  <span>{w.meaning}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="session-progress">
            <span>Thẻ {index + 1} / {session.words.length}</span>
            <span>{Math.round((index / session.words.length) * 100)}% hoàn thành</span>
          </div>
          <div className="progress-track session-track">
            <span style={{ width: `${(index / session.words.length) * 100}%` }} />
          </div>

          <div className="streak-slot" role="status" aria-live="polite" aria-atomic="true">
            {streak >= 3 && (
              <span className="streak-badge" key={streakMilestone}>
                <span aria-hidden="true">🔥</span> {streak >= 5 ? 'Tuyệt lắm!' : 'Đang vào guồng!'} · {streak} từ đúng liên tiếp
              </span>
            )}
          </div>

          <SpeechReset value={word.id} />

          <div className="study-card-wrapper" key={word.id}>
            <button
              type="button"
              className={`favorite-button card-favorite ${progress.favorites.includes(word.id) ? 'saved' : ''}`}
              aria-label={`${progress.favorites.includes(word.id) ? 'Bỏ lưu' : 'Lưu'} từ ${word.term}`}
              aria-pressed={progress.favorites.includes(word.id)}
              onClick={() => onFavorite(word.id)}
            >
              <Icon name="star" />
            </button>

            {session.mode === 'flashcard' ? (
              <button
                type="button"
                ref={card}
                className={`flashcard ${flipped ? 'flipped' : ''}`}
                aria-label={flipped ? 'Ẩn nghĩa và xem lại từ' : 'Lật thẻ để xem nghĩa'}
                aria-pressed={flipped}
                onClick={() => { setFlipped(value => !value); readWord(word); }}
              >
                <span className="flashcard-inner">
                  <span className="flashcard-face flashcard-front" aria-hidden={flipped}>
                    <WordSource word={word} card />
                    <span className="flash-side-label">MẶT TRƯỚC · THUẬT NGỮ</span>
                    <span className="flash-term">
                      {word.term}
                      <small className="flash-pos">({word.partOfSpeech})</small>
                    </span>
                    <span className="card-prompt">Hãy thử nhớ nghĩa tiếng Việt trước khi lật thẻ</span>
                    <span className="flip-hint"><Icon name="repeat" size={16} /> Bấm để lật thẻ &amp; nghe phát âm</span>
                  </span>
                  <span className="flashcard-face flashcard-back" aria-hidden={!flipped}>
                    <WordSource word={word} card />
                    <span className="flash-side-label">MẶT SAU · ĐỊNH NGHĨA</span>
                    <span className="flash-answer">
                      <strong>{word.meaning}</strong>
                      <span>{word.definition}</span>
                    </span>
                    <span className="flip-hint"><Icon name="repeat" size={16} /> Bấm để xem lại thuật ngữ</span>
                  </span>
                </span>
              </button>
            ) : (
              <div className="quiz-card" ref={card} tabIndex={-1}>
                <WordSource word={word} card />
                <h2>{word.term} <small className="part-of-speech">({word.partOfSpeech})</small></h2>
                <p>Chọn đáp án tiếng Việt chính xác bên dưới</p>
              </div>
            )}
          </div>

          {session.mode === 'flashcard' ? (
            <>
              <div className="rating-buttons">
                <button type="button" className="btn secondary" onClick={() => mark(false)}>
                  <Icon name="repeat" size={17} /> Chưa nhớ
                </button>
                <button type="button" className="btn primary" onClick={() => mark(true)}>
                  <Icon name="check" size={17} /> Đã nhớ
                </button>
              </div>
              <p className="study-tip">
                {flipped
                  ? 'Chọn "Chưa nhớ" để ôn lại sau 10 phút, hoặc "Đã nhớ" để giãn lịch 1–30 ngày.'
                  : 'Bạn có thể chấm ngay ở mặt trước hoặc bấm vào thẻ để xem định nghĩa và nghe đọc.'}
              </p>
            </>
          ) : (
            <>
              <div className="quiz-options" key={word.id}>
                {options.map((option, i) => (
                  <button
                    key={option}
                    type="button"
                    disabled={selected !== null}
                    className={`quiz-option ${selected !== null && option === word.meaning ? 'correct' : ''} ${selected === option && option !== word.meaning ? 'incorrect' : ''}`}
                    onClick={() => choose(option)}
                  >
                    <span className="option-letter">{'ABCD'[i]}</span>
                    <span>{option}</span>
                    {selected !== null && option === word.meaning && <Icon name="check" />}
                    {selected === option && option !== word.meaning && <Icon name="x" />}
                  </button>
                ))}
              </div>
              {selected !== null && (
                <div className="quiz-feedback" role="status">
                  <strong>{selected === word.meaning ? 'Chính xác!' : `Đáp án đúng: ${word.meaning}`}</strong>
                  <p>{word.definition}</p>
                  <button type="button" className="btn primary" onClick={next}>
                    {index === session.words.length - 1 ? 'Xem kết quả' : 'Từ tiếp theo'}
                    <Icon name="arrow" size={17} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
