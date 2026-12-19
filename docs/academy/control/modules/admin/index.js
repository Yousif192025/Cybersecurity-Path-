const numberValue = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

const field = (labelText, name, value, type = "number", required = false) => {
  const wrap = make("label", "cp-admin-field");
  wrap.append(make("span", "", labelText));
  const input = make("input");
  input.name = name;
  input.type = type;
  input.step = type === "number" ? "any" : "";
  input.value = value === null || value === undefined ? "" : String(value);
  input.required = required;
  if (type === "number") input.min = "0";
  wrap.append(input);
  return wrap;
};

const button = (text, className = "cp-admin-button") => {
  const element = make("button", className, text);
  element.type = "button";
  return element;
};

const showError = (target, error) => {
  target.textContent = error?.message || String(error || "حدث خطأ غير معروف.");
  target.hidden = false;
};

const formatValue = (value, suffix = "") =>
  value === null || value === undefined ? "غير محدد" : `${value}${suffix}`;

export async function init({ supabase, root, role }) {
  if (!root) throw new Error("Admin module requires a root element.");
  root.replaceChildren();
  root.setAttribute("aria-busy", "true");

  if (role !== "admin") {
    root.textContent = "غير مخوّل بالوصول إلى وحدة الإدارة.";
    root.setAttribute("aria-busy", "false");
    return;
  }


  const adminStyle = make("style");
  adminStyle.textContent = `
    .admin-workspace {
      --cp-navy: #0b1b2b;
      --cp-navy-2: #10263a;
      --cp-teal: #14b8c5;
      --cp-teal-dark: #087e8a;
      --cp-bg: #f2f6f9;
      --cp-paper: #ffffff;
      --cp-ink: #152b3f;
      --cp-muted: #6f8292;
      --cp-line: #e1e9ef;
      --cp-soft: #f7fafc;
      box-sizing: border-box;
      width: 100%;
      max-width: 1480px;
      margin-inline: auto;
      padding: clamp(16px, 2.4vw, 34px);
      color: var(--cp-ink);
      font-family: Tahoma, Arial, sans-serif;
      text-align: right;
    }
    .admin-workspace *,
    .admin-workspace *::before,
    .admin-workspace *::after { box-sizing: border-box; }
    .admin-workspace .role-workspace-header {
      position: relative;
      overflow: hidden;
      margin: 0 0 22px;
      padding: clamp(22px, 3vw, 34px);
      border: 1px solid rgba(20,184,197,.16);
      border-radius: 18px;
      background: linear-gradient(120deg, var(--cp-navy), var(--cp-navy-2) 72%, #17465a);
      color: #fff;
      box-shadow: 0 12px 30px rgba(11,27,43,.10);
    }
    .admin-workspace .role-workspace-header::after {
      content: "";
      position: absolute;
      left: -42px;
      bottom: -92px;
      width: 230px;
      height: 230px;
      border: 1px solid rgba(20,184,197,.28);
      border-radius: 50%;
      box-shadow: 0 0 0 28px rgba(20,184,197,.05), 0 0 0 58px rgba(20,184,197,.035);
      pointer-events: none;
    }
    .admin-workspace .role-workspace-header .role-eyebrow {
      margin: 0 0 10px;
      color: #70e1e5;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: .04em;
    }
    .admin-workspace .role-workspace-header h1 {
      margin: 0 0 10px;
      color: #fff;
      font-size: clamp(23px, 3vw, 32px);
      line-height: 1.35;
    }
    .admin-workspace .role-workspace-header p:last-child {
      max-width: 820px;
      margin: 0;
      color: #d3e2eb;
      font-size: 14px;
      line-height: 1.9;
    }
    .admin-workspace .cp-admin-status {
      display: flex;
      align-items: center;
      gap: 9px;
      min-height: 44px;
      margin: 0 0 18px;
      padding: 10px 14px;
      border: 1px solid var(--cp-line);
      border-radius: 12px;
      background: var(--cp-paper);
      color: var(--cp-muted);
      font-size: 13px;
    }
    .admin-workspace .cp-admin-status::before {
      content: "";
      flex: 0 0 8px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cp-teal);
    }
    .admin-workspace .role-workspace-note {
      min-width: 0;
      margin: 0 0 18px;
      padding: clamp(18px, 2.2vw, 26px);
      border: 1px solid var(--cp-line);
      border-radius: 16px;
      background: var(--cp-paper);
      box-shadow: 0 6px 20px rgba(21,43,63,.045);
    }
    .admin-workspace .role-workspace-note h2 {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0 0 8px;
      color: var(--cp-ink);
      font-size: 18px;
      line-height: 1.5;
    }
    .admin-workspace .role-workspace-note h2::before {
      content: "";
      width: 4px;
      height: 22px;
      border-radius: 5px;
      background: var(--cp-teal);
    }
    .admin-workspace .role-workspace-note > p {
      margin: 0 0 18px;
      color: var(--cp-muted);
      font-size: 13px;
      line-height: 1.85;
    }
    .admin-workspace .cp-admin-form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      align-items: end;
      margin: 16px 0 0;
    }
    .admin-workspace .cp-admin-field {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 8px;
      color: var(--cp-ink);
      font-size: 13px;
      font-weight: 700;
      line-height: 1.6;
    }
    .admin-workspace .cp-admin-field input,
    .admin-workspace .cp-admin-field select,
    .admin-workspace select {
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      border: 1px solid #d5e0e8;
      border-radius: 10px;
      outline: none;
      background: #fff;
      color: var(--cp-ink);
      font: inherit;
      font-weight: 400;
      transition: border-color .15s ease, box-shadow .15s ease;
    }
    .admin-workspace .cp-admin-field input:focus,
    .admin-workspace .cp-admin-field select:focus,
    .admin-workspace select:focus {
      border-color: var(--cp-teal-dark);
      box-shadow: 0 0 0 3px rgba(20,184,197,.13);
    }
    .admin-workspace .cp-admin-form button { justify-self: start; }
    .admin-workspace .cp-admin-button {
      display: inline-flex;
      min-height: 42px;
      align-items: center;
      justify-content: center;
      padding: 10px 17px;
      border: 1px solid var(--cp-teal-dark);
      border-radius: 10px;
      background: var(--cp-teal-dark);
      color: #fff;
      cursor: pointer;
      font: inherit;
      font-size: 13px;
      font-weight: 700;
      transition: transform .15s ease, background .15s ease, opacity .15s ease;
    }
    .admin-workspace .cp-admin-button:hover { background: #066b75; }
    .admin-workspace .cp-admin-button:active { transform: translateY(1px); }
    .admin-workspace .cp-admin-button:disabled { cursor: wait; opacity: .55; }
    .admin-workspace .cp-admin-button.cp-admin-secondary {
      border-color: #d5e0e8;
      background: #fff;
      color: #40586b;
    }
    .admin-workspace .cp-admin-button.cp-admin-secondary:hover { background: var(--cp-soft); }
    .admin-workspace .cp-admin-effective {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin: 16px 0 20px;
      padding: 16px;
      border: 1px solid var(--cp-line);
      border-radius: 13px;
      background: var(--cp-soft);
    }
    .admin-workspace .cp-admin-effective p {
      min-width: 0;
      margin: 0;
      padding: 10px 12px;
      border: 1px solid #e7eef3;
      border-radius: 9px;
      background: #fff;
      color: var(--cp-ink);
      font-size: 13px;
      line-height: 1.7;
      overflow-wrap: anywhere;
    }
    .admin-workspace .cp-admin-message {
      margin: 14px 0 0;
      padding: 11px 13px;
      border: 1px solid #b9e4d2;
      border-radius: 10px;
      background: #f0fbf6;
      color: #176344;
      font-size: 13px;
      line-height: 1.7;
    }
    .admin-workspace .cp-admin-message[data-state="error"] {
      border-color: #f1c7c7;
      background: #fff5f5;
      color: #a22d2d;
    }
    .admin-workspace .cp-admin-log {
      display: grid;
      gap: 12px;
      margin-top: 14px;
    }
    .admin-workspace .cp-admin-log-item {
      min-width: 0;
      padding: 15px;
      border: 1px solid var(--cp-line);
      border-radius: 12px;
      background: var(--cp-soft);
    }
    .admin-workspace .cp-admin-log-item h3 {
      margin: 0 0 7px;
      color: var(--cp-ink);
      font-size: 14px;
      line-height: 1.7;
    }
    .admin-workspace .cp-admin-log-item p {
      margin: 0 0 10px;
      color: var(--cp-muted);
      font-size: 12px;
      line-height: 1.8;
    }
    .admin-workspace .cp-admin-log-item pre {
      max-width: 100%;
      margin: 0;
      padding: 12px;
      overflow: auto;
      border: 1px solid var(--cp-line);
      border-radius: 9px;
      background: #fff;
      color: #40586b;
      direction: ltr;
      text-align: left;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      font: 12px/1.7 Consolas, monospace;
    }
    .admin-workspace [hidden] { display: none !important; }
    @media (max-width: 680px) {
      .admin-workspace { padding: 14px; }
      .admin-workspace .cp-admin-form,
      .admin-workspace .cp-admin-effective { grid-template-columns: minmax(0, 1fr); }
      .admin-workspace .cp-admin-form button { width: 100%; justify-self: stretch; }
      .admin-workspace .role-workspace-note { padding: 17px; }
      .admin-workspace .role-workspace-header { padding: 22px 18px; }
    }
  `;

  const main = make("main", "role-workspace admin-workspace");
  main.dir = "rtl";
  main.lang = "ar";
  root.append(adminStyle);

  const header = make("header", "role-workspace-header");
  header.append(
    make("p", "role-eyebrow", "مساحة الإدارة"),
    make("h1", "", "إدارة سياسات الحضور"),
    make("p", "", "إعداد سياسة المؤسسة وسياسات المقررات، ومراجعة سجل التغييرات. تُنفّذ جميع عمليات الحفظ عبر RPCs محمية في الخادم.")
  );
  main.append(header);

  const status = make("p", "cp-admin-status", "جارٍ تحميل المقررات والسياسات...");
  status.setAttribute("role", "status");
  main.append(status);

  const institution = make("section", "role-workspace-note cp-admin-panel cp-admin-panel--institution");
  institution.append(
    make("h2", "", "سياسة المؤسسة"),
    make("p", "", "تُستخدم هذه القيم افتراضياً للمقررات التي لا تملك سياسة خاصة. اترك الوحدات المخططة فارغة إذا لم ترغب في تحديد قيمة مؤسسية عامة.")
  );
  const institutionForm = make("form", "cp-admin-form");
  institutionForm.append(
    field("الوحدات المخططة (اختياري)", "planned", ""),
    field("حد الغياب المسموح (%)", "threshold_pct", "25", "number", true),
    field("وحدات التأخر لكل غياب", "late_ratio", "3", "number", true),
    field("مستوى التحذير الأول (%)", "w1", "50", "number", true),
    field("مستوى التحذير الثاني (%)", "w2", "80", "number", true)
  );
  const institutionSave = button("حفظ سياسة المؤسسة");
  institutionSave.type = "submit";
  institutionForm.append(institutionSave);
  const institutionMessage = make("p", "cp-admin-message");
  institutionMessage.hidden = true;
  institution.append(institutionForm, institutionMessage);
  main.append(institution);

  const coursesSection = make("section", "role-workspace-note cp-admin-panel cp-admin-panel--course");
  coursesSection.append(
    make("h2", "", "سياسة المقرر"),
    make("p", "", "اختر مقرراً لعرض السياسة الفعّالة. يمكنك حفظ سياسة خاصة به أو إلغاء تخصيصه ليعود إلى سياسة المؤسسة.")
  );
  const courseSelectLabel = make("label", "cp-admin-field");
  courseSelectLabel.append(make("span", "", "المقرر"));
  const courseSelect = make("select");
  courseSelect.name = "course";
  courseSelect.append(new Option("جارٍ تحميل المقررات...", ""));
  courseSelectLabel.append(courseSelect);
  coursesSection.append(courseSelectLabel);

  const effectiveBox = make("div", "cp-admin-effective");
  coursesSection.append(effectiveBox);

  const courseForm = make("form", "cp-admin-form");
  courseForm.append(
    field("الوحدات المخططة (إلزامي)", "planned", "", "number", true),
    field("حد الغياب المسموح (%) — اتركه فارغاً للتوريث", "threshold_pct", ""),
    field("وحدات التأخر لكل غياب — اتركه فارغاً للتوريث", "late_ratio", ""),
    field("التحذير الأول (%) — اتركه فارغاً للتوريث", "w1", ""),
    field("التحذير الثاني (%) — اتركه فارغاً للتوريث", "w2", "")
  );
  const courseSave = button("حفظ سياسة المقرر");
  courseSave.type = "submit";
  const courseClear = button("إلغاء سياسة المقرر والعودة للمؤسسة", "cp-admin-button cp-admin-secondary");
  courseForm.append(courseSave, courseClear);
  const courseMessage = make("p", "cp-admin-message");
  courseMessage.hidden = true;
  coursesSection.append(courseForm, courseMessage);
  main.append(coursesSection);

  const summarySection = make("section", "role-workspace-note cp-admin-panel cp-admin-panel--course-summary");
  summarySection.append(
    make("h2", "", "ملخص غياب طلاب المقرر"),
    make(
      "p",
      "",
      "يعرض نتائج get_course_attendance_summary لنفس المقرر المختار: النسبة والحد والإنذار والتجاوز والأعذار والجلسات غير المرصودة."
    )
  );
  const summaryLoad = button("تحميل ملخص الحضور");
  const summaryMessage = make("p", "cp-admin-message");
  summaryMessage.hidden = true;
  const summaryList = make("div", "cp-admin-course-summary-list");
  summarySection.append(summaryLoad, summaryMessage, summaryList);
  main.append(summarySection);

  const logSection = make("section", "role-workspace-note cp-admin-panel cp-admin-panel--audit");
  logSection.append(
    make("h2", "", "سجل تغييرات السياسات"),
    make("p", "", "يعرض آخر التغييرات المسجلة في سجل التدقيق.")
  );
  const refreshLog = button("تحديث السجل", "cp-admin-button cp-admin-secondary");
  const logList = make("div", "cp-admin-log");
  logSection.append(refreshLog, logList);
  main.append(logSection);

  // ---- إدارة الجلسات المجدولة (قسم مستقل مضاف) ----
  const sessionsSection = make("section", "role-workspace-note cp-admin-panel cp-admin-panel--sessions");
  sessionsSection.append(
    make("h2", "", "إدارة الجلسات المجدولة"),
    make(
      "p",
      "",
      "تعرض الجلسات المجدولة وغير الملغاة. يُنفَّذ إنهاء الجلسة عبر الدالة close_class_session في الخادم، وللخادم القرار النهائي في قبول الإنهاء أو رفضه."
    )
  );
  const sessionsRefresh = button("تحديث الجلسات", "cp-admin-button cp-admin-secondary");
  const sessionsMessage = make("p", "cp-admin-message");
  sessionsMessage.setAttribute("role", "status");
  sessionsMessage.setAttribute("aria-live", "polite");
  sessionsMessage.hidden = true;
  const sessionsList = make("div", "cp-admin-log");
  sessionsSection.append(sessionsRefresh, sessionsMessage, sessionsList);
  main.append(sessionsSection);

    // C2: Admin-only correction of saved attendance.
  const correctionSection = make("section", "role-workspace-note");
  const correctionTitle = make("h2", "", "تصحيح سجل حضور جلسة مكتملة");
  const correctionIntro = make(
    "p",
    "",
    "تصحيح سجل محفوظ للمدير فقط. يلزم إدخال سبب التصحيح، وتُسجل العملية في سجل التدقيق."
  );

  const correctionForm = make("div", "cp-admin-form");

  const sessionField = make("label", "cp-admin-field");
  sessionField.append(make("span", "", "الجلسة المكتملة"));
  const correctionSession = make("select", "cp-admin-input");
  const cpFormatSummaryUnits = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(2) : "—";
  };

  const cpAppendCourseSummaryRow = (container, row) => {
    const block = make("article", "cp-course-attendance-summary-row");
    block.style.cssText =
      "border:1px solid #e1e9ef;border-radius:12px;padding:12px 14px;margin:10px 0;background:#fff";

    const title = make("h3", "", `${row.out_student_name || "طالب"} — ${row.out_course_title || "مقرر"}`);
    title.style.margin = "0 0 8px";
    block.append(title);

    const line = (label) => {
      const p = make("p", "", label);
      p.style.margin = "4px 0";
      block.append(p);
    };

    if (row.out_policy_status === "policy_incomplete") {
      line("سياسة الحضور غير مكتملة؛ لم تُحتسب نسبة الغياب أو حالة التجاوز.");
    } else {
      line(`الوحدات المخططة: ${cpFormatSummaryUnits(row.out_planned_units)}`);
      line(`الوحدات المؤهلة: ${cpFormatSummaryUnits(row.out_eligible_units)}`);
      line(`وحدات الغياب الفعلية: ${cpFormatSummaryUnits(row.out_effective_absence_units)}`);
      line(
        `نسبة الغياب: ${
          row.out_absence_pct == null || row.out_absence_pct === ""
            ? "—"
            : `${Number(row.out_absence_pct).toFixed(2)}%`
        }`
      );
      line(`المتبقي قبل حد الغياب: ${cpFormatSummaryUnits(row.out_remaining_units)}`);
      if (Number(row.out_warning_level) === 1) line("مؤشر الإنذار: المستوى الأول.");
      else if (Number(row.out_warning_level) === 2) line("مؤشر الإنذار: المستوى الثاني.");
      if (row.out_exceeded === true) line("تم تجاوز حد الغياب المسموح.");
      if (row.out_over_planned === true) {
        line("مجموع أوزان الجلسات المكتملة تجاوز الوحدات المخططة.");
      }
    }
    const rawUnitFields = [
      ["out_present_units", "وحدات الحضور"],
      ["out_absent_units", "وحدات الغياب المسجل"],
      ["out_late_units", "وحدات التأخر الخام"],
      ["out_late_converted_units", "وحدات التأخر المحوّلة إلى غياب"],
      ["out_late_remainder_units", "رصيد التأخر المتبقي"],
    ];
    for (const [key, label] of rawUnitFields) {
  const hasField = Object.prototype.hasOwnProperty.call(row, key);
  const value = hasField ? cpFormatSummaryUnits(row[key]) : "الحقل غير موجود في استجابة الخادم";
  line(`${label}: ${value}`);
}
    line(`جلسات مؤهلة بلا رصد: ${String(row.out_unrecorded_sessions ?? 0)}`);
    line(`وحدات بعذر (خارج بسط الغياب): ${cpFormatSummaryUnits(row.out_excused_units)}`);
    container.append(block);
  };

  const loadCourseAttendanceSummary = async () => {
    const course = getSelectedCourse();
    summaryList.replaceChildren();
    summaryMessage.hidden = true;
    if (!course) {
      setMessage(summaryMessage, "اختر مقرراً أولاً.", true);
      return;
    }
    summaryLoad.disabled = true;
    try {
      const { data, error } = await supabase.rpc("get_course_attendance_summary", {
        p_course_id: course.course_id,
        p_group_id: null
      });
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) {
        setMessage(summaryMessage, "لا صفوف ملخص لهذا المقرر.", false);
        return;
      }
      rows.forEach((row) => cpAppendCourseSummaryRow(summaryList, row));
      setMessage(summaryMessage, `تم تحميل ${rows.length} صفًا.`, false);
    } catch (error) {
      setMessage(
        summaryMessage,
        `تعذر تحميل الملخص: ${error.message || "خطأ غير متوقع"}`,
        true
      );
    } finally {
      summaryLoad.disabled = false;
    }
  };


  correctionSession.append(new Option("اضغط تحديث الجلسات أولًا", ""));
  sessionField.append(correctionSession);

  const studentField = make("label", "cp-admin-field");
  studentField.append(make("span", "", "الطالب صاحب السجل"));
  const correctionStudent = make("select", "cp-admin-input");
  correctionStudent.append(new Option("اختر الطالب", ""));
  correctionStudent.disabled = true;
  studentField.append(correctionStudent);

  const statusField = make("label", "cp-admin-field");
  statusField.append(make("span", "", "الحالة الصحيحة"));
  const correctionStatus = make("select", "cp-admin-input");
  const correctionStatuses = [
    ["present", "حاضر"],
    ["absent", "غائب"],
    ["late", "متأخر"],
    ["excused", "معذور"]
  ];
  correctionStatuses.forEach(([value, label]) => {
    correctionStatus.append(new Option(label, value));
  });
  correctionStatus.disabled = true;
  statusField.append(correctionStatus);

  const notesField = make("label", "cp-admin-field");
  notesField.append(make("span", "", "ملاحظات الحضور"));
  const correctionNotes = make("textarea", "cp-admin-input");
  correctionNotes.rows = 3;
  correctionNotes.maxLength = 1000;
  correctionNotes.disabled = true;
  notesField.append(correctionNotes);

  const reasonField = make("label", "cp-admin-field");
  reasonField.append(make("span", "", "سبب التصحيح (إلزامي، 5 أحرف على الأقل)"));
  const correctionReason = make("textarea", "cp-admin-input");
  correctionReason.rows = 3;
  correctionReason.maxLength = 500;
  correctionReason.disabled = true;
  reasonField.append(correctionReason);

  const refreshCorrectionSessions = button(
    "تحديث الجلسات المكتملة",
    "cp-admin-button cp-admin-secondary"
  );
  refreshCorrectionSessions.type = "button";

  const correctionSubmit = button("حفظ التصحيح", "cp-admin-button");
  correctionSubmit.type = "button";
  correctionSubmit.disabled = true;

  const correctionMessage = make("p", "cp-admin-message", "");
  correctionMessage.setAttribute("role", "status");
  correctionMessage.setAttribute("aria-live", "polite");
  correctionMessage.hidden = true;

  const correctionActions = make("div", "cp-admin-actions");
  correctionActions.append(refreshCorrectionSessions, correctionSubmit);

  correctionForm.append(
    sessionField,
    studentField,
    statusField,
    notesField,
    reasonField,
    correctionActions,
    correctionMessage
  );

  correctionSection.append(correctionTitle, correctionIntro, correctionForm);
  main.append(correctionSection);
root.append(main);

  let courses = [];
  let selectedPolicy = null;

  const setMessage = (node, message, isError = false) => {
    node.hidden = false;
    node.textContent = message;
    node.dataset.state = isError ? "error" : "success";
  };

  const getSelectedCourse = () =>
    courses.find(course => course.course_id === courseSelect.value) || null;

    let correctionRecords = [];

  const setCorrectionMessage = (message, isError = false) => {
    correctionMessage.textContent = message;
    correctionMessage.hidden = !message;
    correctionMessage.dataset.state = isError ? "error" : "success";
  };

  const resetCorrectionStudent = () => {
    correctionStudent.replaceChildren(new Option("اختر الطالب", ""));
    correctionStudent.disabled = true;
    correctionStatus.disabled = true;
    correctionNotes.disabled = true;
    correctionReason.disabled = true;
    correctionSubmit.disabled = true;
    correctionNotes.value = "";
    correctionReason.value = "";
  };

  summaryLoad.addEventListener("click", () => {
    loadCourseAttendanceSummary();
  });

  const loadCorrectionRecords = async (sessionId) => {
    correctionRecords = [];
    resetCorrectionStudent();
    setCorrectionMessage("");

    if (!sessionId) return;

    correctionStudent.replaceChildren(new Option("جارٍ تحميل السجلات...", ""));

    const { data, error } = await supabase.rpc(
      "get_session_attendance_record",
      { p_session_id: sessionId }
    );

    if (error) {
      correctionStudent.replaceChildren(new Option("تعذر تحميل السجلات", ""));
      setCorrectionMessage(error.message || "تعذر تحميل سجل الحضور.", true);
      return;
    }

    correctionRecords = (data || []).filter((record) => record.attendance_id);
    correctionStudent.replaceChildren(new Option("اختر الطالب", ""));

    correctionRecords.forEach((record) => {
      const statusLabel =
        correctionStatuses.find(([value]) => value === record.attendance_status)?.[1]
        || record.attendance_status
        || "غير محدد";

      const historicalLabel =
        record.record_state === "historical_not_eligible"
          ? " — سجل تاريخي غير محتسب حاليًا"
          : "";

      correctionStudent.append(
        new Option(
          `${record.student_name || "طالب"} — ${statusLabel}${historicalLabel}`,
          record.student_id
        )
      );
    });

    correctionStudent.disabled = correctionRecords.length === 0;

    setCorrectionMessage(
      correctionRecords.length
        ? `تم تحميل ${correctionRecords.length} سجل محفوظ.`
        : "لا توجد سجلات محفوظة في هذه الجلسة."
    );
  };

  correctionStudent.addEventListener("change", () => {
    const record = correctionRecords.find(
      (item) => item.student_id === correctionStudent.value
    );

    if (!record) {
      resetCorrectionStudent();
      return;
    }

    correctionStatus.value = record.attendance_status || "present";
    correctionNotes.value = record.notes || "";
    correctionStatus.disabled = false;
    correctionNotes.disabled = false;
    correctionReason.disabled = false;
    correctionSubmit.disabled = false;

    setCorrectionMessage(
      record.record_state === "historical_not_eligible"
        ? "هذا سجل تاريخي لطالب غير مؤهل حاليًا، لكنه محفوظ ويمكن مراجعته."
        : "راجع الحالة والملاحظات، ثم أدخل سبب التصحيح."
    );
  });

  correctionSession.addEventListener("change", async () => {
    correctionSession.disabled = true;
    try {
      await loadCorrectionRecords(correctionSession.value);
    } finally {
      correctionSession.disabled = false;
    }
  });

  const loadCompletedCorrectionSessions = async () => {
    correctionSession.disabled = true;
    setCorrectionMessage("جارٍ تحميل الجلسات المكتملة...");

    try {
      const { data, error } = await supabase
        .from("class_sessions")
        .select("session_id,title,starts_at,status,canceled_at")
        .eq("status", "completed")
        .is("canceled_at", null)
        .order("starts_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      correctionSession.replaceChildren(new Option("اختر الجلسة", ""));

      (data || []).forEach((session) => {
        const dateLabel = session.starts_at
          ? new Date(session.starts_at).toLocaleString("ar-SA")
          : "";

        correctionSession.append(
          new Option(
            `${session.title || "جلسة"} — ${dateLabel}`,
            session.session_id
          )
        );
      });

      setCorrectionMessage(
        data?.length
          ? `تم تحميل ${data.length} جلسة مكتملة.`
          : "لا توجد جلسات مكتملة غير ملغاة."
      );
    } catch (error) {
      setCorrectionMessage(error?.message || "تعذر تحميل الجلسات.", true);
    } finally {
      correctionSession.disabled = false;
    }
  };

  refreshCorrectionSessions.addEventListener(
    "click",
    loadCompletedCorrectionSessions
  );

  correctionSubmit.addEventListener("click", async () => {
    const sessionId = correctionSession.value;
    const studentId = correctionStudent.value;
    const reason = correctionReason.value.trim();

    if (!sessionId || !studentId) {
      setCorrectionMessage("اختر الجلسة والطالب أولًا.", true);
      return;
    }

    if (reason.length < 5) {
      setCorrectionMessage("سبب التصحيح يجب ألا يقل عن 5 أحرف.", true);
      correctionReason.focus();
      return;
    }

    if (!window.confirm("تأكيد تصحيح سجل الحضور؟ سيتم تسجيل العملية في سجل التدقيق.")) {
      return;
    }

    correctionSubmit.disabled = true;
    correctionSession.disabled = true;
    refreshCorrectionSessions.disabled = true;
    setCorrectionMessage("جارٍ تنفيذ التصحيح...");

    try {
      const { data, error } = await supabase.rpc(
        "correct_closed_session_attendance",
        {
          p_session_id: sessionId,
          p_user_id: studentId,
          p_status: correctionStatus.value,
          p_notes: correctionNotes.value.trim() || null,
          p_reason: reason
        }
      );

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result || result.outcome !== "corrected") {
        throw new Error("لم تُرجع عملية التصحيح نتيجة نجاح متوقعة.");
      }

      await loadCorrectionRecords(sessionId);
      setCorrectionMessage(
        `تم التصحيح بنجاح. الحالة السابقة: ${result.old_status || "—"}، الحالة الجديدة: ${result.new_status || "—"}.`
      );
    } catch (error) {
      setCorrectionMessage(error?.message || "تعذر تنفيذ التصحيح.", true);
    } finally {
      correctionSubmit.disabled = !correctionStudent.value;
      correctionSession.disabled = false;
      refreshCorrectionSessions.disabled = false;
    }
  });

// ===== إدارة الجلسات المجدولة (منطق القسم المضاف) =====
  // close_class_session قد ترجع نتيجة طبيعية (بلا خطأ) فيها closed = false وسبب الرفض،
  // لذلك لا يُعلن النجاح إلا إذا كانت closed === true. اسم المعامل p_session_id وحقول النتيجة
  // (closed, missing_count, result_message) مثبتة من مراجعة تعريف الدالة، لا من الملفات المرفقة هنا.
  const CLOSE_SESSION_RPC = "close_class_session";
  const CLOSE_SESSION_ARG = "p_session_id";
  let sessionsLoading = false;
  let sessionClosing = false;

  const loadScheduledSessions = async () => {
    if (sessionsLoading) return false;
    sessionsLoading = true;
    sessionsRefresh.disabled = true;
    sessionsMessage.hidden = true;
    sessionsList.replaceChildren(make("p", "", "جارٍ تحميل الجلسات..."));
    try {
      const { data, error } = await supabase
        .from("class_sessions")
        .select("session_id,title,starts_at,status,canceled_at")
        .eq("status", "scheduled")
        .is("canceled_at", null)
        .order("starts_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const sessions = Array.isArray(data) ? data : [];
      sessionsList.replaceChildren();
      if (!sessions.length) {
        sessionsList.append(make("p", "", "لا توجد جلسات مجدولة."));
        return true;
      }
      sessions.forEach((session) => {
        const item = make("article", "cp-admin-log-item");
        const when = session.starts_at
          ? new Date(session.starts_at).toLocaleString("ar-SA")
          : "وقت غير متاح";
        const startsAt = session.starts_at ? new Date(session.starts_at) : null;
        const hasValidStart = !!startsAt && Number.isFinite(startsAt.getTime());
        const canClose = hasValidStart && startsAt.getTime() <= Date.now();
        const sessionStateLabel = !hasValidStart
          ? "scheduled — وقت البداية غير صالح"
          : canClose
            ? "scheduled — تجاوزت وقت البداية"
            : "scheduled — لم يحن وقت البداية";
        const closeButton = button(canClose ? "إنهاء الجلسة" : "متاحة بعد وقت البداية");
        closeButton.disabled = !canClose;
        closeButton.dataset.canClose = canClose ? "true" : "false";
        if (!canClose) {
          closeButton.title = session.starts_at
            ? "لا يمكن إنهاء الجلسة قبل وقت بدايتها."
            : "وقت بداية الجلسة غير متاح؛ تعذر إتاحة الإنهاء بأمان.";
        }
        closeButton.addEventListener("click", () => closeScheduledSession(session));
        item.append(
          make("h3", "", session.title || "جلسة"),
          make("p", "", `${when} | الحالة: ${sessionStateLabel}`),
          closeButton
        );
        sessionsList.append(item);
      });
      setMessage(sessionsMessage, `تم تحميل ${sessions.length} جلسة.`, false);
      return true;
    } catch (error) {
      sessionsList.replaceChildren();
      setMessage(sessionsMessage, `تعذر تحميل الجلسات: ${error?.message || "خطأ غير متوقع"}`, true);
      return false;
    } finally {
      sessionsLoading = false;
      sessionsRefresh.disabled = false;
    }
  };

  const closeScheduledSession = async (session) => {
    if (sessionClosing || sessionsLoading) return;
    const label = session.title || "جلسة";
    if (!window.confirm(`تأكيد إنهاء الجلسة «${label}»؟ سيتم تنفيذ الإنهاء في الخادم.`)) return;
    sessionClosing = true;
    sessionsRefresh.disabled = true;
    sessionsList.querySelectorAll("button").forEach((node) => { node.disabled = true; });
    sessionsMessage.hidden = true;
    try {
      const { data, error } = await supabase.rpc(CLOSE_SESSION_RPC, {
        [CLOSE_SESSION_ARG]: session.session_id
      });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      const closed = result?.closed === true;
      const reloaded = await loadScheduledSessions();
      if (!closed) {
        const reasonCode = result?.result_message || "";
        const reasonMessages = {
          attendance_incomplete: "تعذر إنهاء الجلسة لأن رصد الحضور غير مكتمل. أكمل رصد الحضور ثم أعد المحاولة."
        };
        const reason = reasonMessages[reasonCode] || "رفض الخادم إنهاء الجلسة؛ تحقق من حالة الجلسة واكتمال متطلباتها.";
        const missing =
          result?.missing_count != null && Number.isFinite(Number(result.missing_count))
            ? ` عدد سجلات الحضور الناقصة: ${Number(result.missing_count)}.`
            : "";
        setMessage(sessionsMessage, `لم تُنهَ الجلسة «${label}»: ${reason}${missing}`, true);
        return;
      }
      setMessage(
        sessionsMessage,
        reloaded
          ? `تم إنهاء الجلسة «${label}» وتحديث القائمة.`
          : "تم تنفيذ الإنهاء، لكن تعذر تحديث القائمة. اضغط «تحديث الجلسات».",
        !reloaded
      );
      // تحديث قائمة الجلسات المكتملة لتظهر الجلسة فوراً في قسم تصحيح السجلات.
      await loadCompletedCorrectionSessions();
    } catch (error) {
      setMessage(sessionsMessage, `تعذر إنهاء الجلسة: ${error?.message || "خطأ غير متوقع"}`, true);
    } finally {
      sessionClosing = false;
      sessionsRefresh.disabled = false;
      sessionsList.querySelectorAll("button").forEach((node) => {
        node.disabled = node.dataset.canClose !== "true";
      });
    }
  };

  sessionsRefresh.addEventListener("click", loadScheduledSessions);
  loadScheduledSessions();

const loadEffectivePolicy = async (courseId) => {
    effectiveBox.replaceChildren();
    selectedPolicy = null;
    if (!courseId) return;

    const { data, error } = await supabase.rpc("get_effective_attendance_policy", {
      p_course_id: courseId
    });
    if (error) throw error;
    const policy = Array.isArray(data) ? data[0] : data;
    selectedPolicy = policy || null;

    if (!policy) {
      effectiveBox.append(make("p", "", "لم تُرجع قاعدة البيانات سياسة فعّالة لهذا المقرر."));
      return;
    }

    const details = [
      `الحالة: ${policy.out_status || "غير معروفة"}`,
      `المصدر: ${policy.out_source === "course" ? "سياسة المقرر" : policy.out_source === "institution" ? "سياسة المؤسسة" : policy.out_source || "غير محدد"}`,
      `الوحدات المخططة: ${formatValue(policy.out_planned)}`,
      `حد الغياب: ${formatValue(policy.out_threshold_pct, "%")}`,
      `تحويل التأخر: ${formatValue(policy.out_late_ratio)}`,
      `التحذير الأول: ${formatValue(policy.out_w1, "%")}`,
      `التحذير الثاني: ${formatValue(policy.out_w2, "%")}`
    ];
    details.forEach(line => effectiveBox.append(make("p", "", line)));

    const form = courseForm;
    form.elements.planned.value = policy.out_planned ?? "";
    form.elements.threshold_pct.value = policy.out_source === "course" ? policy.out_threshold_pct ?? "" : "";
    form.elements.late_ratio.value = policy.out_source === "course" ? policy.out_late_ratio ?? "" : "";
    form.elements.w1.value = policy.out_source === "course" ? policy.out_w1 ?? "" : "";
    form.elements.w2.value = policy.out_source === "course" ? policy.out_w2 ?? "" : "";
  };

  const loadLog = async () => {
    logList.replaceChildren(make("p", "", "جارٍ تحميل السجل..."));
    const { data, error } = await supabase.rpc("admin_list_attendance_policy_log", {
      p_course_id: courseSelect.value || null,
      p_limit: 50
    });
    if (error) {
      logList.replaceChildren(make("p", "", `تعذر تحميل سجل التدقيق: ${error.message}`));
      return;
    }
    logList.replaceChildren();
    const rows = Array.isArray(data) ? data : [];
    if (!rows.length) {
      logList.append(make("p", "", "لا توجد تغييرات مسجلة لهذا النطاق."));
      return;
    }
    rows.forEach(row => {
      const item = make("article", "cp-admin-log-item");
      const when = row.out_occurred_at
        ? new Date(row.out_occurred_at).toLocaleString("ar-SA")
        : "وقت غير متاح";
      item.append(
        make("h3", "", `${row.out_operation || "تغيير"} — ${row.out_scope || "نطاق غير محدد"}`),
        make("p", "", `${when} | الدور: ${row.out_actor_role || "غير معروف"} | الحالة: ${row.out_actor_state || "غير معروفة"}`),
        make("pre", "", JSON.stringify({
          old_values: row.out_old_values,
          new_values: row.out_new_values
        }, null, 2))
      );
      logList.append(item);
    });
  };

  institutionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    institutionSave.disabled = true;
    institutionMessage.hidden = true;
    const values = new FormData(institutionForm);
    const args = {
      p_planned: numberValue(values.get("planned")),
      p_threshold_pct: numberValue(values.get("threshold_pct")),
      p_late_ratio: numberValue(values.get("late_ratio")),
      p_w1: numberValue(values.get("w1")),
      p_w2: numberValue(values.get("w2"))
    };
    try {
      const { error } = await supabase.rpc("admin_set_institution_attendance_policy", args);
      if (error) throw error;
      setMessage(institutionMessage, "تم حفظ سياسة المؤسسة.");
      await loadEffectivePolicy(courseSelect.value);
      await loadLog();
    } catch (error) {
      setMessage(institutionMessage, `تعذر حفظ سياسة المؤسسة: ${error.message}`, true);
    } finally {
      institutionSave.disabled = false;
    }
  });

  courseSelect.addEventListener("change", async () => {
    courseMessage.hidden = true;
    try {
      await loadEffectivePolicy(courseSelect.value);
      await loadLog();
    } catch (error) {
      effectiveBox.replaceChildren(make("p", "", `تعذر تحميل السياسة: ${error.message}`));
    }
  });

  courseForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const course = getSelectedCourse();
    if (!course) {
      setMessage(courseMessage, "اختر مقرراً أولاً.", true);
      return;
    }
    courseSave.disabled = true;
    courseMessage.hidden = true;
    const values = new FormData(courseForm);
    const planned = numberValue(values.get("planned"));
    if (planned === null || planned <= 0) {
      setMessage(courseMessage, "الوحدات المخططة للمقرر إلزامية ويجب أن تكون أكبر من صفر.", true);
      courseSave.disabled = false;
      return;
    }
    const args = {
      p_course_id: course.course_id,
      p_planned: planned,
      p_threshold_pct: numberValue(values.get("threshold_pct")),
      p_late_ratio: numberValue(values.get("late_ratio")),
      p_w1: numberValue(values.get("w1")),
      p_w2: numberValue(values.get("w2"))
    };
    try {
      const { error } = await supabase.rpc("admin_set_course_attendance_policy", args);
      if (error) throw error;
      setMessage(courseMessage, "تم حفظ سياسة المقرر.");
      await loadEffectivePolicy(course.course_id);
      await loadLog();
    } catch (error) {
      setMessage(courseMessage, `تعذر حفظ سياسة المقرر: ${error.message}`, true);
    } finally {
      courseSave.disabled = false;
    }
  });

  courseClear.addEventListener("click", async () => {
    const course = getSelectedCourse();
    if (!course) {
      setMessage(courseMessage, "اختر مقرراً أولاً.", true);
      return;
    }
    if (!window.confirm("سيتم حذف تخصيص سياسة هذا المقرر ليعود إلى سياسة المؤسسة. هل تريد المتابعة؟")) return;
    courseClear.disabled = true;
    courseMessage.hidden = true;
    try {
      const { error } = await supabase.rpc("admin_clear_course_attendance_policy", {
        p_course_id: course.course_id
      });
      if (error) throw error;
      setMessage(courseMessage, "أُزيل تخصيص المقرر، وسيستخدم سياسة المؤسسة.");
      await loadEffectivePolicy(course.course_id);
      await loadLog();
    } catch (error) {
      setMessage(courseMessage, `تعذر إلغاء سياسة المقرر: ${error.message}`, true);
    } finally {
      courseClear.disabled = false;
    }
  });

  refreshLog.addEventListener("click", loadLog);

  try {
    const { data, error } = await supabase
      .from("courses")
      .select("course_id,title")
      .order("title", { ascending: true });
    if (error) throw error;
    courses = Array.isArray(data) ? data : [];
    courseSelect.replaceChildren();
    if (!courses.length) {
      courseSelect.append(new Option("لا توجد مقررات متاحة لهذا الحساب", ""));
      courseSelect.disabled = true;
      status.textContent = "لم تُرجع صلاحيات القراءة أي مقررات.";
    } else {
      courseSelect.append(new Option("اختر مقرراً", ""));
      courses.forEach(course => {
        courseSelect.append(new Option(course.title || "مقرر دون عنوان", course.course_id));
      });
      status.textContent = `تم تحميل ${courses.length} مقرراً.`;
    }
    await loadLog();
  } catch (error) {
    status.textContent = `تعذر تحميل المقررات: ${error.message}`;
  } finally {
    root.setAttribute("aria-busy", "false");
  }
}
