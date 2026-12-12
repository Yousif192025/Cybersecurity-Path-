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

  let roster = [];
  let attendanceBusy = false;

  function attendanceNotice(text, success = false) {
    attendanceMessage.textContent = text;
    attendanceMessage.style.color = success ? "green" : "#b42318";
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
      cell.textContent = "لا يوجد طلاب في كشف هذه الجلسة.";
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

      const select = document.createElement("select");
      select.dataset.studentId = student.student_id;
      select.style.cssText = "width:100%;padding:9px";

      const choices = [
        ["", "لم يحدد"],
        ["present", "حاضر"],
        ["absent", "غائب"],
        ["late", "متأخر"],
        ["excused", "معذور"]
      ];

      for (const [value, label] of choices) {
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
    attendanceNotice("جارٍ تحميل كشف الطلاب من الخادم...", true);

    try {
      const { data, error } = await supabase.rpc(
        "get_session_attendance_roster",
        { p_session_id: sessionId }
      );

      if (error) throw error;

      roster = (data || []).map((student) => ({
        student_id: student.student_id,
        student_name: student.student_name || "طالب",
        status: ""
      }));

      attendanceInfo.textContent =
        `المقرر: ${data?.[0]?.course_title || "—"} | ` +
        `المحاضرة: ${data?.[0]?.session_title || session.title || "—"} | ` +
        `التاريخ: ${new Date(session.starts_at).toLocaleString("ar-SA")} | ` +
        `عدد الطلاب: ${roster.length}`;

      renderRoster();

      if (!roster.length) {
        attendanceNotice("لا يوجد طلاب مؤهلون لهذه الجلسة.");
      } else {
        attendanceNotice(`تم تحميل كشف التحضير: ${roster.length} طالب.`, true);
      }
    } catch (error) {
      console.error("Load attendance roster failed:", error);
      attendanceNotice(
        error.message || "تعذر تحميل كشف الطلاب من الخادم."
      );
    } finally {
      attendanceSubmit.disabled = roster.length === 0;
    }
  }

  attendanceSession.addEventListener("change", loadEligibleStudents);

  attendanceAll.addEventListener("change", () => {
    const selects = attendanceRoster.querySelectorAll("select[data-student-id]");

    for (const select of selects) {
      select.value = attendanceAll.checked ? "present" : "";
    }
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

    if (!sessionId || !roster.length) {
      attendanceNotice("لا يوجد كشف طلاب صالح للحفظ.");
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
        attendanceNotice(
          `تم حفظ التحضير بنجاح لجميع السجلات المحددة (${saved}).`,
          true
        );
        attendanceNotes.value = "";
      }
    } finally {
      attendanceBusy = false;
      attendanceSubmit.disabled = roster.length === 0;
      attendanceSession.disabled = false;
    }
  });

  attendancePrint.addEventListener("click", () => {
    window.print();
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
      list.appendChild(card);
    }

    sessionList.appendChild(list);
  }

  courseSelect.addEventListener("change", updateGroups);

  try {
    await loadAssignments();

    courseSelect.replaceChildren();

    for (const course of courses) {
      addOption(courseSelect, course.course_id, course.title);
    }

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
