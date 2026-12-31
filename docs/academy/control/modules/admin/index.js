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
      max-width: none;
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
    .admin-workspace .cp-admin-shell { display:grid; grid-template-columns:260px minmax(0,1fr); gap:18px; align-items:start; }
    .admin-workspace .cp-admin-sidebar { position:sticky; top:16px; padding:16px; border-radius:16px; background:var(--cp-navy); color:#fff; }
    .admin-workspace .cp-admin-brand { padding:4px 8px 16px; border-bottom:1px solid rgba(255,255,255,.12); margin-bottom:12px; }
    .admin-workspace .cp-admin-brand strong { display:block; font-size:17px; }
    .admin-workspace .cp-admin-brand span { display:block; margin-top:5px; color:#a9c0d0; font-size:11px; }
    .admin-workspace .cp-admin-nav-group { margin:14px 0 6px; color:#77dce1; font-size:11px; font-weight:700; }
    .admin-workspace .cp-admin-nav { display:grid; gap:4px; }
    .admin-workspace .cp-admin-nav button { width:100%; padding:10px 11px; border:0; border-radius:9px; background:transparent; color:#dce8ef; text-align:right; font:inherit; font-size:12px; cursor:pointer; }
    .admin-workspace .cp-admin-nav button:hover { background:rgba(255,255,255,.08); }
    .admin-workspace .cp-admin-nav button[aria-current="page"] { background:rgba(20,184,197,.18); color:#fff; box-shadow:inset -3px 0 #14b8c5; }
    .admin-workspace .cp-admin-content { min-width:0; }
    .admin-workspace .cp-admin-topbar { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:14px; padding:13px 16px; border:1px solid var(--cp-line); border-radius:12px; background:#fff; }
    .admin-workspace .cp-admin-topbar strong { color:var(--cp-ink); font-size:14px; }
    .admin-workspace .cp-admin-topbar span { color:var(--cp-muted); font-size:12px; }
    .admin-workspace .cp-admin-page[hidden] { display:none !important; }
    .admin-workspace .cp-admin-placeholder { padding:22px; border:1px dashed #cbd9e2; border-radius:14px; background:#fff; color:var(--cp-muted); line-height:1.9; }
    .admin-workspace .cp-admin-placeholder h2 { margin:0 0 8px; color:var(--cp-ink); font-size:18px; }
    @media (max-width: 900px) { .admin-workspace .cp-admin-shell { grid-template-columns:220px minmax(0,1fr); } }
    @media (max-width: 680px) {
      .admin-workspace { padding: 14px; }
      .admin-workspace .cp-admin-form,
      .admin-workspace .cp-admin-effective { grid-template-columns: minmax(0, 1fr); }
      .admin-workspace .cp-admin-form button { width: 100%; justify-self: stretch; }
      .admin-workspace .role-workspace-note { padding: 17px; }
      .admin-workspace .role-workspace-header { padding: 22px 18px; }
      .admin-workspace .cp-admin-shell { grid-template-columns:minmax(0,1fr); }
      .admin-workspace .cp-admin-sidebar { position:static; }
      .admin-workspace .cp-admin-nav { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .admin-workspace .cp-admin-nav-group { grid-column:1/-1; }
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

  // Admin shell: organize the existing, working administration panels without
  // changing their Supabase calls, RPCs, permissions, or event handlers.
  const shell = make("div", "cp-admin-shell");
  const sidebar = make("aside", "cp-admin-sidebar");
  sidebar.setAttribute("aria-label", "قائمة الإدارة الرئيسية");
  const brand = make("div", "cp-admin-brand");
  brand.append(make("strong", "", "CyberPath LMS"), make("span", "", "مركز الإدارة العامة"));
  const nav = make("nav", "cp-admin-nav");
  const content = make("div", "cp-admin-content");
  const topbar = make("div", "cp-admin-topbar");
  const pageTitle = make("strong", "", "الرئيسية ونظرة عامة");
  topbar.append(pageTitle, make("span", "", "بوابة الإدارة"));
  content.append(topbar);

  const academicSection = make("div", "cp-admin-placeholder");
  const academicTitle = make("h2", "", "الفصول الدراسية");
  const academicIntro = make("p", "", "عرض الفصول المسجلة في التقويم الأكاديمي.");
  const academicMessage = make("p", "");
  academicMessage.setAttribute("aria-live", "polite");
  const academicList = make("div", "cp-admin-terms-list");
  academicSection.append(academicTitle, academicIntro, academicMessage, academicList);

  let academicTermsLoaded = false;

  const loadAcademicTerms = async () => {
    if (academicTermsLoaded) return;

    academicMessage.hidden = false;
    academicMessage.textContent = "جارٍ تحميل الفصول الدراسية...";
    academicMessage.dataset.state = "";
    academicList.replaceChildren();

    try {
      const { data, error } = await supabase
        .from("academic_terms")
        .select("term_id, name, academic_year, term_code, starts_on, ends_on, is_current, is_active")
        .order("academic_year", { ascending: false })
        .order("term_code", { ascending: false });

      if (error) throw error;

      if (!data || data.length === 0) {
        academicMessage.textContent = "لا توجد فصول دراسية مسجلة.";
        academicTermsLoaded = true;
        return;
      }

      for (const term of data) {
        const card = make("div", "cp-admin-placeholder");
        const title = make("h3", "", term.name || "فصل دون اسم");
        const details = make("p", "", `السنة: ${term.academic_year} · الرمز: ${term.term_code}`);
        const dates = make("p", "", `من ${term.starts_on || "غير محدد"} إلى ${term.ends_on || "غير محدد"}`);
        const flags = [];

        if (term.is_current) flags.push("الفصل الحالي");
        flags.push(term.is_active ? "نشط" : "غير نشط");

        const state = make("p", "", flags.join(" · "));
        card.append(title, details, dates, state);
        academicList.append(card);
      }

      academicMessage.textContent = `عدد الفصول: ${data.length}`;
      academicTermsLoaded = true;
    } catch (error) {
      academicMessage.textContent = error?.message || "تعذر تحميل الفصول الدراسية.";
      academicMessage.dataset.state = "error";
    }
  };

  // ===== خطط القروبات التدريبية (قراءة جداول + RPC معتمدة) =====
  const ACADEMIC_DIPLOMA_PATHS = [
    { id: "6b6c73af-9699-44e0-a9eb-fb8ad3a4b8a9", label: "Cybersecurity" },
    { id: "e405540d-2471-406d-8011-c01bc408b53a", label: "Computer Science" }
  ];

  const plansSection = make("section", "role-workspace-note cp-admin-panel");
  plansSection.append(
    make("h2", "", "خطط القروبات التدريبية"),
    make(
      "p",
      "",
      "عرض خطط المجموعات 1–13 حسب التخصص. المجموعات 1–5 للعرض فقط. المجموعات 6–13 تدعم إنشاء مسودة وتعديل الفصل والترتيب ثم النشر أو الإلغاء عبر الدوال المعتمدة."
    )
  );

  const plansForm = make("div", "cp-admin-form");
  const groupField = make("label", "cp-admin-field");
  groupField.append(make("span", "", "رقم القروب (1–13)"));
  const groupSelect = make("select");
  groupSelect.name = "training_group";
  groupSelect.append(new Option("جارٍ تحميل المجموعات...", ""));
  groupField.append(groupSelect);

  const pathField = make("label", "cp-admin-field");
  pathField.append(make("span", "", "المسار / التخصص"));
  const pathSelect = make("select");
  pathSelect.name = "path_id";
  pathSelect.append(new Option("اختر المسار", ""));
  ACADEMIC_DIPLOMA_PATHS.forEach((p) => pathSelect.append(new Option(p.label, p.id)));
  pathField.append(pathSelect);

  const plansRefresh = button("تحديث الخطط", "cp-admin-button cp-admin-secondary");
  plansForm.append(groupField, pathField, plansRefresh);

  const draftForm = make("div", "cp-admin-form");
  const summaryField = make("label", "cp-admin-field");
  summaryField.append(make("span", "", "ملخص التغيير عند إنشاء المسودة"));
  const summaryInput = make("input");
  summaryInput.type = "text";
  summaryInput.name = "change_summary";
  summaryInput.placeholder = "مثال: إعادة توزيع مقررات الفصل 3";
  summaryField.append(summaryInput);
  const createDraftBtn = button("إنشاء مسودة من الخطة الحالية");
  createDraftBtn.disabled = true;
  draftForm.append(summaryField, createDraftBtn);
  draftForm.hidden = true;

  const plansMessage = make("p", "cp-admin-message");
  plansMessage.hidden = true;
  plansMessage.setAttribute("aria-live", "polite");

  const versionsList = make("div", "cp-admin-log");
  const coursesBox = make("div", "cp-admin-log");
  coursesBox.append(make("p", "", "اختر إصدار خطة لعرض مقررات الفصول العشرة."));

  plansSection.append(plansForm, draftForm, plansMessage, make("h3", "", "إصدارات الخطة"), versionsList, make("h3", "", "مقررات الإصدار"), coursesBox);

  let trainingGroups = [];
  let planVersions = [];
  let planCourses = [];
  let selectedVersionId = null;
  let plansBusy = false;

  const setPlansMessage = (text, isError = false) => {
    plansMessage.hidden = false;
    plansMessage.textContent = text;
    if (isError) plansMessage.dataset.state = "error";
    else delete plansMessage.dataset.state;
  };

  const selectedGroupNumber = () => {
    const n = Number(groupSelect.value);
    return Number.isFinite(n) ? n : null;
  };

  const isFlexibleGroup = (n) => n >= 6 && n <= 13;

  const statusLabel = (status) => {
    const map = {
      draft: "مسودة",
      published: "منشورة",
      locked: "مقفلة",
      superseded: "مستبدلة"
    };
    return map[status] || status || "—";
  };

  const loadTrainingGroups = async () => {
    groupSelect.replaceChildren(new Option("جارٍ التحميل...", ""));
    const { data, error } = await supabase
      .from("training_groups")
      .select("training_group_id, group_number, status, start_term_id, current_term_id, current_semester")
      .gte("group_number", 1)
      .lte("group_number", 13)
      .order("group_number", { ascending: true });
    if (error) throw error;
    trainingGroups = Array.isArray(data) ? data : [];
    groupSelect.replaceChildren(new Option("اختر القروب", ""));
    trainingGroups.forEach((g) => {
      const n = g.group_number;
      const tag = isFlexibleGroup(n) ? "مرن" : "تاريخي — عرض فقط";
      groupSelect.append(
        new Option(`قروب ${n} (${g.status || "—"}) — ${tag}`, String(n))
      );
    });
  };

  const loadPlanVersions = async () => {
    versionsList.replaceChildren(make("p", "", "جارٍ تحميل الإصدارات..."));
    coursesBox.replaceChildren(make("p", "", "اختر إصدار خطة لعرض المقررات."));
    selectedVersionId = null;
    planVersions = [];
    planCourses = [];

    const groupNumber = selectedGroupNumber();
    const pathId = pathSelect.value;
    if (!groupNumber || !pathId) {
      versionsList.replaceChildren(make("p", "", "اختر القروب والمسار أولًا."));
      return;
    }

    const group = trainingGroups.find((g) => Number(g.group_number) === groupNumber);
    if (!group) {
      versionsList.replaceChildren(make("p", "", "المجموعة غير موجودة في القائمة."));
      return;
    }

    const { data, error } = await supabase
      .from("training_group_plan_versions")
      .select(
        "plan_version_id, training_group_id, path_id, version_number, plan_mode, version_status, is_current, based_on_version_id, change_summary, created_at, published_at"
      )
      .eq("training_group_id", group.training_group_id)
      .eq("path_id", pathId)
      .order("version_number", { ascending: false });

    if (error) throw error;
    planVersions = Array.isArray(data) ? data : [];
    versionsList.replaceChildren();

    if (!planVersions.length) {
      versionsList.append(make("p", "", "لا توجد إصدارات خطة لهذا القروب والمسار."));
      return;
    }

    const flexible = isFlexibleGroup(groupNumber);

    planVersions.forEach((v) => {
      const item = make("article", "cp-admin-log-item");
      const title = make(
        "h3",
        "",
        `إصدار ${v.version_number} — ${statusLabel(v.version_status)}${v.is_current ? " — الحالية" : ""}`
      );
      const meta = make(
        "p",
        "",
        `النمط: ${v.plan_mode || "—"} · أُنشئ: ${v.created_at ? new Date(v.created_at).toLocaleString("ar-SA") : "—"}` +
          (v.published_at ? ` · نُشر: ${new Date(v.published_at).toLocaleString("ar-SA")}` : "")
      );
      const summary = make("p", "", v.change_summary || "بدون ملخص.");
      item.append(title, meta, summary);

      const actions = make("div", "cp-admin-form");
      const viewBtn = button("عرض المقررات", "cp-admin-button cp-admin-secondary");
      viewBtn.addEventListener("click", () => loadPlanCourses(v.plan_version_id));
      actions.append(viewBtn);

      if (flexible && v.version_status === "draft" && !v.is_current) {
        const publishBtn = button("نشر المسودة");
        publishBtn.addEventListener("click", () => publishDraft(v.plan_version_id));
        const cancelBtn = button("إلغاء المسودة", "cp-admin-button cp-admin-secondary");
        cancelBtn.addEventListener("click", () => cancelDraft(v.plan_version_id));
        actions.append(publishBtn, cancelBtn);
      }

      item.append(actions);
      versionsList.append(item);
    });
  };

  const loadPlanCourses = async (planVersionId) => {
    selectedVersionId = planVersionId;
    coursesBox.replaceChildren(make("p", "", "جارٍ تحميل المقررات..."));

    const version = planVersions.find((v) => v.plan_version_id === planVersionId);
    const groupNumber = selectedGroupNumber();
    const canEdit =
      isFlexibleGroup(groupNumber) &&
      version &&
      version.version_status === "draft" &&
      !version.is_current;

    const { data, error } = await supabase
      .from("training_group_plan_courses")
      .select("plan_course_entry_id, plan_version_id, course_id, semester, sort_order, credit_hours, courses(title)")
      .eq("plan_version_id", planVersionId)
      .order("semester", { ascending: true })
      .order("sort_order", { ascending: true });

    if (error) {
      // fallback without embed if relationship name differs
      const fallback = await supabase
        .from("training_group_plan_courses")
        .select("plan_course_entry_id, plan_version_id, course_id, semester, sort_order, credit_hours")
        .eq("plan_version_id", planVersionId)
        .order("semester", { ascending: true })
        .order("sort_order", { ascending: true });
      if (fallback.error) throw fallback.error;
      planCourses = Array.isArray(fallback.data) ? fallback.data : [];
    } else {
      planCourses = Array.isArray(data) ? data : [];
    }

    // Enrich titles if missing
    const missingIds = [
      ...new Set(
        planCourses
          .filter((c) => !c.courses || !c.courses.title)
          .map((c) => c.course_id)
          .filter(Boolean)
      )
    ];
    if (missingIds.length) {
      const { data: titles, error: titlesError } = await supabase
        .from("courses")
        .select("course_id, title")
        .in("course_id", missingIds);
      if (!titlesError && titles) {
        const map = new Map(titles.map((t) => [t.course_id, t.title]));
        planCourses = planCourses.map((c) => ({
          ...c,
          courses: c.courses?.title ? c.courses : { title: map.get(c.course_id) || null }
        }));
      }
    }

    coursesBox.replaceChildren();
    if (!planCourses.length) {
      coursesBox.append(make("p", "", "لا توجد مقررات في هذا الإصدار."));
      return;
    }

    const note = make(
      "p",
      "",
      canEdit
        ? "مسودة قابلة للتعديل: يمكن تغيير الفصل (1–10) والترتيب فقط. لا إضافة أو حذف مقررات ولا تغيير الساعات."
        : "عرض فقط — لا تعديل على هذا الإصدار."
    );
    coursesBox.append(note);

    const bySemester = new Map();
    planCourses.forEach((c) => {
      const s = Number(c.semester);
      if (!bySemester.has(s)) bySemester.set(s, []);
      bySemester.get(s).push(c);
    });

    [...bySemester.keys()].sort((a, b) => a - b).forEach((sem) => {
      const block = make("article", "cp-admin-log-item");
      block.append(make("h3", "", `الفصل الدراسي ${sem}`));
      const rows = bySemester.get(sem) || [];
      rows
        .slice()
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        .forEach((row, index) => {
          const line = make("div", "cp-admin-form");
          const title =
            row.courses?.title ||
            row.course_title ||
            `مقرر ${String(row.course_id).slice(0, 8)}…`;
          const info = make(
            "p",
            "",
            `${row.sort_order}. ${title} — ${row.credit_hours} ساعة`
          );
          line.append(info);

          if (canEdit) {
            const semSelect = make("select");
            for (let s = 1; s <= 10; s += 1) {
              semSelect.append(new Option(`فصل ${s}`, String(s), false, s === Number(row.semester)));
            }
            const upBtn = button("↑", "cp-admin-button cp-admin-secondary");
            const downBtn = button("↓", "cp-admin-button cp-admin-secondary");
            upBtn.title = "تحريك لأعلى داخل الفصل";
            downBtn.title = "تحريك لأسفل داخل الفصل";
            upBtn.disabled = index === 0;
            downBtn.disabled = index === rows.length - 1;

            upBtn.addEventListener("click", () =>
              reorderWithinSemester(row, -1)
            );
            downBtn.addEventListener("click", () =>
              reorderWithinSemester(row, 1)
            );
            semSelect.addEventListener("change", () =>
              moveCourseToSemester(row, Number(semSelect.value))
            );

            line.append(semSelect, upBtn, downBtn);
          }

          block.append(line);
        });
      coursesBox.append(block);
    });
  };

  // ---- نقل المقررات وإعادة ترتيبها (مسودة فقط) ----
  // يُحسب الوضع النهائي لكل فصل متأثر كاملًا (ترقيم متصل من 1 مع حفظ الترتيب النسبي)،
  // ثم يُكتب كله في طلب واحد = معاملة واحدة. قيد (plan_version_id, semester, sort_order) مؤجَّل
  // لنهاية الجملة (DEFERRABLE INITIALLY IMMEDIATE) فلا حاجة لأرقام مؤقتة ولا لتعارض وسيط،
  // وإن فشل الطلب لا يُكتب شيء.
  const sortBySortOrder = (list) =>
    list.slice().sort((a, b) => Number(a.sort_order) - Number(b.sort_order));

  // يعيد صفوف الفصل بالترقيم المتصل 1..n (يحافظ على ترتيب القائمة الممرَّرة).
  const renumberSemester = (list, semester) =>
    list.map((c, i) => ({ ...c, semester: Number(semester), sort_order: i + 1 }));

  // قراءة حيّة من القاعدة للفصول المعنية؛ لا نعتمد على planCourses المحمّلة قد تكون قديمة.
  const readSemesterPlacements = async (versionId, semesters) => {
    const { data, error } = await supabase
      .from("training_group_plan_courses")
      .select("plan_course_entry_id, plan_version_id, course_id, semester, sort_order, credit_hours")
      .eq("plan_version_id", versionId)
      .in("semester", semesters);
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  };

  // تحديث مواضع الصفوف الموجودة فقط. لا نرسل هوية المقرر أو الساعات أو إصدار الخطة،
  // حتى لا نكتب فوق أي تعديل متزامن لهذه البيانات. إذا اختفى صف قبل الكتابة فسيفشل
  // الإدراج الناقص بسبب أعمدة الجدول الإلزامية بدل إنشاء صف غير مكتمل.
  const applyPlacements = async (rows) => {
    if (!rows.length) return;
    const payload = rows.map((c) => ({
      plan_course_entry_id: c.plan_course_entry_id,
      plan_version_id: c.plan_version_id,
      course_id: c.course_id,
      semester: c.semester,
      sort_order: c.sort_order,
      credit_hours: c.credit_hours
    }));
    const { error } = await supabase
      .from("training_group_plan_courses")
      .upsert(payload, { onConflict: "plan_course_entry_id" });
    if (error) throw error;
  };

  // الصفوف التي تغيّر موضعها فقط.
  const changedPlacements = (before, after) => {
    const old = new Map(before.map((c) => [c.plan_course_entry_id, c]));
    return after.filter((c) => {
      const prev = old.get(c.plan_course_entry_id);
      return !prev || Number(prev.semester) !== Number(c.semester) || Number(prev.sort_order) !== Number(c.sort_order);
    });
  };

  // بعد أي فشل: هل بقيت الفصول كما كانت قبل المحاولة؟ (تأكيد فعلي من القاعدة)
  const placementsUnchanged = async (versionId, semesters, snapshot) => {
    if (!snapshot) return false;
    const now = await readSemesterPlacements(versionId, semesters);
    if (now.length !== snapshot.length) return false;
    const was = new Map(snapshot.map((c) => [c.plan_course_entry_id, c]));
    return now.every((c) => {
      const prev = was.get(c.plan_course_entry_id);
      return prev && Number(prev.semester) === Number(c.semester) && Number(prev.sort_order) === Number(c.sort_order);
    });
  };

  const reorderWithinSemester = async (row, direction) => {
    if (plansBusy || !selectedVersionId) return;
    const semester = Number(row.semester);
    const versionId = selectedVersionId;

    plansBusy = true;
    setPlansMessage("جارٍ إعادة الترتيب...");
    let snapshot = null;
    let wrote = false;
    try {
      snapshot = await readSemesterPlacements(versionId, [semester]);
      const peers = sortBySortOrder(snapshot);
      const idx = peers.findIndex((c) => c.plan_course_entry_id === row.plan_course_entry_id);
      if (idx === -1) throw new Error("لم يعد المقرر موجودًا في هذا الفصل؛ حدّث الصفحة.");
      const target = idx + direction;
      if (target < 0 || target >= peers.length) {
        setPlansMessage("لا يمكن تحريك المقرر أبعد من ذلك داخل الفصل.");
        return;
      }
      [peers[idx], peers[target]] = [peers[target], peers[idx]];
      await applyPlacements(changedPlacements(snapshot, renumberSemester(peers, semester)));
      wrote = true;
    } catch (error) {
      const failure = error?.message || "تعذر إعادة الترتيب.";
      let intact = false;
      let verifyError = null;
      try {
        intact = await placementsUnchanged(versionId, [semester], snapshot);
      } catch (e) {
        verifyError = e;
      }
      try {
        await loadPlanCourses(versionId);
      } catch (reloadError) {
        verifyError = verifyError || reloadError;
      }
      if (intact && !verifyError) {
        setPlansMessage(`${failure} لم يُحفظ أي تغيير؛ الترتيب السابق كما هو.`, true);
      } else {
        setPlansMessage(
          `${failure} تعذر تأكيد حالة الترتيب. لا تنشر المسودة قبل تحديث الخطط ومراجعة ترتيب المقررات. ${verifyError?.message || ""}`,
          true
        );
      }
      return;
    } finally {
      plansBusy = false;
    }

    if (!wrote) return;
    setPlansMessage("تم تحديث الترتيب.");
    try {
      await loadPlanCourses(versionId);
    } catch (error) {
      setPlansMessage(
        `تم حفظ الترتيب، لكن تعذر تحديث العرض: ${error?.message || "خطأ غير معروف"}`,
        true
      );
    }
  };

  const moveCourseToSemester = async (row, newSemester) => {
    if (plansBusy || !selectedVersionId) return;
    if (newSemester === Number(row.semester)) return;
    if (!Number.isInteger(newSemester) || newSemester < 1 || newSemester > 10) {
      setPlansMessage("الفصل يجب أن يكون بين 1 و 10.", true);
      return;
    }

    const versionId = selectedVersionId;
    const oldSemester = Number(row.semester);
    plansBusy = true;
    setPlansMessage("جارٍ نقل المقرر إلى فصل آخر...");
    let snapshot = null;
    try {
      snapshot = await readSemesterPlacements(versionId, [oldSemester, newSemester]);
      const moving = snapshot.find((c) => c.plan_course_entry_id === row.plan_course_entry_id);
      if (!moving || Number(moving.semester) !== oldSemester) {
        throw new Error("تغيّر فصل المقرر منذ آخر تحميل (ربما عُدّل من مكان آخر)؛ حدّث الصفحة.");
      }
      const source = sortBySortOrder(
        snapshot.filter((c) => Number(c.semester) === oldSemester && c.plan_course_entry_id !== moving.plan_course_entry_id)
      );
      // المقرر المنقول يُضاف في نهاية الفصل المستهدف، وبقية مقرراته تحافظ على ترتيبها.
      const target = [...sortBySortOrder(snapshot.filter((c) => Number(c.semester) === newSemester)), moving];
      const after = [...renumberSemester(source, oldSemester), ...renumberSemester(target, newSemester)];
      await applyPlacements(changedPlacements(snapshot, after));
      setPlansMessage(`تم نقل المقرر إلى الفصل ${newSemester}.`);
      try {
        await loadPlanCourses(versionId);
      } catch (reloadError) {
        setPlansMessage(
          `تم حفظ النقل، لكن تعذر تحديث العرض: ${reloadError?.message || "خطأ غير معروف"}`,
          true
        );
      }
    } catch (error) {
      const failure = error?.message || "تعذر نقل المقرر.";
      let intact = false;
      try {
        intact = await placementsUnchanged(versionId, [oldSemester, newSemester], snapshot);
      } catch (_) {
        intact = false;
      }
      try {
        await loadPlanCourses(versionId);
        setPlansMessage(
          intact
            ? `${failure} لم يُحفظ أي تغيير؛ موضع المقرر كما كان.`
            : `${failure} تم تحديث العرض من قاعدة البيانات؛ راجع موضع المقرر قبل النشر.`,
          true
        );
      } catch (reloadError) {
        setPlansMessage(
          `${failure} وتعذر تحديث العرض: ${reloadError?.message || "خطأ غير معروف"}`,
          true
        );
      }
    } finally {
      plansBusy = false;
    }
  };

  const createDraft = async () => {
    if (plansBusy) return;
    const groupNumber = selectedGroupNumber();
    const pathId = pathSelect.value;
    const summary = summaryInput.value.trim();
    if (!groupNumber || !pathId) {
      setPlansMessage("اختر القروب والمسار.", true);
      return;
    }
    if (!isFlexibleGroup(groupNumber)) {
      setPlansMessage("إنشاء المسودة متاح للمجموعات 6–13 فقط.", true);
      return;
    }
    if (!summary) {
      setPlansMessage("ملخص التغيير مطلوب.", true);
      return;
    }
    plansBusy = true;
    createDraftBtn.disabled = true;
    setPlansMessage("جارٍ إنشاء المسودة...");
    try {
      const { data, error } = await supabase.rpc("create_training_group_plan_draft", {
        p_group_number: groupNumber,
        p_path_id: pathId,
        p_change_summary: summary
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      setPlansMessage(
        `تم إنشاء المسودة رقم ${row?.new_version_number ?? "—"} بمقررات: ${row?.copied_course_count ?? "—"} وساعات: ${row?.copied_total_hours ?? "—"}.`
      );
      summaryInput.value = "";
      await loadPlanVersions();
      if (row?.new_plan_version_id) await loadPlanCourses(row.new_plan_version_id);
    } catch (error) {
      setPlansMessage(error?.message || "تعذر إنشاء المسودة.", true);
    } finally {
      plansBusy = false;
      createDraftBtn.disabled = !isFlexibleGroup(selectedGroupNumber());
    }
  };

  const publishDraft = async (planVersionId) => {
    if (plansBusy) return;
    const version = planVersions.find((v) => v.plan_version_id === planVersionId);
    if (!version || version.plan_mode !== "flexible" || version.version_status !== "draft" || version.is_current) {
      setPlansMessage("الإصدار المحدد ليس مسودة مرنة قابلة للنشر.", true);
      return;
    }
    if (!version.based_on_version_id) {
      setPlansMessage("لا يوجد إصدار مرجعي للمقارنة؛ تعذر عرض معاينة النشر.", true);
      return;
    }

    plansBusy = true;
    setPlansMessage("جارٍ إعداد معاينة النشر...");
    try {
      const [baseResult, draftResult] = await Promise.all([
        supabase
          .from("training_group_plan_courses")
          .select("course_id, semester, sort_order, credit_hours")
          .eq("plan_version_id", version.based_on_version_id),
        supabase
          .from("training_group_plan_courses")
          .select("course_id, semester, sort_order, credit_hours")
          .eq("plan_version_id", planVersionId)
      ]);
      if (baseResult.error) throw baseResult.error;
      if (draftResult.error) throw draftResult.error;

      const baseRows = Array.isArray(baseResult.data) ? baseResult.data : [];
      const draftRows = Array.isArray(draftResult.data) ? draftResult.data : [];
      const baseByCourse = new Map(baseRows.map((c) => [c.course_id, c]));
      if (baseRows.length !== draftRows.length) {
        throw new Error("قائمة المقررات في المسودة تختلف عن الإصدار المرجعي.");
      }

      const changed = [];
      for (const draftCourse of draftRows) {
        const before = baseByCourse.get(draftCourse.course_id);
        if (!before || Number(before.credit_hours) !== Number(draftCourse.credit_hours)) {
          throw new Error("تغيرت قائمة المقررات أو ساعاتها؛ لا يمكن نشر هذه المسودة.");
        }
        if (
          Number(before.semester) !== Number(draftCourse.semester) ||
          Number(before.sort_order) !== Number(draftCourse.sort_order)
        ) {
          changed.push({ before, after: draftCourse });
        }
      }

      const courseIds = [...new Set(draftRows.map((c) => c.course_id))];
      const titleMap = new Map();
      if (courseIds.length) {
        const { data: titles, error: titlesError } = await supabase
          .from("courses")
          .select("course_id, title")
          .in("course_id", courseIds);
        if (titlesError) throw titlesError;
        (titles || []).forEach((course) => titleMap.set(course.course_id, course.title));
      }

      const previewLines = changed.map(({ before, after }) => {
        const title = titleMap.get(after.course_id) || after.course_id;
        return `• ${title}: قبل (الفصل ${before.semester}، الترتيب ${before.sort_order})؛ بعد (الفصل ${after.semester}، الترتيب ${after.sort_order})`;
      });
      const preview = changed.length
        ? previewLines.join("\n")
        : "لا توجد تغييرات في الفصول أو ترتيب المقررات.";
      const prompt =
        `معاينة قبل النشر — الإصدار ${version.version_number}\n` +
        `المقررات: ${draftRows.length} · الساعات: ${draftRows.reduce((sum, c) => sum + Number(c.credit_hours || 0), 0)}\n\n` +
        `${preview}\n\nهل تؤكد نشر هذه النسخة؟ ستصبح الحالية وتُستبدل النسخة السابقة.`;
      if (!window.confirm(prompt)) return;

      setPlansMessage("جارٍ نشر المسودة...");
      const { data, error } = await supabase.rpc("publish_training_group_plan_draft", {
        p_plan_version_id: planVersionId
      });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      setPlansMessage(
        `تم النشر. الإصدار ${result?.published_version_number ?? "—"} أصبح الحالي (المقررات: ${result?.published_course_count ?? "—"}).`
      );
      await loadPlanVersions();
    } catch (error) {
      setPlansMessage(error?.message || "تعذر إعداد المعاينة أو نشر المسودة.", true);
    } finally {
      plansBusy = false;
    }
  };

  const cancelDraft = async (planVersionId) => {
    if (plansBusy) return;
    const reason = window.prompt("سبب إلغاء المسودة:");
    if (reason === null) return;
    if (!String(reason).trim()) {
      setPlansMessage("سبب الإلغاء مطلوب.", true);
      return;
    }
    plansBusy = true;
    setPlansMessage("جارٍ إلغاء المسودة...");
    try {
      const { error } = await supabase.rpc("cancel_training_group_plan_draft", {
        p_plan_version_id: planVersionId,
        p_cancel_reason: String(reason).trim()
      });
      if (error) throw error;
      setPlansMessage("تم إلغاء المسودة.");
      await loadPlanVersions();
      coursesBox.replaceChildren(make("p", "", "اختر إصدار خطة لعرض المقررات."));
    } catch (error) {
      setPlansMessage(error?.message || "تعذر إلغاء المسودة.", true);
    } finally {
      plansBusy = false;
    }
  };

  const refreshPlansContext = async () => {
    try {
      if (!trainingGroups.length) await loadTrainingGroups();
      await loadPlanVersions();
      setPlansMessage("تم تحديث قائمة الخطط.");
    } catch (error) {
      setPlansMessage(error?.message || "تعذر تحميل الخطط.", true);
    }
  };

  plansRefresh.addEventListener("click", refreshPlansContext);
  createDraftBtn.addEventListener("click", createDraft);
  groupSelect.addEventListener("change", () => {
    const n = selectedGroupNumber();
    createDraftBtn.disabled = !isFlexibleGroup(n);
    draftForm.hidden = !isFlexibleGroup(n);
    draftForm.hidden = !isFlexibleGroup(n);
    loadPlanVersions().catch((error) =>
      setPlansMessage(error?.message || "تعذر تحميل الإصدارات.", true)
    );
  });
  pathSelect.addEventListener("change", () => {
    loadPlanVersions().catch((error) =>
      setPlansMessage(error?.message || "تعذر تحميل الإصدارات.", true)
    );
  });

  const ensurePlansBootstrapped = async () => {
    try {
      if (!trainingGroups.length) await loadTrainingGroups();
    } catch (error) {
      setPlansMessage(error?.message || "تعذر تحميل المجموعات التدريبية.", true);
    }
  };


  // ===== إدارة الجداول الأسبوعية المرنة =====
  const schedulesSection = make("section", "role-workspace-note cp-admin-panel");
  schedulesSection.append(
    make("h2", "", "إدارة الجداول الأسبوعية"),
    make("p", "", "اختر المجموعة ونمط الدراسة، ثم أضف حصص المقررات بالأيام والأوقات التي تحددها. يمكن تعديل الحصص وحذفها، وإظهار الجدول أو إخفاؤه، وتفعيله أو إعادته إلى مسودة.")
  );
  const scheduleControls = make("div", "cp-admin-form");
  const scheduleGroupField = make("label", "cp-admin-field");
  scheduleGroupField.append(make("span", "", "المجموعة التدريبية"));
  const scheduleGroupSelect = make("select");
  scheduleGroupSelect.append(new Option("جارٍ تحميل المجموعات...", ""));
  scheduleGroupField.append(scheduleGroupSelect);
  const deliveryField = make("label", "cp-admin-field");
  deliveryField.append(make("span", "", "نمط الدراسة"));
  const deliverySelect = make("select");
  deliverySelect.append(new Option("حضوري", "حضوري"), new Option("عن بُعد", "عن بعد"));
  deliveryField.append(deliverySelect);
  const scheduleRefresh = button("تحميل الجداول", "cp-admin-button cp-admin-secondary");
  scheduleControls.append(scheduleGroupField, deliveryField, scheduleRefresh);

  const scheduleCreateForm = make("form", "cp-admin-form");
  const scheduleTitleField = field("عنوان الجدول (اختياري)", "schedule_title", "", "text");
  const scheduleNotesField = field("ملاحظات (اختياري)", "schedule_notes", "", "text");
  const scheduleCreateButton = button("إنشاء جدول جديد");
  scheduleCreateButton.type = "submit";
  scheduleCreateForm.append(scheduleTitleField, scheduleNotesField, scheduleCreateButton);
  const scheduleMessage = make("p", "cp-admin-message");
  scheduleMessage.hidden = true;
  scheduleMessage.setAttribute("role", "status");
  scheduleMessage.setAttribute("aria-live", "polite");
  const schedulesList = make("div", "cp-admin-log");
  const slotEditor = make("section", "cp-admin-log-item");
  slotEditor.hidden = true;
  slotEditor.append(make("h3", "", "إضافة / تعديل حصة"));
  const slotForm = make("form", "cp-admin-form");
  const slotCourseField = make("label", "cp-admin-field");
  slotCourseField.append(make("span", "", "المقرر"));
  const slotCourseSelect = make("select");
  slotCourseField.append(slotCourseSelect);
  const slotInstructorField = make("label", "cp-admin-field");
  slotInstructorField.append(make("span", "", "المدرس"));
  const slotInstructorSelect = make("select");
  slotInstructorSelect.append(new Option("اختر المدرس", ""));
  slotInstructorField.append(slotInstructorSelect);
  const slotDayField = make("label", "cp-admin-field");
  slotDayField.append(make("span", "", "يوم المحاضرة"));
  const slotDaySelect = make("select");
  [[1,"الاثنين"],[2,"الثلاثاء"],[3,"الأربعاء"],[4,"الخميس"],[5,"الجمعة"],[6,"السبت"],[7,"الأحد"]].forEach(([v,l])=>slotDaySelect.append(new Option(l,String(v))));
  slotDayField.append(slotDaySelect);
  const slotStartField = field("وقت البداية", "start_time", "09:00", "time", true);
  const slotEndField = field("وقت النهاية", "end_time", "10:00", "time", true);
  const slotLocationField = field("الموقع / رابط المحاضرة (اختياري)", "location", "", "text");
  const slotNotesField = field("ملاحظات (اختياري)", "slot_notes", "", "text");
  const slotSave = button("حفظ الحصة"); slotSave.type = "submit";
  const slotCancel = button("إلغاء", "cp-admin-button cp-admin-button cp-admin-secondary");
  slotForm.append(slotCourseField, slotInstructorField, slotDayField, slotStartField, slotEndField, slotLocationField, slotNotesField, slotSave, slotCancel);
  slotEditor.append(slotForm);
  schedulesSection.append(scheduleControls, scheduleCreateForm, scheduleMessage, schedulesList, slotEditor);

  let scheduleRows = [];
  // يمنع عمليات التحميل المتزامنة من إضافة البطاقات أكثر من مرة.
  let scheduleLoadToken = 0;
  let currentSchedule = null;
  let scheduleCourses = [];
  let scheduleCourseGroups = new Map();
  let scheduleInstructors = [];
  let editingSlotId = null;
  let editingSlotGroupId = null; let editingSlotCourseId = null;
  let schedulesInitialized = false;
  const scheduleSay = (message, isError=false) => {
    scheduleMessage.hidden = !message;
    scheduleMessage.textContent = message;
    scheduleMessage.dataset.state = isError ? "error" : "success";
  };
  const selectedScheduleGroup = () => trainingGroups.find(g => g.training_group_id === scheduleGroupSelect.value);
  const resetSlotEditor = () => { editingSlotId=null; editingSlotGroupId=null; editingSlotCourseId=null; slotForm.reset(); slotForm.elements.start_time.value="09:00"; slotForm.elements.end_time.value="10:00"; slotEditor.hidden=true; };
  const loadScheduleCourses = async (group) => {
    scheduleCourses=[]; scheduleCourseGroups=new Map();
    if (!group?.current_term_id) throw new Error("لا يوجد فصل دراسي حالي مرتبط بهذه المجموعة (current_term_id).");
    const {data: versions,error: versionError}=await supabase.from("training_group_plan_versions")
      .select("plan_version_id,version_number,version_status,is_current")
      .eq("training_group_id",group.training_group_id).eq("is_current",true).limit(1);
    if(versionError) throw versionError;
    const version=versions?.[0];
    if(!version) throw new Error("لا توجد خطة حالية للمجموعة؛ اربط المجموعة بخطة منشورة أولاً.");
    const {data: planRows,error: planError}=await supabase.from("training_group_plan_courses")
      .select("course_id,semester,sort_order,credit_hours").eq("plan_version_id",version.plan_version_id)
      .order("semester",{ascending:true}).order("sort_order",{ascending:true});
    if(planError) throw planError;
    // حمّل مقررات الخطة كلها لعرض حصص الفصول السابقة والحالية،
    // مع إبقاء قائمة الإضافة الافتراضية على المستوى الحالي.
    const allPlanRows=planRows||[];
    const currentPlanRows=allPlanRows.filter(r=>Number(r.semester)===Number(group.current_semester));
    const ids=[...new Set(allPlanRows.map(r=>r.course_id).filter(Boolean))];
    if(!ids.length) throw new Error("لا توجد مقررات في الخطة الحالية.");
    const [{data: coursesData,error: coursesError},{data: groupsData,error: groupsError}]=await Promise.all([
      supabase.from("courses").select("course_id,title").in("course_id",ids),
      supabase.from("course_groups").select("group_id,course_id,term_id,training_group_id,is_active").eq("training_group_id",group.training_group_id).in("course_id",ids)
    ]);
    if(coursesError) throw coursesError; if(groupsError) throw groupsError;
    const titles=new Map((coursesData||[]).map(c=>[c.course_id,c.title]));
    scheduleCourses=allPlanRows.map(r=>({...r,title:titles.get(r.course_id)||"مقرر دون عنوان"}));
    (groupsData||[]).filter(g=>g.is_active!==false).forEach(g=>scheduleCourseGroups.set(`${g.term_id}:${g.course_id}`,g));
    slotCourseSelect.replaceChildren(new Option("اختر المقرر", ""));
    currentPlanRows.forEach(r=>{
      const course=scheduleCourses.find(c=>c.course_id===r.course_id);
      if(course) slotCourseSelect.append(new Option(`${course.title} — ${course.credit_hours??""} ساعة`,course.course_id));
    });
    try {
      const {data: instructors,error: instructorsError}=await supabase.rpc("admin_list_instructors");
      if(instructorsError) throw instructorsError;
      scheduleInstructors=(instructors||[]).map(person=>({
        id: person.instructor_id??person.id??person.user_id,
        name: person.full_name??person.instructor_name??person.display_name??person.name
      })).filter(person=>person.id&&person.name);
      slotInstructorSelect.replaceChildren(new Option("بدون إسناد مدرس", ""));
      scheduleInstructors.forEach(person=>slotInstructorSelect.append(new Option(String(person.name),String(person.id))));
    } catch(instructorError) {
      console.warn("تعذر تحميل قائمة المدرسين:",instructorError);
      slotInstructorSelect.replaceChildren(new Option("تعذر تحميل المدرسين", ""));
    }
  };
  const loadSchedules = async () => {
    const loadToken = ++scheduleLoadToken;
    const group=selectedScheduleGroup();
    schedulesList.replaceChildren(); resetSlotEditor(); currentSchedule=null;
    if(!group){scheduleSay("اختر المجموعة أولاً.",true);return;}
    if(!group.current_term_id){scheduleSay("المجموعة لا تملك فصلًا دراسيًا حاليًا (current_term_id).",true);return;}
    scheduleRefresh.disabled=true;
    try {
      await loadScheduleCourses(group);
      if (loadToken !== scheduleLoadToken) return;
      const {data,error}=await supabase.from("course_group_schedules")
        .select("schedule_id,training_group_id,term_id,delivery_mode,version_number,status,effective_from,effective_to,title,notes,is_visible,created_at")
        .eq("training_group_id",group.training_group_id)
        .eq("delivery_mode",deliverySelect.value).order("version_number",{ascending:false}).order("created_at",{ascending:false});
      if(error) throw error;
      if (loadToken !== scheduleLoadToken) return;
      scheduleRows=data||[];
      if(!scheduleRows.length){schedulesList.append(make("p","","لا يوجد جدول لهذا الاختيار. أنشئ جدولاً جديداً للبدء."));scheduleSay("تم تحميل المقررات. لا يوجد جدول محفوظ بعد.");return;}
      scheduleRows.forEach(schedule=>{
        const item=make("article","cp-admin-log-item");
        item.append(make("h3","",schedule.title||`جدول ${schedule.delivery_mode} — إصدار ${schedule.version_number}`));
        item.append(make("p","",`الحالة: ${schedule.status} · الظهور: ${schedule.is_visible===false?"مخفي":"ظاهر"} · الإصدار: ${schedule.version_number}`));
        const actions=make("div","cp-admin-form");
        const view=button("إدارة الحصص"); view.addEventListener("click",()=>openSchedule(schedule));
        const visibility=button(schedule.is_visible===false?"إظهار الجدول":"إخفاء الجدول","cp-admin-button cp-admin-secondary");
        visibility.addEventListener("click",async()=>{try{const {error}=await supabase.from("course_group_schedules").update({is_visible:schedule.is_visible===false}).eq("schedule_id",schedule.schedule_id);if(error)throw error;scheduleSay("تم تحديث ظهور الجدول.");await loadSchedules();}catch(e){scheduleSay(e.message,true);}});
        const activate=button(schedule.status==="active"?"إعادته إلى مسودة":"تفعيل الجدول","cp-admin-button cp-admin-secondary");
        activate.addEventListener("click",async()=>{const next=schedule.status==="active"?"draft":"active";if(next==="active"&&!window.confirm("تفعيل هذا الجدول؟ تأكد من صحة جميع الحصص."))return;try{const {error}=await supabase.from("course_group_schedules").update({status:next}).eq("schedule_id",schedule.schedule_id);if(error)throw error;scheduleSay("تم تحديث حالة الجدول.");await loadSchedules();}catch(e){scheduleSay(e.message,true);}});
        const remove=button("حذف الجدول","cp-admin-button cp-admin-secondary");
        remove.addEventListener("click",async()=>{if(!window.confirm("حذف الجدول وجميع حصصه؟ لا يمكن التراجع عن الحذف."))return;try{const {error: slotError}=await supabase.from("course_group_schedule_slots").delete().eq("schedule_id",schedule.schedule_id);if(slotError)throw slotError;const {error}=await supabase.from("course_group_schedules").delete().eq("schedule_id",schedule.schedule_id);if(error)throw error;scheduleSay("تم حذف الجدول.");await loadSchedules();}catch(e){scheduleSay(e.message,true);}});
        actions.append(view,visibility,activate,remove);item.append(actions);schedulesList.append(item);
      });
      scheduleSay(`تم تحميل ${scheduleRows.length} جدول/إصدار.`);
    } catch(error){
      if (loadToken === scheduleLoadToken) scheduleSay(error.message||"تعذر تحميل الجداول.",true);
    }
    finally{
      if (loadToken === scheduleLoadToken) scheduleRefresh.disabled=false;
    }
  };
  const openSchedule = async (schedule) => {
    // Always use the complete row loaded by loadSchedules; create-flow lookups may be partial.
    const completeSchedule = scheduleRows.find((row) => row.schedule_id === schedule?.schedule_id) || schedule;
    if (!completeSchedule?.schedule_id) {
      scheduleSay("تعذر تحديد الجدول المطلوب.", true);
      return;
    }
    schedule = completeSchedule;
    currentSchedule=schedule; resetSlotEditor(); schedulesList.querySelectorAll(".cp-admin-log-item").forEach(n=>n.dataset.selected="false");
    const selectedGroup=selectedScheduleGroup();
    const scheduleSemester=schedule.term_id===selectedGroup?.current_term_id
      ? Number(selectedGroup?.current_semester)
      : Math.max(1,Number(selectedGroup?.current_semester||1)-1);
    slotCourseSelect.replaceChildren(new Option("اختر المقرر", ""));
    scheduleCourses.filter(c=>Number(c.semester)===scheduleSemester).forEach(c=>{
      slotCourseSelect.append(new Option(`${c.title} — ${c.credit_hours??""} ساعة`,c.course_id));
    });
    slotEditor.hidden=false;
    const {data,error}=await supabase.from("course_group_schedule_slots")
      .select("slot_id,schedule_id,course_id,group_id,day_of_week,start_time,end_time,instructor_id,location,notes,sort_order")
      .eq("schedule_id",schedule.schedule_id).order("day_of_week",{ascending:true}).order("start_time",{ascending:true});
    if(error){scheduleSay(error.message,true);return;}
    const item=make("article","cp-admin-log-item");
    item.append(make("h3","",`حصص ${schedule.title || (schedule.delivery_mode === "online" ? "عن بُعد" : schedule.delivery_mode === "in_person" ? "حضوري" : schedule.delivery_mode || "الجدول المحدد")}`));
    const days=["","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"];
    const instructorNames=new Map(scheduleInstructors.map(person=>[String(person.id),String(person.name)]));
    (data||[]).forEach(slot=>{
      const course=scheduleCourses.find(c=>c.course_id===slot.course_id);
      const instructorName=slot.instructor_id?instructorNames.get(String(slot.instructor_id)):null;
      const row=make("div","cp-admin-form");
      const details=[days[slot.day_of_week]||slot.day_of_week,`${slot.start_time}–${slot.end_time}`,course?.title||"مقرر"];
      if(instructorName) details.push(`المدرس: ${instructorName}`);
      row.append(make("p","",details.join(" · ")));
      const edit=button("تعديل","cp-admin-button cp-admin-secondary");edit.addEventListener("click",()=>{editingSlotId=slot.slot_id;editingSlotGroupId=slot.group_id;editingSlotCourseId=slot.course_id;slotCourseSelect.value=slot.course_id;slotInstructorSelect.value=slot.instructor_id?String(slot.instructor_id):"";slotDaySelect.value=String(slot.day_of_week);slotForm.elements.start_time.value=String(slot.start_time).slice(0,5);slotForm.elements.end_time.value=String(slot.end_time).slice(0,5);slotForm.elements.location.value=slot.location||"";slotForm.elements.slot_notes.value=slot.notes||"";slotEditor.hidden=false;slotEditor.scrollIntoView({behavior:"smooth",block:"nearest"});});
      const del=button("حذف الحصة","cp-admin-button cp-admin-secondary");del.addEventListener("click",async()=>{if(!window.confirm("حذف هذه الحصة؟"))return;try{const {error}=await supabase.from("course_group_schedule_slots").delete().eq("slot_id",slot.slot_id);if(error)throw error;scheduleSay("تم حذف الحصة.");await openSchedule(schedule);}catch(e){scheduleSay(e.message,true);}});
      row.append(edit,del);item.append(row);
    });
    const old=schedulesList.querySelector("[data-schedule-slots]");if(old)old.remove();item.dataset.scheduleSlots="true";schedulesList.append(item);
    scheduleSay(`تم عرض ${data?.length||0} حصة. يمكنك إضافة حصة جديدة من النموذج.`);
  };
  scheduleCreateForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const group = selectedScheduleGroup();
    if (!group) {
      scheduleSay("اختر المجموعة أولاً.", true);
      return;
    }

    const deliveryMode = deliverySelect.value;
    if (!deliveryMode) {
      scheduleSay("اختر نمط الدراسة.", true);
      return;
    }

    if (!group.current_term_id) {
      scheduleSay("المجموعة لا تملك فصلًا دراسيًا حاليًا (current_term_id).", true);
      return;
    }

    scheduleCreateButton.disabled = true;
    try {
      // جلب الجداول الحالية لنفس المجموعة + الفصل الحالي + النمط
      const { data: existing, error: fetchError } = await supabase
        .from("course_group_schedules")
        .select(
          "schedule_id, training_group_id, term_id, delivery_mode, version_number, status, title, notes, is_visible, effective_from, effective_to, created_at"
        )
        .eq("training_group_id", group.training_group_id)
        .eq("term_id", group.current_term_id)
        .eq("delivery_mode", deliveryMode)
        .order("version_number", { ascending: false })
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      const rows = existing || [];

      // أحدث مسودة (بعد الترتيب التنازلي حسب الإصدار ثم تاريخ الإنشاء)
      const draft = rows.find((r) => r.status === "draft");
      const active = rows.find((r) => r.status === "active");

      // 1) توجد مسودة → افتح الأحدث ولا تنشئ جديدة
      if (draft) {
        scheduleSay(`توجد مسودة بالفعل (إصدار ${draft.version_number}). تم فتحها.`);
        await loadSchedules();
        const refreshedDraft = scheduleRows.find((row) => row.schedule_id === draft.schedule_id);
        if (!refreshedDraft) throw new Error("تعذر العثور على المسودة بعد تحديث قائمة الجداول.");
        await openSchedule(refreshedDraft);
        return;
      }

      // 2) يوجد جدول معتمد ولا توجد مسودة → لا تنشئ تلقائيًا
      if (active) {
        scheduleSay(
          `يوجد جدول معتمد (إصدار ${active.version_number}). لإنشاء إصدار جديد استخدم إجراءً صريحًا لاحقًا. لم يتم إنشاء سجل مكرر.`,
          true
        );
        await loadSchedules();
        return;
      }

      // 3) لا يوجد أي جدول → أنشئ المسودة الأولى فقط
      const nextVersion =
        rows.reduce((max, r) => Math.max(max, Number(r.version_number) || 0), 0) + 1;

      const payload = {
        training_group_id: group.training_group_id,
        term_id: group.current_term_id,
        delivery_mode: deliveryMode,
        version_number: nextVersion,
        status: "draft",
        effective_from: new Date().toISOString().slice(0, 10),
        title: scheduleCreateForm.elements.schedule_title.value.trim() || null,
        notes: scheduleCreateForm.elements.schedule_notes.value.trim() || null,
        is_visible: true,
      };

      const { data, error } = await supabase
        .from("course_group_schedules")
        .insert(payload)
        .select(
          "schedule_id, training_group_id, term_id, delivery_mode, version_number, status, effective_from, effective_to, title, notes, is_visible, created_at"
        )
        .single();

      if (error) throw error;

      scheduleCreateForm.reset();
      scheduleSay(`تم إنشاء المسودة الأولى (إصدار ${data.version_number}).`);
      await loadSchedules();
      await openSchedule(data);
    } catch (e) {
      scheduleSay(e.message || "تعذر إنشاء الجدول.", true);
    } finally {
      scheduleCreateButton.disabled = false;
    }
  });
  slotForm.addEventListener("submit",async event=>{
    event.preventDefault();if(!currentSchedule){scheduleSay("اختر جدولاً أولاً.",true);return;}
    const courseId=slotCourseSelect.value,courseGroup=scheduleCourseGroups.get(`${currentSchedule.term_id}:${courseId}`),groupId=editingSlotId&&courseId===editingSlotCourseId?(editingSlotGroupId||courseGroup?.group_id):(courseGroup?.group_id);const start=slotForm.elements.start_time.value,end=slotForm.elements.end_time.value;
    if(!courseId){scheduleSay("اختر المقرر أولاً.",true);return;}
    if(!start||!end||start>=end){scheduleSay("وقت النهاية يجب أن يكون بعد وقت البداية.",true);return;}
    slotSave.disabled=true;
    const wasEditing=Boolean(editingSlotId);
    try{const payload={schedule_id:currentSchedule.schedule_id,course_id:courseId,group_id:groupId||null,day_of_week:Number(slotDaySelect.value),start_time:start,end_time:end,location:slotForm.elements.location.value.trim()||null,notes:slotForm.elements.slot_notes.value.trim()||null,instructor_id:slotInstructorSelect.value||null};
      let result;if(editingSlotId)result=await supabase.from("course_group_schedule_slots").update(payload).eq("slot_id",editingSlotId);else result=await supabase.from("course_group_schedule_slots").insert(payload);
      if(result.error)throw result.error;resetSlotEditor();scheduleSay(wasEditing?"تم تعديل الحصة.":"تمت إضافة الحصة.");await openSchedule(currentSchedule);
    }catch(e){scheduleSay(e.message||"تعذر حفظ الحصة.",true);}finally{slotSave.disabled=false;}
  });
  slotCourseSelect.addEventListener("change",()=>{
    slotInstructorSelect.value="";
  });
  slotCancel.addEventListener("click",resetSlotEditor);
  scheduleRefresh.addEventListener("click",loadSchedules);
  scheduleGroupSelect.addEventListener("change",loadSchedules);
  deliverySelect.addEventListener("change",loadSchedules);
  const bootstrapScheduleManager = async () => {
    try {if(!trainingGroups.length)await loadTrainingGroups();scheduleGroupSelect.replaceChildren(new Option("اختر المجموعة", ""));trainingGroups.forEach(g=>scheduleGroupSelect.append(new Option(`المجموعة ${g.group_number}`,g.training_group_id)));schedulesInitialized=true;}
    catch(e){scheduleSay(e.message||"تعذر تحميل المجموعات.",true);}
  };

  const pageDefinitions = [
    { id: "overview", title: "الرئيسية ونظرة عامة", group: "الرئيسية", panels: [], description: "مركز متابعة المنظومة التعليمية. ستُعرض المؤشرات هنا بعد ربطها بمصادر البيانات الفعلية؛ لا تُعرض أرقام تجريبية." },
    { id: "academic", title: "الهيكل الأكاديمي", group: "التشغيل الأكاديمي", panels: [academicSection, plansSection], description: "عرض الفصول الدراسية وخطط القروبات التدريبية." },
    { id: "courses", title: "المقررات والشعب", group: "التشغيل الأكاديمي", panels: [], description: "إدارة المقررات والقروبات والتسجيلات وفق البيانات والعلاقات الحالية." },
    { id: "schedules", title: "الجداول الدراسية والجلسات", group: "التشغيل الأكاديمي", panels: [schedulesSection, sessionsSection], description: "إدارة الجداول الأسبوعية وحصصها، إلى جانب الجلسات المجدولة." },
    { id: "assessments", title: "الواجبات والتقييمات", group: "التشغيل الأكاديمي", panels: [], description: "قسم مخصص للواجبات والتقييمات؛ لم تُنقل إليه وظائف بعد." },
    { id: "free-courses", title: "الدورات والكورسات الحرة", group: "المسارات والمجتمع", panels: [], description: "إدارة الدورات الحرة بصورة مستقلة عن الهيكل الأكاديمي المنتظم." },
    { id: "career", title: "المسارات المهنية والشهادات", group: "المسارات والمجتمع", panels: [], description: "إدارة المسارات المهنية والتحضير للشهادات." },
    { id: "partners", title: "التدريب والشركاء", group: "المسارات والمجتمع", panels: [], description: "إدارة فرص التدريب والشراكات." },
    { id: "users", title: "المستخدمون والصلاحيات", group: "الإدارة والحوكمة", panels: [], description: "إدارة الحسابات والأدوار والصلاحيات وفق ضوابط النظام." },
    { id: "attendance", title: "الحضور والانضباط", group: "الإدارة والحوكمة", panels: [header, status, institution, coursesSection, summarySection, logSection, correctionSection], description: "إدارة سياسات الحضور وملخصات الغياب وسجل تغييرات السياسات وتصحيح سجلات الجلسات المكتملة." },
    { id: "reports", title: "التقارير والجودة", group: "الإدارة والحوكمة", panels: [], description: "مركز التقارير ومتابعة الجودة؛ ستربط تقاريره بمصادر البيانات المعتمدة." },
    { id: "settings", title: "الإعدادات والتكامل", group: "الإدارة والحوكمة", panels: [], description: "إعدادات المنصة والتكاملات وسجل الحوكمة." }
  ];

  const pages = new Map();
  const groupOrder = ["الرئيسية", "التشغيل الأكاديمي", "المسارات والمجتمع", "الإدارة والحوكمة"];
  for (const groupName of groupOrder) {
    nav.append(make("p", "cp-admin-nav-group", groupName));
    for (const definition of pageDefinitions.filter(item => item.group === groupName)) {
      const navButton = button(definition.title, "cp-admin-nav-item");
      navButton.dataset.adminPage = definition.id;
      navButton.setAttribute("aria-controls", `cp-admin-page-${definition.id}`);
      navButton.setAttribute("aria-current", "false");
      nav.append(navButton);

      const page = make("section", "cp-admin-page");
      page.id = `cp-admin-page-${definition.id}`;
      page.hidden = true;
      page.setAttribute("aria-label", definition.title);
      if (definition.panels.length) {
        page.append(...definition.panels);
      } else {
        const placeholder = make("div", "cp-admin-placeholder");
        placeholder.append(make("h2", "", definition.title), make("p", "", definition.description));
        page.append(placeholder);
      }
      pages.set(definition.id, page);
      content.append(page);
    }
  }

  const showAdminPage = (pageId) => {
    const definition = pageDefinitions.find(item => item.id === pageId);
    if (!definition) return;
    for (const [id, page] of pages) page.hidden = id !== pageId;
    nav.querySelectorAll("[data-admin-page]").forEach(item => {
      const active = item.dataset.adminPage === pageId;
      item.setAttribute("aria-current", active ? "page" : "false");
    });
    pageTitle.textContent = definition.title;
  };
  nav.addEventListener("click", event => {
    const target = event.target.closest("[data-admin-page]");
    if (target) {
      showAdminPage(target.dataset.adminPage);
      if (target.dataset.adminPage === "academic") {
        loadAcademicTerms();
        ensurePlansBootstrapped();
      }
      if (target.dataset.adminPage === "schedules") {
        bootstrapScheduleManager().then(() => loadSchedules());
      }
    }
  });

  sidebar.append(brand, nav);
  shell.append(sidebar, content);
  main.append(shell);
  root.append(main);
  showAdminPage("overview");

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
