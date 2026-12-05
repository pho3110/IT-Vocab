import { useCallback, useEffect, useRef, useState } from 'react';
import { EXAM_STORAGE_KEY, bankCounts, createExam, objectiveQuestions, gradeObjective, restoreExam, countWords } from './exam.js';
import ExamRecorder from './ExamRecorder.jsx';
import ExamMatching from './ExamMatching.jsx';

function readSaved() {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    return { saved: raw ? restoreExam(raw) : null, error: '' };
  } catch {
    return {
      saved: null,
      error: 'Không đọc được bản nháp đề thi. Dữ liệu cũ chưa bị ghi đè; bạn có thể tải bản nháp cũ xuống trước khi tạo đề mới.',
    };
  }
}

const rubrics = {
  writing: [
    'Dịch đủ ý chính và dùng đúng thuật ngữ IT.',
    'Email dùng đủ các bước đề bài yêu cầu.',
    'Có lời chào, trình tự rõ ràng, lời kết và đúng khoảng từ.',
    'Ngữ pháp, chính tả và cách diễn đạt phù hợp.',
  ],
  speaking: [
    'Trả lời đúng câu hỏi và đưa ví dụ cụ thể.',
    'Sắp xếp ý rõ ràng, nối câu tự nhiên.',
    'Dùng đúng từ vựng IT và ngữ pháp.',
    'Nghe lại để kiểm tra phát âm, độ trôi chảy và âm lượng.',
  ],
};

export default function ExamPractice() {
  const [initial] = useState(readSaved);
  const [exam, setExam] = useState(initial.saved?.exam || null);
  const [answers, setAnswers] = useState(initial.saved?.answers || {});
  const [submitted, setSubmitted] = useState(initial.saved?.submitted || false);
  const [section, setSection] = useState('reading');
  const [speakingIndex, setSpeakingIndex] = useState(0);
  const [dialogueRole, setDialogueRole] = useState(0);
  const [busy, setBusy] = useState(false);
  const onBusy = useCallback(value => setBusy(value), []);
  const [warning, setWarning] = useState(initial.error);
  const [saveError, setSaveError] = useState('');
  const [confirm, setConfirm] = useState('');
  const title = useRef(null);
  const [checks, setChecks] = useState({});

  useEffect(() => {
    if (!exam || warning) return;
    try {
      localStorage.setItem(
        EXAM_STORAGE_KEY,
        JSON.stringify({ version: exam.bankVersion, seed: exam.seed, startedAt: exam.startedAt, answers, submitted })
      );
      setSaveError('');
    } catch {
      setSaveError('Không lưu được bài thi. Hãy tải bài làm về trước khi đóng trang.');
    }
  }, [exam, answers, submitted, warning]);

  function newExam() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const next = createExam(seed);
    setExam(next);
    setAnswers({});
    setSubmitted(false);
    setSection('reading');
    setSpeakingIndex(0);
    setWarning('');
    setSaveError('');
    setConfirm('');
    setChecks({});
    title.current?.focus();
    window.scrollTo({ top: 0 });
  }

  function download(raw = false) {
    const data = raw
      ? localStorage.getItem(EXAM_STORAGE_KEY) || ''
      : JSON.stringify(
          { version: exam.bankVersion, seed: exam.seed, startedAt: exam.startedAt, code: exam.code, answers, submitted },
          null,
          2
        );
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = raw ? 'de-thi-ban-nhap-cu.json' : `de-thi-${exam.code}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const update = (id, value) => {
    if (!submitted) setAnswers(current => ({ ...current, [id]: value }));
  };

  function jumpToQuestion(num) {
    if (section !== 'reading') {
      setSection('reading');
      requestAnimationFrame(() => {
        document.getElementById(`exam-item-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } else {
      document.getElementById(`exam-item-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const score = exam ? gradeObjective(exam, answers) : null;
  const objective = exam ? objectiveQuestions(exam) : [];

  function renderChoice(question, number) {
    return (
      <fieldset id={`exam-item-${number}`} className="exam-question" key={question.id}>
        <legend>
          <span>{number}</span> {question.prompt}
        </legend>
        <div className="exam-options">
          {question.options.map((option, index) => (
            <label
              key={option}
              className={`${answers[question.id] === option ? 'selected' : ''} ${submitted && option === question.answer ? 'correct' : ''} ${submitted && answers[question.id] === option && option !== question.answer ? 'incorrect' : ''}`}
            >
              <input
                type="radio"
                name={question.id}
                value={option}
                checked={answers[question.id] === option}
                disabled={submitted}
                onChange={() => update(question.id, option)}
              />
              <span>{String.fromCharCode(65 + index)}.</span>
              <span>{option}</span>
            </label>
          ))}
        </div>
        {submitted && (
          <div className="exam-feedback">
            <strong>
              {answers[question.id] === question.answer ? 'Đúng' : answers[question.id] ? 'Chưa đúng' : 'Chưa trả lời'} · {question.answer}
            </strong>
            <p>{question.explanation}</p>
            <small>{question.source}</small>
          </div>
        )}
      </fieldset>
    );
  }

  const speak = exam?.speaking[speakingIndex];

  return (
    <div className="exam-practice">
      <div className="page-title">
        <div>
          <span className="eyebrow">PHÒNG LUYỆN ĐỀ · ĐỌC · VIẾT · NÓI</span>
          <h1 ref={title} tabIndex={-1}>Đề thi tổng hợp</h1>
          <p>Trộn ngẫu nhiên từ đề Unit 2–7, Phiếu Tổng Ôn Unit 1–8, Handout 01 và ngân hàng Speaking. Không giới hạn thời gian.</p>
        </div>
      </div>

      {warning && (
        <div className="notice warning" role="alert">
          {warning}
          <button type="button" className="btn secondary" onClick={() => download(true)}>Tải bản nháp cũ</button>
        </div>
      )}
      {saveError && <p className="notice warning" role="alert">{saveError}</p>}

      {!exam ? (
        <>
          <section className="settings-card">
            <h2>Cấu trúc bài thi thử (Mock Test)</h2>
            <p>
              Mỗi lần tạo sẽ sinh một mã đề riêng gồm: 20 câu Từ vựng/Ngữ pháp · 2 bài Đọc hiểu (10 câu) · 5 câu Dịch viết ·
              1 bài Email · 3 nhóm câu hỏi Nói · 1 thẻ Hội thoại hai vai.
            </p>
            <div className="exam-bank-stats">
              {[
                [bankCounts.language, 'từ vựng/ngữ pháp'],
                [bankCounts.passages, 'bài đọc hiểu'],
                [bankCounts.translations, 'câu dịch'],
                [bankCounts.email, 'đề email'],
                [bankCounts.speaking, 'nhóm câu nói'],
                [bankCounts.dialogues, 'thẻ hội thoại'],
              ].map(([n, label]) => (
                <span key={label}>
                  <strong>{n}</strong>
                  {label}
                </span>
              ))}
            </div>
            <button type="button" className="btn primary" onClick={newExam}>Tạo đề trộn &amp; bắt đầu</button>
          </section>
          <div className="notice">
            30 câu khách quan được chấm điểm tự động ngay khi bấm nộp. Phần Viết và Nói cung cấp đáp án mẫu kèm bảng tiêu chí tự đánh giá; bài làm tự lưu cục bộ trên trình duyệt.
          </div>
        </>
      ) : (
        <>
          <section className="settings-card exam-toolbar">
            <div>
              <span className="eyebrow">MÃ ĐỀ #{exam.code}</span>
              <h2>{submitted ? 'Kết quả bài làm' : 'Đang làm bài thi'}</h2>
              <p>Đã hoàn thành {objective.filter(q => answers[q.id]).length}/30 câu trắc nghiệm khách quan</p>
            </div>
            <div className="button-row">
              <button type="button" className="btn secondary" disabled={busy} onClick={() => download()}>Tải bài làm</button>
              <button type="button" className="btn secondary" disabled={busy} onClick={() => setConfirm('new')}>Trộn đề mới</button>
              {!submitted && (
                <button type="button" className="btn primary" disabled={busy} onClick={() => setConfirm('submit')}>
                  Nộp bài
                </button>
              )}
            </div>
          </section>

          {confirm && (
            <div className="notice warning" role="alert">
              <p>
                {confirm === 'new'
                  ? 'Tạo đề mới sẽ thay thế bản nháp hiện tại. Hãy tải bài làm và bản ghi âm cần giữ trước khi tiếp tục.'
                  : 'Nộp bài để chấm điểm 30 câu khách quan và mở toàn bộ đáp án giải chi tiết?'}
              </p>
              <div className="button-row">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    if (confirm === 'new') newExam();
                    else { setSubmitted(true); setConfirm(''); }
                  }}
                >
                  Xác nhận
                </button>
                <button type="button" className="btn secondary" onClick={() => setConfirm('')}>Hủy</button>
              </div>
            </div>
          )}

          {submitted && (
            <section className="settings-card exam-result" role="status">
              <h2>Điểm phần khách quan: {score.score}/10 ({score.correct}/{score.total} câu đúng)</h2>
              <p>Đây là điểm của phần Từ vựng, Ngữ pháp và Đọc hiểu; chưa phải điểm tổng ba kỹ năng.</p>
              <p>Chuyển sang phần Viết và Nói để đối chiếu bài mẫu, nghe lại bản thu âm và tự kiểm tra theo rubric.</p>
            </section>
          )}

          <div className="exam-tabs" role="group" aria-label="Kỹ năng trong đề thi">
            {[['reading', 'Đọc'], ['writing', 'Viết'], ['speaking', 'Nói']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                aria-pressed={section === key}
                className={`btn ${section === key ? 'primary' : 'secondary'}`}
                onClick={() => setSection(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {busy && <p className="notice">Hãy dừng ghi âm và chờ lưu xong trước khi chuyển câu hoặc đổi phần.</p>}

          <div className={section === 'reading' ? 's4-exam-layout' : undefined}>
            <div className="s4-exam-main">
              {section === 'reading' && (
                <>
                  <section className="settings-card">
                    <h2>Phần 1 · Từ vựng &amp; Ngữ pháp</h2>
                    <ExamMatching questions={exam.language.slice(0, 5)} answers={answers} submitted={submitted} onAnswer={update} />
                    <h3 className="exam-choice-heading">B. Chọn đáp án đúng (Câu 6–20)</h3>
                    {exam.language.slice(5).map((q, index) => renderChoice(q, index + 6))}
                  </section>

                  {exam.reading.map((passage, index) => (
                    <section key={passage.id} className="settings-card">
                      <h2>Bài đọc {index + 1} · {passage.title}</h2>
                      <p className="exam-source">{passage.source}</p>
                      <div className="s4-reading-split">
                        <div className="exam-passage" lang="en">
                          {passage.text.split('\n\n').map((paragraph, i) => (
                            <p key={i}>{paragraph}</p>
                          ))}
                        </div>
                        <div className="s4-reading-questions">
                          {passage.questions.map((q, i) => renderChoice(q, 21 + index * 5 + i))}
                        </div>
                      </div>
                    </section>
                  ))}
                </>
              )}

              {section === 'writing' && (
                <>
                  <section className="settings-card">
                    <h2>Viết · Dịch câu sang tiếng Việt</h2>
                    {exam.translations.map((q, i) => (
                      <div key={q.id} className="exam-written">
                        <h3>Câu {31 + i}</h3>
                        <p className="translation-source" lang="en">{q.prompt}</p>
                        <label htmlFor={`exam-${q.id}`}>Bản dịch của bạn</label>
                        <textarea
                          id={`exam-${q.id}`}
                          rows={4}
                          maxLength={4000}
                          disabled={submitted}
                          value={answers[q.id] || ''}
                          onChange={event => update(q.id, event.target.value)}
                        />
                        {submitted && (
                          <div className="exam-feedback">
                            <strong>Bản dịch tham khảo</strong>
                            <p>{q.reference}</p>
                            <small>{q.source}</small>
                          </div>
                        )}
                      </div>
                    ))}
                  </section>

                  <section className="settings-card">
                    <h2>Viết email công việc</h2>
                    <p lang="en">{exam.email.prompt}</p>
                    <ul lang="en">
                      {exam.email.steps.map(step => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                    <label htmlFor="exam-email">Email của bạn</label>
                    <textarea
                      id="exam-email"
                      rows={10}
                      maxLength={16000}
                      lang="en"
                      disabled={submitted}
                      value={answers[exam.email.id] || ''}
                      onChange={event => update(exam.email.id, event.target.value)}
                    />
                    <p>{countWords(answers[exam.email.id])} từ · Mục tiêu {exam.email.minWords}–{exam.email.maxWords} từ</p>
                    {submitted && (
                      <div className="exam-feedback">
                        <strong>Email tham khảo</strong>
                        <p className="exam-sample" lang="en">{exam.email.sample}</p>
                        <small>{exam.email.source} · Bài mẫu do trợ lý biên soạn</small>
                      </div>
                    )}
                  </section>
                </>
              )}

              {section === 'speaking' && (
                <section className="settings-card">
                  <h2>Nói · Trả lời bằng tiếng Anh</h2>
                  <p>Chuẩn bị dàn ý ngắn, ghi âm câu trả lời để tự nghe lại độ trôi chảy và phát âm.</p>
                  <div className="exam-tabs">
                    {exam.speaking.map((q, index) => (
                      <button
                        key={q.id}
                        type="button"
                        disabled={busy}
                        className={`btn ${speakingIndex === index ? 'primary' : 'secondary'}`}
                        aria-pressed={speakingIndex === index}
                        onClick={() => setSpeakingIndex(index)}
                      >
                        {q.kind === 'dialogue' ? 'Hội thoại' : `Câu nói ${index + 1}`}
                      </button>
                    ))}
                  </div>
                  <h3 lang="en">{speak.prompt}</h3>
                  <p className="exam-source">{speak.source}</p>

                  {speak.kind === 'dialogue' && (
                    <>
                      <p>Chọn vai để luyện tập hội thoại hai chiều, sau đó đổi vai.</p>
                      <div className="exam-role-tabs" role="group" aria-label="Vai hội thoại">
                        {speak.roles.map(([role], i) => (
                          <button
                            type="button"
                            className={dialogueRole === i ? 'btn primary' : 'btn secondary'}
                            key={role}
                            aria-pressed={dialogueRole === i}
                            onClick={() => setDialogueRole(i)}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                      <div className="exam-passage" lang="en">
                        <h4>{speak.roles[dialogueRole][0]}</h4>
                        <ul>
                          {speak.roles[dialogueRole][1].map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  <label htmlFor="exam-speaking-notes">Dàn ý của bạn</label>
                  <textarea
                    id="exam-speaking-notes"
                    rows={4}
                    maxLength={4000}
                    disabled={submitted}
                    value={answers[speak.id] || ''}
                    onChange={event => update(speak.id, event.target.value)}
                  />
                  <ExamRecorder key={`${exam.id}-${speak.id}`} recordKey={`${exam.id}-${speak.id}`} disabled={false} onBusy={onBusy} />
                  {submitted && (
                    <div className="exam-feedback">
                      <strong>Gợi ý trả lời (có thể thay bằng trải nghiệm của bạn)</strong>
                      <p className="exam-sample" lang="en">{speak.sample}</p>
                    </div>
                  )}
                </section>
              )}

              {submitted && section !== 'reading' && (
                <section className="settings-card">
                  <h2>Bảng tiêu chí tự đánh giá phần {section === 'writing' ? 'Viết' : 'Nói'}</h2>
                  <p>Đánh dấu các tiêu chí bạn đã đạt được. Phần này dùng để tự rà soát, không tính gộp vào điểm khách quan.</p>
                  {rubrics[section].map((text, index) => (
                    <label className="exam-rubric" key={text}>
                      <input
                        type="checkbox"
                        checked={!!checks[`${section}-${index}`]}
                        onChange={event => setChecks(value => ({ ...value, [`${section}-${index}`]: event.target.checked }))}
                      />
                      {text}
                    </label>
                  ))}
                </section>
              )}
            </div>

            {section === 'reading' && (
              <aside className="s4-palette" aria-label="Bảng câu hỏi trắc nghiệm">
                <h3>Bảng câu hỏi</h3>
                <p className="s4-palette-sub">Bấm vào số câu để chuyển nhanh</p>

                {[
                  ['Nối từ (1–5)', 0, 5],
                  ['Trắc nghiệm (6–20)', 5, 20],
                  ['Bài đọc 1 (21–25)', 20, 25],
                  ['Bài đọc 2 (26–30)', 25, 30],
                ].map(([label, from, to]) => (
                  <div className="s4-palette-section" key={label}>
                    <span className="s4-palette-label">{label}</span>
                    <div className="s4-palette-grid">
                      {objective.slice(from, to).map((q, idx) => {
                        const num = from + idx + 1;
                        const hasAns = Boolean(answers[q.id]);
                        const statusClass = submitted
                          ? answers[q.id] === q.answer
                            ? 'correct'
                            : 'incorrect'
                          : hasAns
                            ? 'answered'
                            : '';
                        return (
                          <button
                            key={q.id}
                            type="button"
                            className={`s4-palette-btn ${statusClass}`}
                            aria-label={`Câu ${num}`}
                            onClick={() => jumpToQuestion(num)}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </aside>
            )}
          </div>
        </>
      )}
    </div>
  );
}
