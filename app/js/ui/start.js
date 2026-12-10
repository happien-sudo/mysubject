import { html } from './dom.js';
import { YEARS } from '../config.js';

const GRADE_OF = (year) => {
  const now = new Date();
  const schoolYear = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
  const grade = schoolYear - Number(year) + 1;
  return grade >= 1 && grade <= 3 ? `지금 ${grade}학년` : '';
};

const SAMPLE = {
  '2-1': ['대수', '물리학', '화학', ''],
  '2-2': ['미적분Ⅰ', '', '', ''],
  '3-1': ['', '', '', ''],
  '3-2': ['', '', '', ''],
};

export function startView({ year, hasSaved }) {
  return html`
  <div class="wrap">
    <section class="start">
      <div>
        <h1>내 진로에 맞는 2·3학년 선택과목을 미리 짜 보세요</h1>
        <p class="start__lead">희망 대학·학과가 꼽은 핵심과목과 권장과목을 보면서 우리 학교 편제표대로 과목을 고르고, 담임 선생님 상담에 가져갈 한 장을 출력해요.</p>
        <form class="start__form" id="start-form">
          <fieldset>
            <legend>입학한 해를 골라 주세요</legend>
            <div class="years">
              ${YEARS.map((y) => html`<label class="year">
                <input type="radio" name="year" value="${y}" ${y === year ? html`checked` : ''}>
                <span><strong class="year__num">${y}</strong><span class="year__label">년 입학</span><small>${GRADE_OF(y) || '입학 예정'}</small></span>
              </label>`)}
            </div>
          </fieldset>
          <div class="actions">
            <button class="btn btn--primary" type="submit" ${year ? '' : html`disabled`}>시작하기</button>
            ${hasSaved ? html`<span class="start__resume">고르던 내용이 이 기기에 남아 있어요. 시작하면 이어서 할 수 있어요.</span>` : ''}
          </div>
        </form>
        <div class="facts">
          <div class="fact"><strong>192학점</strong><span>3년 동안 채우면 졸업</span></div>
          <div class="fact"><strong>택N</strong><span>선택군에서 N과목을 내가 고름</span></div>
          <div class="fact"><strong>A4 한 장</strong><span>담임 상담에 가져가요</span></div>
        </div>
      </div>
      <aside class="board" aria-label="완성하면 이런 과목표가 만들어져요">
        <p class="board__title">완성하면 만들어지는 내 과목표</p>
        <div class="board__grid">
          ${Object.entries(SAMPLE).map(([k, slots]) => html`<div class="board__col">
            <h3>${k.replace('-', '학년 ')}학기</h3>
            ${slots.map((s) => (s ? html`<div class="board__slot board__slot--fill">${s}</div>` : html`<div class="board__slot"></div>`))}
          </div>`)}
        </div>
        <p class="board__note"><span class="board__chalk" aria-hidden="true"></span>학과를 고르고 학기별 선택군을 채우면 상담용 한 장이 완성돼요.</p>
      </aside>
    </section>
  </div>`;
}
