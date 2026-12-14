import { bindStudentDashboard } from "./dashboard.behavior.js";
import { bindStudentNotifications } from "./notifications.js";

const CSS_HREF = "/academy/control/modules/student/dashboard.css";
const PROFILE_FIELDS = [
  ["full_name", "الاسم الكامل"],
  ["phone", "رقم الهاتف"],
  ["track", "المسار التخصصي"],
  ["student_type", "نوع المتعلم"],
  ["group_name", "المجموعة"],
  ["study_mode", "نمط الدراسة"],
  ["semester", "الفصل الدراسي"],
];
const STATUS_LABELS = {
  not_started: "لم يبدأ",
  in_progress: "قيد التقدم",
  completed: "مكتمل",
  passed: "اجتاز",
  failed: "لم يجتز",
  cancelled: "ملغي",
  withdrawn: "منسحب",
};

function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = value;
  return node;
}
function valueOr(value, fallback = "غير مسجل") {
  return value === null || value === undefined || String(value).trim() === "" ? fallback : String(value);
}
function humanize(value) {
  if (!value) return "غير محدد";
  const key = String(value).trim().toLowerCase();
  const labels = {
    soc: "مركز العمليات الأمنية (SOC)",
    soc_analyst: "محلل مركز العمليات الأمنية",
    pentest: "اختبار الاختراق",
    penetration_testing: "اختبار الاختراق",
    cloud_security: "أمن الحوسبة السحابية",
    network_security: "أمن الشبكات",
    grc: "الحوكمة والمخاطر والامتثال",
    general: "عام",
    skill_dev: "تطوير المهارات",
    self_paced: "تعلم ذاتي",
    structured: "تعلم منتظم",
    mixed: "تعلم مدمج",
    career: "تطوير مهني",
    academic: "تعلم أكاديمي",
  };
  return labels[key] || String(value).replaceAll("_", " ");
}
function statusLabel(status) {
  const key = String(status || "").toLowerCase();
  return STATUS_LABELS[key] || humanize(status);
}
function deriveProfileState(profile, profileError) {
  if (profileError) {
    return {
      statusLabel: "تعذر تحميل الملف الأكاديمي",
      learnerLabel: "نوع المتعلم غير متاح",
    };
  }

  const name = profile?.full_name;
  const typeRaw = profile?.student_type;
  const trackRaw = profile?.track;
  const hasCore = Boolean(name || typeRaw || trackRaw);

  if (!profile || !hasCore) {
    return {
      statusLabel: "الملف قيد التجهيز",
      learnerLabel: "نوع المتعلم غير محدد",
    };
  }

  if (!typeRaw || !String(typeRaw).trim()) {
    return {
      statusLabel: "نوع المتعلم غير محدد",
      learnerLabel: "نوع المتعلم غير محدد",
    };
  }

  const typeKey = String(typeRaw).trim().toLowerCase();
  let learnerLabel;

  if (typeKey === "skill_dev" || typeKey === "self_paced") {
    learnerLabel = "تعلم ذاتي";
  } else if (typeKey === "academic" || typeKey === "structured") {
    learnerLabel = "تعلم منتظم";
  } else {
    learnerLabel = humanize(typeRaw);
  }

  const complete = PROFILE_FIELDS.every(([key]) =>
    profile?.[key] !== null &&
    profile?.[key] !== undefined &&
    String(profile[key]).trim() !== ""
  );

  return {
    statusLabel: complete ? "الملف الأكاديمي مكتمل" : "الملف قيد الاستكمال",
    learnerLabel,
  };
}

async function loadProfile(supabase, userId) {
  const { data, error } = await supabase.from("user_profile")
    .select("full_name, phone, track, student_type, group_name, study_mode, semester")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}
async function loadEnrollments(supabase, userId) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("course_id, group_id, completion_status, completion_percentage")
    .eq("user_id", userId);

  if (error) throw error;
  const rows = Array.isArray(data) ? data : [];

  const courseIds = [...new Set(
    rows.map(item => item.course_id)
      .filter(id => id !== null && id !== undefined && String(id).trim() !== "")
  )];

  if (!courseIds.length) {
    return rows.map(item => ({ ...item, courses: null }));
  }

  const { data: courses, error: coursesError } = await supabase
    .from("courses")
    .select("course_id, title")
    .in("course_id", courseIds);

  if (coursesError) {
    console.error("Student course titles load failed:", coursesError);
    return rows.map(item => ({ ...item, courses: null }));
  }

  const coursesById = new Map(
    (courses || []).map(course => [String(course.course_id), course])
  );

  return rows.map(item => ({
    ...item,
    courses: coursesById.get(String(item.course_id)) || null,
  }));
}
function ensureStylesheet() {
  if (document.querySelector("link[data-cp-student-dashboard-css]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = CSS_HREF;
  link.dataset.cpStudentDashboardCss = "1";
  document.head.appendChild(link);
}
function setText(root, selector, value) {
  const node = root.querySelector(selector);
  if (node) node.textContent = value;
}
function updateIdentity(root, profile, user, profileState) {
  const name = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || "الطالب";
  const initial = [...name.trim()][0] || "ط";
  const sideUser = root.querySelector(".side-user");
  if (sideUser) {
    const avatar = sideUser.querySelector(".avatar");
    const strong = sideUser.querySelector("strong");
    const small = sideUser.querySelector("small");
    if (avatar) avatar.textContent = initial;
    if (strong) strong.textContent = name;
    if (small) small.textContent = valueOr(user.email, "حساب طالب موثق");
  }
  const topProfile = root.querySelector(".top-profile");
  if (topProfile) {
    const avatar = topProfile.querySelector(".avatar");
    const strong = topProfile.querySelector("strong");
    const small = topProfile.querySelector("small");
    if (avatar) avatar.textContent = initial;
    if (strong) strong.textContent = name;
    if (small) small.textContent = profileState.learnerLabel;
  }
  return name;
}
async function loadStudentSessions(supabase, enrollments) {
  const courseIds = [...new Set(
    enrollments.map(item => item.course_id).filter(Boolean)
  )];
  if (!courseIds.length) return [];

  const { data, error } = await supabase
    .from("class_sessions")
    .select("session_id, course_id, title, starts_at, ends_at, timezone, location, status, group_id")
    .in("course_id", courseIds)
    .order("starts_at", { ascending: true });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

async function loadStudentAttendance(supabase, userId) {
  const { data, error } = await supabase
    .from("attendance_records")
    .select("attendance_id, session_id, status, recorded_at")
    .eq("user_id", userId)
    .order("recorded_at", { ascending: false });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

async function loadStudentAttendanceSummary(supabase) {
  const { data, error } = await supabase.rpc("get_my_attendance_summary");
  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

function renderAttendanceSummary(root, sessions, attendanceRecords, sessionsError, attendanceError, summaryRows, summaryError) {
  const view = root.querySelector('[data-view-panel="schedule"]');
  if (!view) return;

  const sessionList = view.querySelector("[data-session-list]");
  if (sessionList) {
    sessionList.replaceChildren();
    if (sessionsError) {
      const message = el("p", "subhead", "تعذر تحميل الجلسات التدريبية حالياً.");
      sessionList.append(message);
    } else if (!sessions.length) {
      sessionList.append(el("p", "subhead", "لا توجد جلسات تدريبية مرتبطة بتسجيلاتك حالياً."));
    } else {
      const attendanceBySession = new Map(attendanceRecords.map(record => [record.session_id, record]));
      const sessionLabels = { scheduled: "مجدولة", completed: "منعقدة", cancelled: "ملغاة" };
      const attendanceLabels = { present: "حاضر", absent: "غائب", late: "متأخر", excused: "بعذر" };

      sessions.forEach(session => {
        const row = el("div", "health-row");
        const details = document.createElement("div");
        const title = el("strong", "", valueOr(session.title, "جلسة تدريبية"));
        const meta = document.createElement("small");
        const timezone = session.timezone || "Asia/Riyadh";
        const start = session.starts_at ? new Date(session.starts_at) : null;
        let dateText = "الموعد غير محدد";

        if (start && !Number.isNaN(start.getTime())) {
          try {
            const date = new Intl.DateTimeFormat("ar-SA", { dateStyle: "full", timeZone: timezone }).format(start);
            const startTime = new Intl.DateTimeFormat("ar-SA", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(start);
            const end = session.ends_at ? new Date(session.ends_at) : null;
            const endTime = end && !Number.isNaN(end.getTime())
              ? new Intl.DateTimeFormat("ar-SA", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(end)
              : "";
            dateText = `${date} — ${startTime}${endTime ? ` إلى ${endTime}` : ""}`;
          } catch {
            dateText = "تعذر تنسيق موعد الجلسة";
          }
        }

        const attendance = attendanceBySession.get(session.session_id);
        const attendanceText = attendanceError
          ? "تعذر تحميل سجل الحضور"
          : attendance
            ? (attendanceLabels[attendance.status] || "حالة حضور مسجلة")
            : "لا يوجد سجل حضور";
        const sessionText = sessionLabels[session.status] || "حالة الجلسة غير محددة";

        meta.textContent = `${dateText} — ${sessionText} — الحضور: ${attendanceText}`;
        details.append(title, meta);
        row.append(details);
        sessionList.append(row);
      });
    }
  }
  const card = [...view.querySelectorAll("section.card")].find(section =>
    [...section.querySelectorAll("h2")].some(h => h.textContent.trim() === "الدرجات والحضور")
  );
  if (!card) return;

  const tag = card.querySelector(".tag");
  const subhead = card.querySelector(".subhead");

  if (tag) {
    tag.textContent = summaryError
      ? "تعذر تحميل الملخص"
      : summaryRows.length ? "ملخص الحضور المعتمد" : "لا توجد مقررات";
  }

  if (subhead) {
    subhead.textContent =
      "الدرجات غير متاحة حالياً؛ ملخص الحضور محسوب وفق سياسة الحضور المعتمدة لكل مقرر.";
  }

  card.querySelector("[data-cp-attendance-summary]")?.remove();

  const summary = document.createElement("div");
  summary.dataset.cpAttendanceSummary = "1";
  summary.className = "subhead";

  if (summaryError) {
    const message = document.createElement("p");
    message.textContent = "تعذر تحميل ملخص الحضور المحسوب. حاول لاحقاً.";
    summary.append(message);
  } else if (!summaryRows.length) {
    const message = document.createElement("p");
    message.textContent = "لا توجد مقررات مرتبطة بحسابك لعرض ملخص الحضور.";
    summary.append(message);
  } else {
    summaryRows.forEach(row => {
      const course = document.createElement("div");
      course.className = "cp-attendance-course-summary";

      const heading = document.createElement("h3");
      heading.textContent = row.out_course_title || "مقرر تدريبي";
      course.append(heading);

      const line = text => {
        const p = document.createElement("p");
        p.textContent = text;
        course.append(p);
      };

      if (row.out_policy_status === "policy_incomplete") {
        line("سياسة الحضور غير مكتملة؛ لم تُحتسب نسبة الغياب أو حالة التجاوز.");
      } else {
        const units = value =>
          value == null ? "—" : Number(value).toFixed(2);

        line(`الوحدات المخططة: ${units(row.out_planned_units)}`);
        line(`الوحدات المؤهلة: ${units(row.out_eligible_units)}`);
        line(`وحدات الغياب الفعلية: ${units(row.out_effective_absence_units)}`);
        line(`نسبة الغياب: ${row.out_absence_pct == null
          ? "—"
          : `${Number(row.out_absence_pct).toFixed(2)}%`}`);
        line(`الوحدات المتبقية قبل تجاوز الحد: ${units(row.out_remaining_units)}`);

        if (row.out_warning_level === 1) {
          line("تنبيه: وصلت نسبة الغياب إلى مستوى التحذير الأول.");
        } else if (row.out_warning_level === 2) {
          line("تنبيه: وصلت نسبة الغياب إلى مستوى التحذير الثاني.");
        }

        if (row.out_exceeded === true) {
          line("تم تجاوز حد الغياب المسموح.");
        }

        if (row.out_over_planned === true) {
          line("تنبيه: مجموع الجلسات المكتملة تجاوز الوحدات المخططة.");
        }
      }

      line(`جلسات مؤهلة لم يُسجل حضورها: ${row.out_unrecorded_sessions ?? 0}`);
      summary.append(course);
    });
  }

  card.append(summary);
}
function renderProfile(root, profile, user, profileError, profileState) {
  const view = root.querySelector('[data-view-panel="profile"]');
  if (!view) return;
  const old = view.querySelector("[data-cp-profile-data]");
  if (old) old.remove();

  const section = el("section", "card");
  section.dataset.cpProfileData = "1";
  section.append(el("h2", "", "بيانات حسابك الأكاديمي"));
  section.append(el("p", "profile-state-badge", profileState.statusLabel));
  section.append(el("p", "profile-state-badge", profileState.learnerLabel));

  if (profileError) {
    section.append(el("p", "", "تعذر تحميل بيانات الملف الأكاديمي حالياً."));
  } else {
    const grid = el("div", "profile-grid");
    const rows = PROFILE_FIELDS.map(([key, label]) => {
      const raw = profile?.[key];
      let value = valueOr(raw);
      if (key === "student_type") value = profileState.learnerLabel;
      else if ((key === "track" || key === "study_mode") && value !== "غير مسجل") {
        value = humanize(raw);
      }
      return [label, value];
    });

    rows.push(["البريد الإلكتروني", valueOr(user.email)]);
    rows.forEach(([label, value]) => {
      const item = el("div", "profile-item");
      item.append(el("small", "", label), el("strong", "", value));
      grid.append(item);
    });
    section.append(grid);
  }

  const disclaimer = el("p", "subhead", "تعرض هذه البيانات ما هو محفوظ في ملفك الأكاديمي. لا تتوفر هنا وظيفة تعديل البيانات.");
  section.append(disclaimer);
  const anchor = view.querySelector(".view-header");
  if (anchor) anchor.after(section);
  else view.prepend(section);
}
function renderEnrollments(root, enrollments, enrollmentError) {
  const view = root.querySelector('[data-view-panel="courses"]');
  if (!view) return;
  const old = view.querySelector("[data-cp-enrollments]");
  if (old) old.remove();

  const section = el("section", "card");
  section.dataset.cpEnrollments = "1";
  section.append(el("h2", "", "تسجيلاتك في الأكاديمية"));

  if (enrollmentError) {
    section.append(el("p", "", "تعذر تحميل تسجيلاتك حالياً. حدّث الصفحة للمحاولة مرة أخرى."));
  } else if (!enrollments.length) {
    section.append(el("p", "", "لا توجد تسجيلات مرتبطة بحسابك حتى الآن."));
  } else {
    const getProgress = item => {
      const raw = item.completion_percentage;
      if (raw === null || raw === undefined || String(raw).trim() === "") return null;
      const number = Number(raw);
      return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : null;
    };

    const counts = new Map();
    enrollments.forEach(item => {
      const label = statusLabel(item.completion_status);
      counts.set(label, (counts.get(label) || 0) + 1);
    });

    const summary = el("div", "course-meta");
    counts.forEach((count, label) => summary.append(el("span", "tag", `${label}: ${count}`)));
    section.append(summary);

    const progressValues = enrollments.map(getProgress).filter(value => value !== null);
    if (progressValues.length) {
      const average = Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length);
      const overall = document.createElement("div");
      overall.className = "cp-progress-summary";
      overall.append(el("strong", "", `متوسط الإنجاز: ${average}%`));
      addProgressBar(overall, average, "متوسط إنجاز التسجيلات التي تتوفر لها نسبة");
      overall.append(el("p", "subhead", `احتُسب المتوسط من ${progressValues.length} من أصل ${enrollments.length} تسجيلات.`));
      section.append(overall);
    } else {
      section.append(el("p", "subhead", "لا تتوفر نسب إنجاز محفوظة لهذه التسجيلات حتى الآن."));
    }

    const list = el("div", "enrollment-list");
    enrollments.forEach(item => {
      const row = el("article", "enrollment-row");
      row.append(el("strong", "", valueOr(item.courses?.title, item.course_id ? "مقرر غير متاح للعرض" : "تسجيل بدون مقرر مرتبط")));
      row.append(el("span", "tag", statusLabel(item.completion_status)));

      const percentage = getProgress(item);
      if (percentage === null) {
        row.append(el("span", "subhead", "نسبة الإنجاز غير متاحة"));
      } else {
        addProgressBar(row, percentage, `الإنجاز: ${percentage}%`);
      }
      list.append(row);
    });

    section.append(list);
    section.append(el("p", "subhead", "تعرض القائمة المقررات المرتبطة بحسابك وحالة التسجيل ونسبة الإنجاز المحفوظة."));
  }

  const header = view.querySelector(".view-header");
  if (header) header.after(section);
  else view.prepend(section);
}

function addProgressBar(parent, percentage, label) {
  const wrapper = document.createElement("div");
  wrapper.className = "cp-progress-bar";
  const text = document.createElement("span");
  text.textContent = label;
  wrapper.append(text);

  const track = document.createElement("div");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(percentage));
  track.style.cssText = "height:8px;background:#e8edf3;border-radius:8px;overflow:hidden;margin-top:6px;";

  const fill = document.createElement("div");
  fill.style.cssText = `height:100%;width:${percentage}%;background:#25836d;border-radius:8px;transition:width .25s ease;`;
  track.append(fill);
  wrapper.append(track);
  parent.append(wrapper);
}

function updateOverview(root, profile, profileState, enrollments, profileError, enrollmentError) {
  const stats = root.querySelectorAll(".stat-card");
  if (stats[0]) {
    const value = stats[0].querySelector(".stat-value");
    const foot = stats[0].querySelector(".stat-foot");
    if (value) value.textContent = enrollmentError ? "غير متاح" : String(enrollments.length);
    if (foot) foot.textContent = enrollmentError ? "تعذر تحميل التسجيلات" : "تسجيلات مرتبطة بحسابك";
  }
  const banner = root.querySelector(".demo-banner");
  if (banner) banner.replaceChildren(
    el("strong", "", "لوحة الطالب متصلة بحسابك."),
    el("span", "", "تُعرض بيانات الملف والتسجيلات المتاحة لحسابك؛ أما الدرجات والمهام والشهادات فتحتاج إلى مصادر بيانات معتمدة.")
  );
  const privacy = root.querySelector(".side-privacy");
  if (privacy) privacy.textContent = "بيانات حسابك وتسجيلاتك تُحمّل من الخدمات المتاحة للطالب.";
  const healthRows = root.querySelectorAll(".health-row");
  if (healthRows[0]) {
    const status = healthRows[0].querySelector(".health-status");
    const small = healthRows[0].querySelector("small");
    if (status) status.textContent = "متصل";
    if (small) small.textContent = profileState.statusLabel;
  }
  if (healthRows[1]) {
    const status = healthRows[1].querySelector(".health-status");
    const small = healthRows[1].querySelector("small");
    if (status) status.textContent = enrollmentError ? "تعذر التحميل" : "متصل";
    if (small) small.textContent = enrollmentError ? "تعذر تحميل التسجيلات" : `${enrollments.length} تسجيل مرتبط بالحساب`;
  }
  const footnote = root.querySelector(".page-footnote");
  if (footnote) footnote.textContent = "تعرض اللوحة المعلومات المتاحة من حسابك. لا تُعرض درجات أو مواعيد أو شهادات ما لم تتوفر لها بيانات موثوقة.";
}
function wireLogout(supabase, root) {
  const sideBottom = root.querySelector(".side-bottom");
  if (!sideBottom || sideBottom.querySelector("[data-cp-logout]")) return;
  const btn = el("button", "academy-link", "تسجيل الخروج");
  btn.type = "button";
  btn.dataset.cpLogout = "1";
  btn.style.width = "100%";
  btn.style.cursor = "pointer";
  btn.style.background = "transparent";
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "جارٍ تسجيل الخروج...";
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      window.location.replace("/academy/account/login.html");
    } catch (error) {
      console.error("Student logout failed:", error);
      btn.disabled = false;
      btn.textContent = "تسجيل الخروج";
    }
  });
  sideBottom.append(btn);
}

export async function init({ supabase, root, role }) {
  if (!root) throw new Error("Student module requires a root element.");
  if (role !== "student") throw new Error("Student module received an unexpected role.");

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const user = authData?.user;
  if (!user) throw new Error("لا توجد جلسة طالب نشطة.");

  let profile = null, enrollments = [], sessions = [], attendanceRecords = [], attendanceSummaryRows = [], profileError = null, enrollmentError = null, sessionsError = null, attendanceError = null, summaryError = null;
  try { profile = await loadProfile(supabase, user.id); }
  catch (error) { profileError = error; console.error("Student profile load failed:", error); }
  try { enrollments = await loadEnrollments(supabase, user.id); }
  catch (error) { enrollmentError = error; console.error("Student enrollments load failed:", error); }
  try { sessions = await loadStudentSessions(supabase, enrollments); }
  catch (error) { sessionsError = error; console.error("Student sessions load failed:", error); }
  try { attendanceRecords = await loadStudentAttendance(supabase, user.id); }
  catch (error) { attendanceError = error; console.error("Student attendance load failed:", error); }
  try {
    attendanceSummaryRows = await loadStudentAttendanceSummary(supabase);
  } catch (error) {
    summaryError = error;
    console.error("Student attendance summary load failed:", error);
  }

  ensureStylesheet();
  document.body.classList.add("cp-student-dashboard-active");
  const bodyUrl = new URL("./dashboard.body.html", import.meta.url);
  const response = await fetch(bodyUrl, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to load student dashboard shell.");
  const shell = await response.text();
  root.innerHTML = shell;

  const profileState = deriveProfileState(profile, profileError);
  updateIdentity(root, profile, user, profileState);
  setText(root, "#crumb-title", "نظرة عامة");
  updateOverview(root, profile, profileState, enrollments, profileError, enrollmentError);
  renderProfile(root, profile, user, profileError, profileState);
  renderEnrollments(root, enrollments, enrollmentError);
  renderAttendanceSummary(root, sessions, attendanceRecords, sessionsError, attendanceError, attendanceSummaryRows, summaryError);
  bindStudentDashboard({ sessions, sessionsError });
  await bindStudentNotifications({ supabase, root, userId: user.id });
  wireLogout(supabase, root);
  root.dataset.cpStudentMounted = "1";
}
