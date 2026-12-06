import { html } from './dom.js';
import { groupStatus } from '../selection.js';
import { sheetView } from './sheet.js';
import { semesterLabel } from './chooser.js';
import { checksPanel } from './chooser.js';

export function reviewView(ctx) {
  const { curriculum, selection, student, check } = ctx;
  const todo = groupStatus(selection, curriculum).filter((g) => !g.ok);
  const ready = todo.length === 0;
  return html`<div class="wrap">
    <div class="page-head">
      <div>
        <h1>확인하고 출력해요</h1>
        <p>학번과 이름을 적고, 빠진 선택군이 없는지 확인한 뒤 출력하세요. 출력한 종이를 담임 선생님 상담에 가져가면 돼요.</p>
      </div>
    </div>
    <div class="review">
      <div class="review__side">
        <form class="panel" id="student-form" autocomplete="off">
          <div class="field"><label for="sid">학번</label><input class="input" id="sid" name="studentId" inputmode="numeric" maxlength="10" value="${student.id}" placeholder="예: 10305"></div>
          <div class="field"><label for="sname">이름</label><input class="input" id="sname" name="studentName" maxlength="20" value="${student.name}"></div>
        </form>
        <div class="panel">
          ${ready ? html`<p class="ok-line">모든 선택군을 다 골랐어요.</p>` : html`
            <p><strong>아직 덜 고른 선택군이 ${todo.length}개 있어요.</strong></p>
            <ul class="todo">${todo.map((g) => html`<li><a href="#choose" data-action="goto-tab" data-tab="${g.semester}">${semesterLabel(g.semester)} 선택군 ${g.id.split('-')[2]}</a> ${g.chosen}/${g.pick}개</li>`)}</ul>`}
          ${check.issues.some((i) => i.level === 'error') ? html`<p class="kem-warn" role="alert">과목 선택 유의사항에 맞지 않는 곳이 ${check.issues.filter((i) => i.level === 'error').length}군데 있어요. 아래 점검 내용을 보고 고쳐 주세요.</p>` : ''}
          <div class="actions">
            <button type="button" class="btn btn--primary" data-action="print" ${ready ? '' : html`disabled`}>출력하기</button>
            <a class="btn btn--quiet" href="#choose">과목 고치기</a>
          </div>
          <p class="muted" style="font-size:.8125rem">PDF로 저장하려면 출력 창에서 대상(프린터)을 'PDF로 저장'으로 바꾸세요.</p>
        </div>
        ${checksPanel(check, { link: 'goto' })}
      </div>
      <div class="sheet-preview">${sheetView(ctx)}</div>
    </div>
  </div>`;
}
