/**
 * 학생 서술형 자기평가서 작성 및 분석 플랫폼 - Google Apps Script 백엔드
 *
 * [최초 설정 방법]
 * 1. 새 Google 스프레드시트를 만들고 [확장 프로그램] -> [Apps Script]를 엽니다.
 * 2. 이 파일의 전체 코드를 Code.gs에 붙여넣고 저장합니다.
 * 3. 상단 함수 선택에서 `setupSheetsAndPassword`를 선택하고 한 번 실행합니다.
 *    (필요 시 스크립트 속성 `ADMIN_PASSWORD` 값을 원하는 비밀번호로 변경하세요. 기본값: 1234)
 * 4. [배포] -> [새 배포] -> 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 5. 생성된 웹 앱 URL(.../exec)을 복사해 관리자 화면 [연동 및 설정] 탭에 붙여넣습니다.
 */

const SHEET_FORMS = 'Forms';
const SHEET_SUBMISSIONS = 'Submissions';

function setupSheetsAndPassword() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_PASSWORD')) {
    props.setProperty('ADMIN_PASSWORD', '1234');
  }
  getOrCreateFormsSheet_();
  getOrCreateSubmissionsSheet_();
}

function getOrCreateFormsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_FORMS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_FORMS);
    sheet.appendRow([
      'id',
      'title',
      'subtitle',
      'subject',
      'description',
      'isOpen',
      'questionsJson',
      'createdAt',
      'updatedAt',
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateSubmissionsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_SUBMISSIONS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_SUBMISSIONS);
    sheet.appendRow([
      'id',
      'formId',
      'studentKey',
      'grade',
      'classNum',
      'number',
      'name',
      'answersJson',
      'totalChars',
      'submittedAt',
      'updatedAt',
      'revisionCount',
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function checkAdmin_(providedPassword) {
  const expected =
    PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD') ||
    '1234';
  return Boolean(providedPassword && String(providedPassword) === String(expected));
}

function doGet() {
  return jsonResponse_({
    ok: true,
    message: '학생 자기평가서 API가 정상 작동 중입니다.',
  });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;
    const payload = body.payload || {};
    const adminPassword = body.adminPassword;

    // Public endpoints (for students)
    if (action === 'listForms') {
      return jsonResponse_({ ok: true, data: handleListForms_() });
    }

    if (action === 'submitEvaluation') {
      return jsonResponse_({ ok: true, data: handleSubmitEvaluation_(payload) });
    }

    if (action === 'verifyAdmin') {
      return jsonResponse_({
        ok: true,
        data: { valid: checkAdmin_(adminPassword) },
      });
    }

    // Protected endpoints (teacher admin only)
    if (!checkAdmin_(adminPassword)) {
      return jsonResponse_({
        ok: false,
        error: '관리자 인증에 실패했습니다.',
      });
    }

    if (action === 'saveForm') {
      return jsonResponse_({ ok: true, data: handleSaveForm_(payload.form) });
    }

    if (action === 'deleteForm') {
      return jsonResponse_({
        ok: true,
        data: handleDeleteForm_(payload.formId),
      });
    }

    if (action === 'listSubmissions') {
      return jsonResponse_({
        ok: true,
        data: handleListSubmissions_(payload.formId),
      });
    }

    if (action === 'deleteSubmission') {
      return jsonResponse_({
        ok: true,
        data: handleDeleteSubmission_(payload.submissionId),
      });
    }

    return jsonResponse_({ ok: false, error: '알 수 없는 요청입니다: ' + action });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function handleListForms_() {
  const sheet = getOrCreateFormsSheet_();
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  return rows.slice(1).map(function (r) {
    return {
      id: String(r[0]),
      title: String(r[1] || ''),
      subtitle: String(r[2] || ''),
      subject: String(r[3] || ''),
      description: String(r[4] || ''),
      isOpen: r[5] === true || String(r[5]).toLowerCase() === 'true',
      questions: JSON.parse(String(r[6] || '[]')),
      createdAt: String(r[7] || ''),
      updatedAt: String(r[8] || ''),
    };
  });
}

function handleSaveForm_(form) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getOrCreateFormsSheet_();
    const rows = sheet.getDataRange().getValues();
    const now = new Date().toISOString();
    const rowData = [
      form.id,
      form.title,
      form.subtitle || '',
      form.subject || '',
      form.description || '',
      Boolean(form.isOpen),
      JSON.stringify(form.questions || []),
      form.createdAt || now,
      now,
    ];

    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(form.id)) {
        sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
        return Object.assign({}, form, { updatedAt: now });
      }
    }

    sheet.appendRow(rowData);
    return Object.assign({}, form, { createdAt: form.createdAt || now, updatedAt: now });
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteForm_(formId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const formSheet = getOrCreateFormsSheet_();
    const fRows = formSheet.getDataRange().getValues();
    for (let i = fRows.length - 1; i >= 1; i--) {
      if (String(fRows[i][0]) === String(formId)) {
        formSheet.deleteRow(i + 1);
      }
    }

    const subSheet = getOrCreateSubmissionsSheet_();
    const sRows = subSheet.getDataRange().getValues();
    for (let i = sRows.length - 1; i >= 1; i--) {
      if (String(sRows[i][1]) === String(formId)) {
        subSheet.deleteRow(i + 1);
      }
    }
    return { deleted: true };
  } finally {
    lock.releaseLock();
  }
}

function handleListSubmissions_(formId) {
  const sheet = getOrCreateSubmissionsSheet_();
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  const result = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (formId && String(r[1]) !== String(formId)) continue;
    result.push({
      id: String(r[0]),
      formId: String(r[1]),
      studentKey: String(r[2]),
      student: {
        grade: String(r[3]),
        classNum: String(r[4]),
        number: String(r[5]),
        name: String(r[6]),
      },
      answers: JSON.parse(String(r[7] || '{}')),
      totalChars: Number(r[8] || 0),
      submittedAt: String(r[9] || ''),
      updatedAt: String(r[10] || ''),
      revisionCount: Number(r[11] || 1),
    });
  }
  return result;
}

function handleSubmitEvaluation_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getOrCreateSubmissionsSheet_();
    const rows = sheet.getDataRange().getValues();
    const now = new Date().toISOString();

    for (let i = 1; i < rows.length; i++) {
      if (
        String(rows[i][1]) === String(payload.formId) &&
        String(rows[i][2]) === String(payload.studentKey)
      ) {
        const prevId = String(rows[i][0]);
        const prevSubmittedAt = String(rows[i][9] || now);
        const nextRev = Number(rows[i][11] || 1) + 1;
        const updatedRow = [
          prevId,
          payload.formId,
          payload.studentKey,
          payload.student.grade,
          payload.student.classNum,
          payload.student.number,
          payload.student.name,
          JSON.stringify(payload.answers || {}),
          Number(payload.totalChars || 0),
          prevSubmittedAt,
          now,
          nextRev,
        ];
        sheet.getRange(i + 1, 1, 1, updatedRow.length).setValues([updatedRow]);
        return {
          isUpdated: true,
          submission: {
            id: prevId,
            formId: payload.formId,
            studentKey: payload.studentKey,
            student: payload.student,
            answers: payload.answers,
            totalChars: Number(payload.totalChars || 0),
            submittedAt: prevSubmittedAt,
            updatedAt: now,
            revisionCount: nextRev,
          },
        };
      }
    }

    const newId = 'sub-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
    const newRow = [
      newId,
      payload.formId,
      payload.studentKey,
      payload.student.grade,
      payload.student.classNum,
      payload.student.number,
      payload.student.name,
      JSON.stringify(payload.answers || {}),
      Number(payload.totalChars || 0),
      now,
      now,
      1,
    ];
    sheet.appendRow(newRow);
    return {
      isUpdated: false,
      submission: {
        id: newId,
        formId: payload.formId,
        studentKey: payload.studentKey,
        student: payload.student,
        answers: payload.answers,
        totalChars: Number(payload.totalChars || 0),
        submittedAt: now,
        updatedAt: now,
        revisionCount: 1,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleDeleteSubmission_(submissionId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = getOrCreateSubmissionsSheet_();
    const rows = sheet.getDataRange().getValues();
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0]) === String(submissionId)) {
        sheet.deleteRow(i + 1);
      }
    }
    return { deleted: true };
  } finally {
    lock.releaseLock();
  }
}
