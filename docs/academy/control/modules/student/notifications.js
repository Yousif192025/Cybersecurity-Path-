export async function bindStudentNotifications({ supabase, root, userId }) {
  const panel = root.querySelector("#notification-panel");
  const button = root.querySelector("#notification-button");
  const dot = button?.querySelector(".notification-dot");

  if (!panel || !button || !dot) return;

  const heading = document.createElement("strong");
  heading.textContent = "الإشعارات";

  let rows = [];

  function render() {
    const unread = rows.filter(item => !item.is_read).length;
    dot.hidden = unread === 0;
    dot.textContent = unread > 99 ? "99+" : String(unread);
    dot.style.cssText = unread
      ? "position:absolute;top:3px;left:3px;min-width:18px;height:18px;padding:0 4px;display:grid;place-items:center;border-radius:10px;background:#d97706;color:white;font-size:10px;font-weight:700;"
      : "display:none";
    button.setAttribute("aria-label", `عرض الإشعارات، ${unread} غير مقروء`);

    panel.replaceChildren(heading);

    if (!rows.length) {
      const empty = document.createElement("p");
      empty.textContent = "لا توجد إشعارات في حسابك حاليًا.";
      panel.append(empty);
      return;
    }

    rows.forEach(item => {
      const article = document.createElement("article");
      article.style.cssText = "padding:10px 0;border-bottom:1px solid #e8edf3;";

      const title = document.createElement("strong");
      title.textContent = item.title || "إشعار المقرر";
      title.style.cssText = "display:block;margin-bottom:6px;";
      article.append(title);

      const message = document.createElement("p");
      message.textContent = item.message || "إشعار بدون نص";
      article.append(message);

      const date = document.createElement("small");
      const parsedDate = item.notification_date
        ? new Date(item.notification_date)
        : null;
      date.textContent = parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleString("ar-SA")
        : "";
      article.append(date);

      if (!item.is_read) {
        const mark = document.createElement("button");
        mark.type = "button";
        mark.textContent = "تعليم كمقروء";
        mark.dataset.notificationRead = String(item.notification_id);
        mark.style.cssText = "display:block;margin-top:7px;cursor:pointer;";
        article.append(mark);
      } else {
        const read = document.createElement("small");
        read.textContent = "مقروء";
        article.append(read);
      }

      panel.append(article);
    });
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("notification_id, title, message, notification_date, is_read")
    .eq("user_id", userId)
    .order("notification_date", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Student notifications load failed:", error);
    panel.replaceChildren(heading);
    const message = document.createElement("p");
    message.textContent = "تعذر تحميل الإشعارات حاليًا.";
    panel.append(message);
    return;
  }

  rows = Array.isArray(data) ? data : [];
  render();

  panel.addEventListener("click", async event => {
    const mark = event.target.closest("[data-notification-read]");
    if (!mark || mark.disabled) return;

    mark.disabled = true;
    const id = mark.dataset.notificationRead;

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("notification_id", id)
      .eq("user_id", userId)
      .eq("is_read", false);

    if (updateError) {
      console.error("Mark notification as read failed:", updateError);
      mark.disabled = false;
      mark.textContent = "تعذر التحديث، حاول مجددًا";
      return;
    }

    rows = rows.map(item =>
      String(item.notification_id) === id
        ? { ...item, is_read: true }
        : item
    );
    render();
  });
}
