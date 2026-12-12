export async function init({ supabase, root, role }) {
  if (!root) return;

  if (role !== "instructor" && role !== "admin") {
    root.textContent = "غير مخوّل بالوصول إلى وحدة المدرّس.";
    return;
  }

  const { data: authData, error: authErr } = await supabase.auth.getUser();

  if (authErr || !authData?.user) {
    root.textContent = "يلزم تسجيل الدخول للوصول إلى وحدة المدرّس.";
    return;
  }

  root.innerHTML = `
    <section class="cp-instructor-shell" dir="rtl">
      <h2>إدارة الجلسات والحضور</h2>
      <p>وحدة المدرّس مفعّلة — جاهزة لربط إنشاء الجلسات عبر <code>create_class_session</code> والرصد عبر الغلاف المعتمد.</p>
      <div id="instructorSessionsMount"></div>
      <div id="instructorAttendanceMount"></div>
    </section>
  `;
}
