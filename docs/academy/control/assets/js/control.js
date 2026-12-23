import { supabase } from "../../../account/client.js";

const LOGIN_URL = "/academy/account/login.html";

const ROLE_MODULES = {
  student: () => import("../../modules/student/student.js"),
  instructor: () => import("../../modules/instructor/index.js"),
  admin: () => import("../../modules/admin/index.js"),
};

const root = document.getElementById("control-root");
const logoutButton = document.getElementById("logout-button");

let initialized = false;
let redirecting = false;

function showMessage(title, message) {
  if (!root) return;

  root.replaceChildren();

  const section = document.createElement("section");
  section.className = "control-message";

  const heading = document.createElement("h1");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = message;

  section.append(heading, paragraph);
  root.append(section);
  revealControlShell();
  root.setAttribute("aria-busy", "false");
}

function revealControlShell() {
  document.querySelector(".loading-message")?.setAttribute("hidden", "");
  document.querySelector(".control-shell")?.removeAttribute("hidden");
}

function redirectToLogin() {
  if (redirecting) return;
  redirecting = true;
  window.location.replace(LOGIN_URL);
}

async function startControlCenter() {
  if (initialized || !root) return;
  initialized = true;

  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      throw sessionError;
    }

    if (!sessionData.session) {
      redirectToLogin();
      return;
    }

    const { data: roleData, error: roleError } =
      await supabase.rpc("get_my_role");

    if (roleError) {
      throw roleError;
    }

    const role = typeof roleData === "string"
      ? roleData.trim().toLowerCase()
      : "";

    if (!["student", "instructor", "admin"].includes(role)) {
      showMessage(
        "تعذّر التحقق من الصلاحية",
        "لم نتمكن من تحديد دور صالح لهذا الحساب. سجّل الخروج ثم حاول الدخول مجدداً."
      );
      return;
    }

    if (role === "student") {
      document.querySelector(".control-sidebar")?.setAttribute("hidden", "");
      document.querySelector(".control-layout")?.classList.add("student-layout");
    }

    if (role === "admin") {
      document.querySelector(".control-sidebar")?.setAttribute("hidden", "");
      document.querySelector(".control-brand")?.setAttribute("hidden", "");
      document.querySelector(".academy-link")?.setAttribute("hidden", "");
      document.querySelector(".control-layout")?.classList.add("admin-layout");
    }
    const loadModule = ROLE_MODULES[role];

    if (!loadModule) {
      showMessage(
        "المساحة قيد الإعداد",
        "تم التحقق من دور الحساب، لكن واجهة هذا الدور لم تُجهّز بعد."
      );
      return;
    }

    const module = await loadModule();

    if (typeof module.init !== "function") {
      throw new Error("Role module does not export init().");
    }

    await module.init({ supabase, root, role });

    if (role === "admin") {
      const adminTopbar = root.querySelector(".cp-admin-topbar");
      const oldTopbar = document.querySelector(".control-topbar");
      if (!adminTopbar || !logoutButton) {
        throw new Error("Admin topbar or logout button not found.");
      }
      adminTopbar.append(logoutButton);
      oldTopbar?.setAttribute("hidden", "");
    }
    revealControlShell();
    root.setAttribute("aria-busy", "false");
  } catch (error) {
    console.error("Control center initialization failed:", error);

    showMessage(
      "تعذّر تحميل مركز التحكم",
      "حدث خطأ أثناء التحقق أو تحميل مساحة العمل. حاول تحديث الصفحة، وإذا استمرت المشكلة تواصل مع الدعم."
    );
  }
}

logoutButton?.addEventListener("click", async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = "جارٍ تسجيل الخروج...";

  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    redirectToLogin();
  } catch (error) {
    console.error("Sign out failed:", error);

    logoutButton.disabled = false;
    logoutButton.textContent = "تسجيل الخروج";

    showMessage(
      "تعذّر تسجيل الخروج",
      "لم تكتمل عملية تسجيل الخروج. حاول مرة أخرى."
    );
  }
});

supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    redirectToLogin();
  }
});

startControlCenter();
