export async function init({ supabase, root, role }) {
  if (!root) return;

  if (role !== "instructor" && role !== "admin") {
    root.textContent = "غير مخوّل بالوصول إلى وحدة المدرّس.";
    return;
  }

  const { data: authData, error: authErr } = await supabase.auth.getUser();
  const user = authData?.user;

  if (authErr || !user) {
    root.textContent = "يلزم تسجيل الدخول للوصول إلى وحدة المدرّس.";
    return;
  }

  root.innerHTML = `
    <section class="cp-instructor-shell" dir="rtl">
      <h2>إدارة الجلسات والحضور</h2>

      <section id="cp-instructor-weekly-schedule" style="margin:20px 0;padding:18px;border:1px solid #ddd;border-radius:12px">
        <h3>الجدول الدراسي</h3>
        <label for="cp-instructor-schedule-group">عرض الجدول</label>
        <select id="cp-instructor-schedule-group" style="display:block;width:100%;padding:10px;margin:8px 0 14px">
          <option value="">جميع المجموعات</option>
        </select>
        <p id="cp-instructor-schedule-message" role="status" aria-live="polite">جارٍ تحميل الجدول...</p>
        <div id="cp-instructor-schedule-list" style="overflow-x:auto"></div>
      </section>
      <section style="margin:20px 0;padding:18px;border:1px solid #ddd;border-radius:12px">
        <h3>إنشاء جلسة تدريبية</h3>
        <form id="cp-session-form">
          <label>المقرر</label>
          <select id="cp-session-course" required style="display:block;width:100%;padding:10px;margin:8px 0 14px"></select>

          <label>الشعبة (اختياري إذا كنت مدرّس المقرر)</label>
          <select id="cp-session-group" style="display:block;width:100%;padding:10px;margin:8px 0 14px">
            <option value="">جلسة عامة للمقرر</option>
          </select>

          <label>عنوان الجلسة</label>
          <input id="cp-session-title" type="text" maxlength="200" placeholder="عنوان الجلسة"
            style="display:block;width:100%;padding:10px;margin:8px 0 14px">

          <label>بداية الجلسة</label>
          <input id="cp-session-start" type="datetime-local" required
            style="display:block;width:100%;padding:10px;margin:8px 0 14px">

          <label>نهاية الجلسة</label>
          <input id="cp-session-end" type="datetime-local" required
            style="display:block;width:100%;padding:10px;margin:8px 0 14px">

          <label>الموقع</label>
          <input id="cp-session-location" type="text" placeholder="اختياري"
            style="display:block;width:100%;padding:10px;margin:8px 0 14px">

          <label>نوع الموقع</label>
          <select id="cp-session-location-type" style="display:block;width:100%;padding:10px;margin:8px 0 14px">
            <option value="">غير محدد</option>
            <option value="onsite">حضوري</option>
            <option value="online">عن بُعد</option>
            <option value="hybrid">مدمج</option>
          </select>

          <button id="cp-session-submit" type="submit">إنشاء الجلسة</button>
        </form>
        <p id="cp-session-message" role="status" aria-live="polite"></p>
      </section>

      <section style="margin:20px 0">
        <h3>الجلسات</h3>
        <div id="cp-session-list">جارٍ تحميل الجلسات...</div>
      </section>

      <section id="cp-attendance-workspace" style="margin:20px 0;padding:18px;border:1px solid #ddd;border-radius:12px">
  <h3>كشف تحضير المحاضرة</h3>

  <label>الجلسة / المحاضرة</label>
  <select id="cp-att-session" style="display:block;width:100%;padding:10px;margin:8px 0 14px"></select>

  <div id="cp-att-info" style="padding:12px;background:#f5f5f5;border-radius:8px;margin:12px 0"></div>

  <label style="display:flex;align-items:center;gap:8px;margin:14px 0">
    <input id="cp-att-all-present" type="checkbox">
    تحديد حضور جميع الطلاب
  </label>

  <div style="overflow-x:auto">
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr>
          <th style="padding:10px;text-align:right">الطالب</th>
          <th style="padding:10px;text-align:right">حالة الحضور</th>
        </tr>
      </thead>
      <tbody id="cp-att-roster">
        <tr><td colspan="2">اختر جلسة لتحميل كشف الطلاب.</td></tr>
      </tbody>
    </table>
  </div>

  <label style="display:block;margin-top:14px">ملاحظات عامة (اختياري)</label>
  <textarea id="cp-att-notes" maxlength="1000" style="display:block;width:100%;padding:10px;margin:8px 0 14px"></textarea>

  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button id="cp-att-submit" type="button">حفظ التحضير</button>
    <button id="cp-att-print" type="button">طباعة الكشف</button>
  </div>

  <p id="cp-att-message" role="status" aria-live="polite"></p>
</section>

      <section id="cp-course-summary-workspace" style="margin:20px 0;padding:18px;border:1px solid #ddd;border-radius:12px">
        <h3>ملخص غياب المقرر</h3>
        <p style="color:#555">نتائج محسوبة من الخادم عبر get_course_attendance_summary ضمن نطاق المقررات المسندة إليك.</p>
        <label>المقرر</label>
        <select id="cp-sum-course" style="display:block;width:100%;padding:10px;margin:8px 0 14px"></select>
        <button id="cp-sum-load" type="button">تحميل الملخص</button>
        <p id="cp-sum-message" role="status" aria-live="polite"></p>
        <div id="cp-sum-list"></div>
      </section>
    </section>
  `;

  const $ = (id) => root.querySelector(`#${id}`);
  const courseSelect = $("cp-session-course");
  const groupSelect = $("cp-session-group");
  const form = $("cp-session-form");
  const submit = $("cp-session-submit");
  const message = $("cp-session-message");
  const sessionList = $("cp-session-list");

  let courses = [];
  let groups = [];
  let sessions = [];
  const attendanceSession = $("cp-att-session");
  const attendanceRoster = $("cp-att-roster");
  const attendanceInfo = $("cp-att-info");
  const attendanceAll = $("cp-att-all-present");
  const attendanceNotes = $("cp-att-notes");
  const attendanceSubmit = $("cp-att-submit");
  const attendancePrint = $("cp-att-print");
  const attendanceMessage = $("cp-att-message");
  const summaryCourse = $("cp-sum-course");
  const summaryLoad = $("cp-sum-load");
  const summaryMessage = $("cp-sum-message");
  const summaryList = $("cp-sum-list");
  const instructorScheduleGroup = $("cp-instructor-schedule-group");
  const instructorScheduleMessage = $("cp-instructor-schedule-message");
  const instructorScheduleList = $("cp-instructor-schedule-list");

  let roster = [];
  let attendanceBusy = false;
  let summaryBusy = false;

  function attendanceNotice(text, success = false) {
    attendanceMessage.textContent = text;
    attendanceMessage.style.color = success ? "green" : "#b42318";
  }

  function summaryNotice(text, success = false) {
    if (!summaryMessage) return;
    summaryMessage.textContent = text;
    summaryMessage.style.color = success ? "green" : "#b42318";
  }

  function cpFormatSummaryUnits(value) {
    if (value === null || value === undefined || value === "") return "—";
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(2) : "—";
  }

  function cpAppendCourseSummaryRow(container, row) {
    const block = document.createElement("article");
    block.className = "cp-course-attendance-summary-row";
    block.style.cssText =
      "border:1px solid #ddd;border-radius:12px;padding:12px 14px;margin:10px 0;background:#fff";

    const title = document.createElement("h4");
    title.style.margin = "0 0 8px";
    title.textContent =
      (row.out_student_name || "طالب") + " — " + (row.out_course_title || "مقرر");
    block.appendChild(title);

    const line = (label) => {
      const p = document.createElement("p");
      p.style.margin = "4px 0";
      p.textContent = label;
      block.appendChild(p);
    };

    if (row.out_policy_status === "policy_incomplete") {
      line("سياسة الحضور غير مكتملة؛ لم تُحتسب نسبة الغياب أو حالة التجاوز.");
    } else {
      line("الوحدات المخططة: " + cpFormatSummaryUnits(row.out_planned_units));
      line("الوحدات المؤهلة: " + cpFormatSummaryUnits(row.out_eligible_units));
      line(
        "وحدات الغياب الفعلية: " +
          cpFormatSummaryUnits(row.out_effective_absence_units)
      );
      line(
        "نسبة الغياب: " +
          (row.out_absence_pct == null || row.out_absence_pct === ""
            ? "—"
            : Number(row.out_absence_pct).toFixed(2) + "%")
      );
      line(
        "المتبقي قبل حد الغياب: " +
          cpFormatSummaryUnits(row.out_remaining_units)
      );
      if (Number(row.out_warning_level) === 1) line("مؤشر الإنذار: المستوى الأول.");
      else if (Number(row.out_warning_level) === 2)
        line("مؤشر الإنذار: المستوى الثاني.");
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
      if (Object.prototype.hasOwnProperty.call(row, key)) {
        line(label + ": " + cpFormatSummaryUnits(row[key]));
      }
    }
    line(
      "جلسات مؤهلة بلا رصد: " + String(row.out_unrecorded_sessions ?? 0)
    );
    line(
      "وحدات بعذر (خارج بسط الغياب): " +
        cpFormatSummaryUnits(row.out_excused_units)
    );
    container.appendChild(block);
  }

  function fillSummaryCourses() {
    if (!summaryCourse) return;
    summaryCourse.replaceChildren();
    if (!courses.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "لا توجد مقررات مسندة";
      summaryCourse.appendChild(option);
      summaryCourse.disabled = true;
      if (summaryLoad) summaryLoad.disabled = true;
      return;
    }
    summaryCourse.disabled = false;
    if (summaryLoad) summaryLoad.disabled = false;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "اختر مقرراً";
    summaryCourse.appendChild(placeholder);
    for (const course of courses) {
      const option = document.createElement("option");
      option.value = course.course_id;
      option.textContent = course.title || course.course_id;
      summaryCourse.appendChild(option);
    }
  }

  async function loadCourseAttendanceSummary() {
    if (!summaryList || summaryBusy) return;
    summaryList.replaceChildren();
    const courseId = summaryCourse?.value;
    if (!courseId) {
      summaryNotice("اختر مقرراً أولاً.");
      return;
    }
    summaryBusy = true;
    if (summaryLoad) summaryLoad.disabled = true;
    summaryNotice("جارٍ تحميل ملخص الحضور...", true);
    try {
      const { data, error } = await supabase.rpc("get_course_attendance_summary", {
        p_course_id: courseId,
        p_group_id: null
      });
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) {
        summaryNotice("لا صفوف ملخص لهذا المقرر.", true);
        return;
      }
      for (const row of rows) cpAppendCourseSummaryRow(summaryList, row);
      summaryNotice("تم تحميل " + rows.length + " صفًا.", true);
    } catch (error) {
      console.error("Course attendance summary failed:", error);
      summaryNotice(
        error.code === "42501"
          ? "ليست لديك صلاحية عرض ملخص هذا المقرر."
          : error.message || "تعذر تحميل الملخص."
      );
    } finally {
      summaryBusy = false;
      if (summaryLoad) summaryLoad.disabled = false;
    }
  }


  function eligibleRoster() {
    return roster.filter((student) => student.is_eligible);
  }

  function renderAttendanceSessions() {
    attendanceSession.replaceChildren();
    attendanceRoster.replaceChildren();
    attendanceInfo.textContent = "";

    const available = sessions.filter(
      (session) => session.status !== "cancelled" &&
                   session.status !== "canceled"
    );

    for (const session of available) {
      const option = document.createElement("option");
      option.value = session.session_id;
      option.textContent =
        `${session.title || "جلسة تدريبية"} — ` +
        new Date(session.starts_at).toLocaleString("ar-SA");
      attendanceSession.appendChild(option);
    }

    const preferred = available.find(
      (session) => (session.title || "").includes("B4_TEST")
    );

    if (preferred) attendanceSession.value = preferred.session_id;

    if (!available.length) {
      addOption(attendanceSession, "", "لا توجد جلسات متاحة");
      attendanceSession.disabled = true;
      attendanceSubmit.disabled = true;
      attendancePrint.disabled = true;
      return;
    }

    attendanceSession.disabled = false;
    attendanceSubmit.disabled = false;
    attendancePrint.disabled = false;
    loadEligibleStudents();
  }

  function renderRoster() {
    attendanceRoster.replaceChildren();

    if (!roster.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 2;
      cell.textContent = "لا توجد سجلات أو طلاب مؤهلون لهذه الجلسة.";
      row.appendChild(cell);
      attendanceRoster.appendChild(row);
      return;
    }

    for (const student of roster) {
      const row = document.createElement("tr");
      row.style.borderBottom = "1px solid #ddd";

      const nameCell = document.createElement("td");
      nameCell.style.padding = "10px";
      nameCell.textContent = student.student_name || "طالب";

      const statusCell = document.createElement("td");
      statusCell.style.padding = "10px";

      if (!student.is_eligible) {
        const labels = {
          present: "حاضر",
          absent: "غائب",
          late: "متأخر",
          excused: "معذور"
        };

        statusCell.textContent =
          `${labels[student.status] || student.status || "غير محدد"} — ` +
          "سجل تاريخي، غير محتسب حاليًا";
        statusCell.style.color = "#8a4b08";
        row.style.background = "#fff8eb";
        row.append(nameCell, statusCell);
        attendanceRoster.appendChild(row);
        continue;
      }

      const select = document.createElement("select");
      select.dataset.studentId = student.student_id;
      select.style.cssText = "width:100%;padding:9px";

      for (const [value, label] of [
        ["", "لم يحدد"],
        ["present", "حاضر"],
        ["absent", "غائب"],
        ["late", "متأخر"],
        ["excused", "معذور"]
      ]) {
        addOption(select, value, label);
      }

      select.value = student.status || "";
      statusCell.appendChild(select);
      row.append(nameCell, statusCell);
      attendanceRoster.appendChild(row);
    }
  }

  async function loadEligibleStudents() {
    if (attendanceBusy) return;

    const sessionId = attendanceSession.value;
    const session = sessions.find(
      (item) => item.session_id === sessionId
    );

    roster = [];
    attendanceAll.checked = false;
    renderRoster();

    if (!session) {
      attendanceNotice("اختر جلسة لتحميل كشف التحضير.");
      return;
    }

    attendanceSubmit.disabled = true;
    attendancePrint.disabled = true;
    attendanceNotice("جارٍ تحميل كشف الحضور والسجل التاريخي...", true);

    try {
      const [rosterResult, historyResult] = await Promise.all([
        supabase.rpc("get_session_attendance_roster", {
          p_session_id: sessionId
        }),
        supabase.rpc("get_session_attendance_record", {
          p_session_id: sessionId
        })
      ]);

      if (rosterResult.error) throw rosterResult.error;
      if (historyResult.error) throw historyResult.error;

      const history = historyResult.data || [];
      const historyByStudent = new Map(
        history
          .filter((item) => item.is_eligible)
          .map((item) => [item.student_id, item])
      );

      const eligible = (rosterResult.data || []).map((student) => {
        const saved = historyByStudent.get(student.student_id);

        return {
          student_id: student.student_id,
          student_name: student.student_name || "طالب",
          status: (() => {
            const value = String(
              saved?.attendance_status ?? saved?.status ?? ""
            ).trim().toLowerCase();
            return ["present", "absent", "late", "excused"].includes(value)
              ? value
              : "";
          })(),
          notes: saved?.notes || "",
          is_eligible: true,
          record_state: saved?.record_state || "unrecorded"
        };
      });

      const eligibleIds = new Set(
        eligible.map((student) => student.student_id)
      );

      const historical = history
        .filter(
          (item) =>
            !item.is_eligible &&
            !eligibleIds.has(item.student_id)
        )
        .map((item) => ({
          student_id: item.student_id,
          student_name: item.student_name || "طالب",
          status: item.attendance_status || "",
          notes: item.notes || "",
          is_eligible: false,
          record_state: item.record_state
        }));

      roster = [...eligible, ...historical];

      const courseTitle =
        history[0]?.course_title ||
        rosterResult.data?.[0]?.course_title ||
        "—";

      const sessionTitle =
        history[0]?.session_title ||
        rosterResult.data?.[0]?.session_title ||
        session.title ||
        "—";

      const recordedCount = eligible.filter(
        (student) => student.record_state === "recorded"
      ).length;

      attendanceInfo.textContent =
        `المقرر: ${courseTitle} | الجلسة: ${sessionTitle} | ` +
        `التاريخ: ${new Date(session.starts_at).toLocaleString("ar-SA")} | ` +
        `المؤهلون: ${eligible.length} | لديهم سجل: ${recordedCount} | ` +
        `سجلات تاريخية غير محتسبة: ${historical.length}`;

      renderRoster();

      attendanceNotice(
        `اكتمل التحميل: ${eligible.length} مؤهل، ` +
        `${historical.length} سجل تاريخي غير محتسب.`,
        true
      );
    } catch (error) {
      console.error("Load attendance history failed:", error);
      roster = [];
      renderRoster();
      attendanceNotice(error.message || "تعذر تحميل سجل الحضور.");
    } finally {
      attendanceSubmit.disabled = eligibleRoster().length === 0;
      attendancePrint.disabled = roster.length === 0;
    }
  }

  attendanceSession.addEventListener("change", loadEligibleStudents);

  attendanceAll.addEventListener("change", () => {
    const selects = attendanceRoster.querySelectorAll(
      "select[data-student-id]"
    );

    for (const select of selects) {
      select.value = attendanceAll.checked ? "present" : "";
    }
  });

  summaryLoad?.addEventListener("click", () => {
    loadCourseAttendanceSummary();
  });
  summaryCourse?.addEventListener("change", () => {
    summaryList?.replaceChildren();
    summaryNotice("");
  });

  attendanceSubmit.addEventListener("click", async () => {
    if (attendanceBusy) return;

    const sessionId = attendanceSession.value;
    const selects = [
      ...attendanceRoster.querySelectorAll("select[data-student-id]")
    ];

    const records = selects
      .filter((select) => select.value)
      .map((select) => ({
        studentId: select.dataset.studentId,
        status: select.value
      }));

    if (!sessionId || !eligibleRoster().length) {
      attendanceNotice("لا يوجد كشف طلاب مؤهل صالح للحفظ.");
      return;
    }

    if (!records.length) {
      attendanceNotice("حدد حالة حضور لطالب واحد على الأقل.");
      return;
    }

    attendanceBusy = true;
    attendanceSubmit.disabled = true;
    attendanceSession.disabled = true;
    attendanceNotice(`جارٍ حفظ ${records.length} سجل حضور...`, true);

    let saved = 0;
    const failures = [];

    try {
      for (const record of records) {
        const { data, error } = await supabase.rpc(
          "upsert_session_attendance_with_notification",
          {
            p_session_id: sessionId,
            p_user_id: record.studentId,
            p_status: record.status,
            p_notes: attendanceNotes.value.trim() || null
          }
        );

        if (error) {
          failures.push(record.studentId);
          console.error("Attendance save failed:", error);
          continue;
        }

        const result = Array.isArray(data) ? data[0] : data;

        if (!result?.outcome) {
          failures.push(record.studentId);
          continue;
        }

        saved++;
      }

      if (failures.length) {
        attendanceNotice(
          `تم حفظ ${saved} سجل، وتعذر حفظ ${failures.length}. ` +
          "راجع صلاحيات الجلسة وأهلية الطلاب قبل إعادة المحاولة."
        );
      } else {
        attendanceNotes.value = "";
        attendanceNotice(
          `تم حفظ التحضير بنجاح لجميع السجلات المحددة (${saved}).`,
          true
        );
      }
    } catch (error) {
      attendanceNotice(error.message || "حدث خطأ أثناء حفظ التحضير.");
    } finally {
      attendanceBusy = false;
      attendanceSubmit.disabled = eligibleRoster().length === 0;
      attendanceSession.disabled = false;
    }

    if (!failures.length) {
      await loadEligibleStudents();
    }
  });

  attendancePrint.addEventListener("click", () => {
    if (!roster.length) {
      attendanceNotice("لا توجد بيانات متاحة للطباعة.");
      return;
    }

    const session = sessions.find(
      (item) => item.session_id === attendanceSession.value
    );

    const escapeHtml = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

    const labels = {
      present: "حاضر",
      absent: "غائب",
      late: "متأخر",
      excused: "معذور"
    };

    const rows = roster.map((student, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(student.student_name)}</td>
        <td>${escapeHtml(labels[student.status] || "لم يحدد")}</td>
        <td>${student.is_eligible ? "مؤهل" : "سجل تاريخي غير محتسب"}</td>
      </tr>
    `).join("");

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      attendanceNotice("تعذر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.");
      return;
    }

    printWindow.document.open();
    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>كشف الحضور</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #172b3a; }
          h2 { margin-bottom: 8px; }
          .meta { margin-bottom: 18px; line-height: 1.9; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #aaa; padding: 9px; text-align: right; }
          th { background: #edf3f6; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h2>كشف الحضور</h2>
        <div class="meta">
          <div>الجلسة: ${escapeHtml(session?.title || "—")}</div>
          <div>التاريخ: ${escapeHtml(
            session?.starts_at
              ? new Date(session.starts_at).toLocaleString("ar-SA")
              : "—"
          )}</div>
          <div>عدد السجلات: ${roster.length}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>م</th>
              <th>اسم الطالب</th>
              <th>الحالة</th>
              <th>الأهلية</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <script>
          window.onload = () => window.print();
        <\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  });
  const isAdmin = role === "admin";
  const courseIds = new Set();
  const courseInstructorIds = new Set();
  const ownedGroupIds = new Set();

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "green" : "#b42318";
  }

  function addOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function selectedCourse() {
    return courses.find((course) => course.course_id === courseSelect.value);
  }

  function isCourseInstructor(courseId) {
    return isAdmin || courseInstructorIds.has(courseId);
  }

  function updateGroups() {
    const courseId = courseSelect.value;
    groupSelect.replaceChildren();
    addOption(groupSelect, "", "جلسة عامة للمقرر");

    const course = selectedCourse();
    const canCreateGeneral = isCourseInstructor(courseId);

    groupSelect.disabled = false;

    for (const group of groups) {
      if (group.course_id !== courseId) continue;

      if (!canCreateGeneral && group.instructor_id !== user.id) continue;

      addOption(
        groupSelect,
        group.group_id,
        `شعبة ${group.group_id.slice(0, 8)}`
      );
    }

    if (!canCreateGeneral) {
      const available = groups.some(
        (group) => group.course_id === courseId && group.instructor_id === user.id
      );

      if (!available) {
        groupSelect.disabled = true;
      } else {
        groupSelect.value = groups.find(
          (group) => group.course_id === courseId && group.instructor_id === user.id
        ).group_id;
      }
    }

    if (!course) groupSelect.disabled = true;
  }

  async function loadInstructorSchedule() {
    instructorScheduleMessage.textContent = "جارٍ تحميل الجدول الدراسي...";
    instructorScheduleList.replaceChildren();

    try {
      const { data: slots, error: slotsError } = await supabase
        .from("course_group_schedule_slots")
        .select("slot_id,schedule_id,course_id,group_id,day_of_week,start_time,end_time,instructor_id,location,notes,sort_order")
        .eq("instructor_id", user.id)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true });

      if (slotsError) throw slotsError;

      const instructorSlots = slots || [];
      if (!instructorSlots.length) {
        instructorScheduleMessage.textContent = "لا توجد حصص منشورة مسندة إلى حسابك حاليًا.";
        return;
      }

      const scheduleIds = [...new Set(instructorSlots.map(slot => slot.schedule_id).filter(Boolean))];

      const { data: schedules, error: schedulesError } = await supabase
        .from("course_group_schedules")
        .select("schedule_id,training_group_id,term_id,delivery_mode,version_number,status,effective_from,effective_to,is_visible")
        .in("schedule_id", scheduleIds)
        .order("version_number", { ascending: false });

      if (schedulesError) throw schedulesError;

      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

      const activeByKey = new Map();

      for (const schedule of schedules || []) {
        if (
          schedule.status !== "active" ||
          schedule.is_visible === false ||
          (schedule.effective_from && schedule.effective_from > todayKey) ||
          (schedule.effective_to && schedule.effective_to < todayKey)
        ) continue;

        const key = [
          schedule.training_group_id,
          schedule.term_id,
          schedule.delivery_mode
        ].join("|");

        if (!activeByKey.has(key)) activeByKey.set(key, schedule);
      }

      const activeSchedules = [...activeByKey.values()];
      if (!activeSchedules.length) {
        instructorScheduleMessage.textContent = "لم نعثر على جدول نشط ومرئي وساري مرتبط بحصصك.";
        return;
      }

      const scheduleById = new Map(
        activeSchedules.map(schedule => [schedule.schedule_id, schedule])
      );

      const activeSlots = instructorSlots.filter(slot => scheduleById.has(slot.schedule_id));
      if (!activeSlots.length) {
        instructorScheduleMessage.textContent = "لا توجد حصص ضمن الجداول النشطة حاليًا.";
        return;
      }
      const courseIdsForSchedule = [...new Set(activeSlots.map(slot => slot.course_id).filter(Boolean))];
      const trainingGroupIds = [...new Set(
        activeSlots.map(slot =>
          activeSchedules.find(schedule => schedule.schedule_id === slot.schedule_id)?.training_group_id
        ).filter(Boolean)
      )];

      const [courseResult, groupResult] = await Promise.all([
        supabase.from("courses")
          .select("course_id,title")
          .in("course_id", courseIdsForSchedule),
        supabase.from("training_groups")
          .select("training_group_id,group_number")
          .in("training_group_id", trainingGroupIds)
      ]);

      if (courseResult.error) throw courseResult.error;
      if (groupResult.error) throw groupResult.error;

      const courseTitles = new Map(
        (courseResult.data || []).map(course => [course.course_id, course.title])
      );
      const groupNumbers = new Map(
        (groupResult.data || []).map(group => [group.training_group_id, group.group_number])
      );


      const dayNames = {1:"الاثنين",2:"الثلاثاء",3:"الأربعاء",4:"الخميس",5:"الجمعة",6:"السبت",7:"الأحد"};
      const modeNames = {
        onsite: "حضوري",
        online: "عن بُعد",
        hybrid: "مدمج"
      };

      const groupIds = [...new Set(
        activeSlots.map(slot => scheduleById.get(slot.schedule_id)?.training_group_id).filter(Boolean)
      )];

      instructorScheduleGroup.replaceChildren();
      const allOption = document.createElement("option");
      allOption.value = "";
      allOption.textContent = "جميع المجموعات";
      instructorScheduleGroup.appendChild(allOption);

      for (const groupId of groupIds) {
        const option = document.createElement("option");
        option.value = groupId;
        option.textContent = `المجموعة ${groupNumbers.get(groupId) ?? groupId.slice(0, 8)}`;
        instructorScheduleGroup.appendChild(option);
      }

      function renderInstructorSchedule() {
        const selectedGroup = instructorScheduleGroup.value;
        const visibleSlots = activeSlots.filter(slot => {
          const schedule = scheduleById.get(slot.schedule_id);
          return !selectedGroup || schedule?.training_group_id === selectedGroup;
        });

        instructorScheduleList.replaceChildren();

        if (!visibleSlots.length) {
          instructorScheduleMessage.textContent = "لا توجد حصص لهذه المجموعة.";
          return;
        }

        instructorScheduleMessage.textContent = `عدد الحصص: ${visibleSlots.length}`;

        const table = document.createElement("table");
        table.style.cssText = "width:100%;border-collapse:collapse;min-width:650px";

        const headers = ["اليوم", "الوقت", "المقرر", "المجموعة", "نمط الدراسة", "القاعة / الموقع"];
        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");

        for (const heading of headers) {
          const th = document.createElement("th");
          th.textContent = heading;
          th.style.cssText = "padding:10px;text-align:right;border-bottom:1px solid #ddd";
          headRow.appendChild(th);
        }

        thead.appendChild(headRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");

        for (const slot of visibleSlots) {
          const schedule = scheduleById.get(slot.schedule_id);
          const groupId = schedule?.training_group_id;
          const values = [
            dayNames[parseInt(String(slot.day_of_week).trim(), 10)] ?? (String(slot.day_of_week) === "7" ? "الأحد" : slot.day_of_week),
            `${String(slot.start_time || "").slice(0, 5)} – ${String(slot.end_time || "").slice(0, 5)}`,
            courseTitles.get(slot.course_id) || "مقرر",
            `المجموعة ${groupNumbers.get(groupId) ?? (groupId ? groupId.slice(0, 8) : "—")}`,
            modeNames[schedule?.delivery_mode] || schedule?.delivery_mode || "—",
            slot.location || "—"
          ];

          const row = document.createElement("tr");
          for (const value of values) {
            const td = document.createElement("td");
            td.textContent = String(value);
            td.style.cssText = "padding:10px;text-align:right;border-bottom:1px solid #eee";
            row.appendChild(td);
          }
          tbody.appendChild(row);
        }

        table.appendChild(tbody);
        instructorScheduleList.appendChild(table);
      }

      instructorScheduleGroup.addEventListener("change", renderInstructorSchedule);
      renderInstructorSchedule();
    } catch (error) {
      console.error("Load instructor weekly schedule failed:", error);
      instructorScheduleMessage.textContent = "تعذر تحميل الجدول الدراسي: " + (error.message || "خطأ غير معروف");
    }
  }
  async function loadAssignments() {
    let courseResult;
    let groupResult;

    if (isAdmin) {
      courseResult = await supabase
        .from("courses")
        .select("course_id,title,instructor_id")
        .order("title");
    } else {
      const [directCourses, assignedGroups] = await Promise.all([
        supabase
          .from("courses")
          .select("course_id,title,instructor_id")
          .eq("instructor_id", user.id),

        supabase
          .from("course_groups")
          .select("group_id,course_id,instructor_id")
          .eq("instructor_id", user.id)
      ]);

      if (directCourses.error) throw directCourses.error;
      if (assignedGroups.error) throw assignedGroups.error;

      for (const course of directCourses.data || []) {
        courseIds.add(course.course_id);
        courseInstructorIds.add(course.course_id);
      }

      for (const group of assignedGroups.data || []) {
        courseIds.add(group.course_id);
        ownedGroupIds.add(group.group_id);
      }

      const ids = [...courseIds];

      if (!ids.length) {
        courses = [];
        groups = [];
        return;
      }

      courseResult = await supabase
        .from("courses")
        .select("course_id,title,instructor_id")
        .in("course_id", ids);
    }

    if (courseResult.error) throw courseResult.error;

    courses = courseResult.data || [];

    const ids = courses.map((course) => course.course_id);

    if (!ids.length) {
      groups = [];
      return;
    }

    groupResult = await supabase
      .from("course_groups")
      .select("group_id,course_id,instructor_id")
      .in("course_id", ids);

    if (groupResult.error) throw groupResult.error;

    groups = (groupResult.data || []).filter((group) =>
      isAdmin ||
      courseInstructorIds.has(group.course_id) ||
      ownedGroupIds.has(group.group_id)
    );
  }

  async function loadSessions() {
    if (!courses.length) {
      sessions = [];
      renderSessions();
      renderAttendanceSessions();
      return;
    }

    const { data, error } = await supabase
      .from("class_sessions")
      .select("session_id,course_id,group_id,title,starts_at,ends_at,status,location")
      .in("course_id", courses.map((course) => course.course_id))
      .order("starts_at", { ascending: true });

    if (error) throw error;

    sessions = (data || []).filter((session) => {
      if (isAdmin || isCourseInstructor(session.course_id)) return true;
      return session.group_id && ownedGroupIds.has(session.group_id);
    });

    renderSessions();
    renderAttendanceSessions();
  }

  function renderSessions() {
    sessionList.replaceChildren();

    if (!sessions.length) {
      sessionList.textContent = "لا توجد جلسات مسجلة حالياً.";
      return;
    }

    const list = document.createElement("div");

    for (const session of sessions) {
      const course = courses.find(
        (item) => item.course_id === session.course_id
      );

      const card = document.createElement("article");
      card.style.cssText =
        "padding:14px;margin:10px 0;border:1px solid #ddd;border-radius:10px";

      const heading = document.createElement("h4");
      heading.textContent = session.title || "جلسة تدريبية";

      const details = document.createElement("p");
      details.textContent =
        `${course?.title || "المقرر"} — ` +
        `${new Date(session.starts_at).toLocaleString("ar-SA")} — ` +
        `${new Date(session.ends_at).toLocaleString("ar-SA")}`;

      const status = document.createElement("p");
      status.textContent = `الحالة: ${session.status || "غير محددة"}`;

      card.append(heading, details, status);

      // Close only scheduled sessions. The server remains the authority for
      // instructor authorization, start-time validation, and attendance completeness.
      if (session.status === "scheduled") {
        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "إنهاء الجلسة";
        closeButton.style.cssText = "padding:9px 14px;margin:6px 0;cursor:pointer";

        const closeMessage = document.createElement("p");
        closeMessage.setAttribute("role", "status");
        closeMessage.setAttribute("aria-live", "polite");

        closeButton.addEventListener("click", async () => {
          if (closeButton.disabled) return;
          const confirmed = window.confirm(
            `هل أنت متأكد من إنهاء جلسة «${session.title || "جلسة تدريبية"}»؟
` +
            "سيُتحقق الخادم من اكتمال رصد حضور جميع الطلاب المؤهلين."
          );
          if (!confirmed) return;

          closeButton.disabled = true;
          closeMessage.style.color = "#555";
          closeMessage.textContent = "جارٍ التحقق وإنهاء الجلسة...";

          try {
            const { data, error } = await supabase.rpc("close_class_session", {
              p_session_id: session.session_id
            });
            if (error) throw error;

            const result = Array.isArray(data) ? data[0] : data;
            if (!result || result.closed !== true) {
              const missing = Number(result?.missing_count ?? 0);
              const eligible = Number(result?.eligible_count ?? 0);
              closeMessage.style.color = "#b42318";
              closeMessage.textContent =
                result?.result_message ||
                `لم تُنهَ الجلسة. الطلاب المؤهلون: ${eligible}، السجلات الناقصة: ${missing}. أكمل الرصد ثم أعد المحاولة.`;
              closeButton.disabled = false;
              return;
            }

            const eligible = Number(result.eligible_count ?? 0);
            closeMessage.style.color = "green";
            closeMessage.textContent =
              result.result_message || `تم إنهاء الجلسة بنجاح. عدد الطلاب المؤهلين: ${eligible}.`;

            await loadSessions();
            if (summaryCourse?.value === session.course_id) {
              await loadCourseAttendanceSummary();
            }
          } catch (error) {
            console.error("Close class session failed:", error);
            closeMessage.style.color = "#b42318";
            closeMessage.textContent =
              error?.message || "تعذر إنهاء الجلسة. لم يتم تأكيد الإغلاق.";
            closeButton.disabled = false;
          }
        });

        card.append(closeButton, closeMessage);
      }

      list.appendChild(card);
    }

    sessionList.appendChild(list);
  }

  courseSelect.addEventListener("change", updateGroups);

  try {
    await loadAssignments();
    await loadInstructorSchedule();

    courseSelect.replaceChildren();

    for (const course of courses) {
      addOption(courseSelect, course.course_id, course.title);
    }

    fillSummaryCourses();

    if (!courses.length) {
      courseSelect.disabled = true;
      submit.disabled = true;
      sessionList.textContent = "لا توجد مقررات أو شعب مسندة لهذا الحساب.";
      return;
    }

    updateGroups();
    await loadSessions();
  } catch (error) {
    sessionList.textContent = "تعذر تحميل المقررات أو الجلسات.";
    showMessage(error.message || "تعذر تحميل بيانات المدرّس.");
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const courseId = courseSelect.value;
    const groupId = groupSelect.value || null;
    const startValue = $("cp-session-start").value;
    const endValue = $("cp-session-end").value;

    if (!courseId || !startValue || !endValue) {
      showMessage("يرجى تحديد المقرر وموعد البداية والنهاية.");
      return;
    }

    const startsAt = new Date(startValue);
    const endsAt = new Date(endValue);

    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      endsAt <= startsAt
    ) {
      showMessage("موعد نهاية الجلسة يجب أن يكون بعد موعد بدايتها.");
      return;
    }

    if (!isCourseInstructor(courseId) && !groupId) {
      showMessage("يجب اختيار الشعبة المسندة إليك.");
      return;
    }

    submit.disabled = true;
    showMessage("جارٍ إنشاء الجلسة...", true);

    try {
      const { data, error } = await supabase.rpc(
        "create_class_session",
        {
          p_course_id: courseId,
          p_title: $("cp-session-title").value.trim() || null,
          p_starts_at: startsAt.toISOString(),
          p_ends_at: endsAt.toISOString(),
          p_group_id: groupId,
          p_timezone: "Asia/Riyadh",
          p_location: $("cp-session-location").value.trim() || null,
          p_location_type: $("cp-session-location-type").value || null
        }
      );

      if (error) throw error;

      if (!data?.session_id) {
        throw new Error("لم يتم تأكيد إنشاء الجلسة من الخادم.");
      }

      showMessage("تم إنشاء الجلسة بنجاح.", true);
      form.reset();
      updateGroups();
      await loadSessions();
    } catch (error) {
      console.error("Create class session failed:", error);
      showMessage(
        error.code === "42501"
          ? "ليس لديك صلاحية إنشاء جلسة لهذا المقرر أو الشعبة."
          : error.message || "تعذر إنشاء الجلسة."
      );
    } finally {
      submit.disabled = false;
    }
  });
}
