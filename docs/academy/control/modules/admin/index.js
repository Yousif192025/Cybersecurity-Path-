export async function init({ supabase, root, role }) {
  if (!root) return;

  if (role !== "admin") {
    root.textContent = "غير مخوّل بالوصول إلى وحدة الأدمن.";
    return;
  }

  root.innerHTML = `
    <section class="cp-admin-shell" dir="rtl">
      <h2>لوحة الإدارة التشغيلية</h2>
      <p>وحدة الأدمن مفعّلة — لإدارة المقررات والشعب والتسجيل والأدوار عبر مسارات خادم آمنة.</p>
      <div id="adminMount"></div>
    </section>
  `;
}
