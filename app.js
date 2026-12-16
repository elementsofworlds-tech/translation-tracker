(() => {
  const cfg = window.TRACKER_CONFIG || {};
  const status = document.getElementById("status");
  const postsEl = document.getElementById("posts");
  const adminPostsEl = document.getElementById("admin-posts");
  const loginPanel = document.getElementById("login-panel");
  const adminPanel = document.getElementById("admin-panel");
  const total = 26;

  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.startsWith("PASTE_") ||
      !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.startsWith("PASTE_")) {
    postsEl.innerHTML = '<p class="muted">Site setup is not complete yet. Supabase details still need to be added to config.js.</p>';
    document.getElementById("login-form").addEventListener("submit", e => e.preventDefault());
    return;
  }

  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const fmt = value => new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric",
    minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata"
  }).format(new Date(value)) + " IST";

  function safeLink(url) {
    try {
      const u = new URL(url);
      return ["https:", "http:"].includes(u.protocol) ? u.href : null;
    } catch { return null; }
  }

  function updateProgress(count) {
    const pct = Math.round((count / total) * 100);
    document.getElementById("published-count").textContent = count;
    document.getElementById("progress-percent").textContent = pct + "%";
    document.getElementById("progress-fill").style.width = pct + "%";
    document.getElementById("remaining").textContent = `${total - count} translations remaining`;
    document.getElementById("archive-count").textContent = `${count} ${count === 1 ? "post" : "posts"}`;
  }

  function renderPublic(rows) {
    updateProgress(rows.length);
    if (!rows.length) {
      postsEl.innerHTML = '<div class="empty">No translations published yet. Check back after the first post goes live.</div>';
      return;
    }
    postsEl.replaceChildren();
    rows.sort((a,b) => new Date(a.published_at || a.scheduled_at) - new Date(b.published_at || b.scheduled_at));
    rows.forEach(row => {
      const article = document.createElement("article");
      article.className = "post";
      const date = document.createElement("time");
      date.textContent = fmt(row.published_at || row.scheduled_at);
      const label = document.createElement("span");
      label.className = "published-label";
      label.textContent = "Published";
      const link = safeLink(row.x_url);
      const anchor = document.createElement("a");
      anchor.className = "post-link";
      if (link) { anchor.href = link; anchor.target = "_blank"; anchor.rel = "noopener noreferrer"; anchor.textContent = "View on X ↗"; }
      else { anchor.textContent = "X link unavailable"; anchor.classList.add("disabled"); }
      article.append(date, label, anchor);
      postsEl.append(article);
    });
  }

  async function loadPublic() {
    const { data, error } = await db.from("posts").select("id,scheduled_at,published_at,x_url").eq("published", true);
    if (error) { postsEl.textContent = "Could not load posts. Check the Supabase setup."; console.error(error); return; }
    renderPublic(data || []);
  }

  async function loadAdmin() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { loginPanel.hidden = false; adminPanel.hidden = true; return; }
    const { data: admins, error: adminError } = await db.from("admin_users").select("user_id").eq("user_id", user.id);
    if (adminError || !admins || admins.length === 0) {
      status.textContent = "This account does not have administrator access.";
      await db.auth.signOut();
      return;
    }
    loginPanel.hidden = true;
    adminPanel.hidden = false;
    const { data, error } = await db.from("posts").select("*").order("scheduled_at", { ascending: true });
    if (error) { status.textContent = "Could not load admin schedule. Check database policies."; return; }
    adminPostsEl.replaceChildren();
    data.forEach(row => {
      const item = document.createElement("div");
      item.className = "admin-row";
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = fmt(row.scheduled_at);
      const state = document.createElement("span");
      state.className = "admin-state";
      state.textContent = row.published ? "Published" : "Not published";
      info.append(title, state);
      item.append(info);
      if (!row.published) {
        const form = document.createElement("form");
        form.className = "publish-form";
        const input = document.createElement("input");
        input.type = "url"; input.required = true; input.placeholder = "Paste the X post URL";
        input.setAttribute("aria-label", "X post URL");
        const button = document.createElement("button");
        button.textContent = "Mark published";
        form.append(input, button);
        form.addEventListener("submit", async e => {
          e.preventDefault();
          const url = safeLink(input.value.trim());
          if (!url || !/^(https?:\/\/)?(www\.)?(x\.com|twitter\.com)\//i.test(url)) {
            status.textContent = "Please enter a valid x.com or twitter.com post link.";
            return;
          }
          button.disabled = true;
          const { error: updateError } = await db.from("posts").update({
            published: true, x_url: url, published_at: new Date().toISOString()
          }).eq("id", row.id);
          if (updateError) { status.textContent = "Update failed: " + updateError.message; button.disabled = false; return; }
          status.textContent = "Published post added to the public tracker.";
          await loadPublic(); await loadAdmin();
        });
        item.append(form);
      } else if (safeLink(row.x_url)) {
        const a = document.createElement("a"); a.href = row.x_url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "View link";
        item.append(a);
      }
      adminPostsEl.append(item);
    });
  }

  document.getElementById("login-form").addEventListener("submit", async e => {
    e.preventDefault(); status.textContent = "Signing in…";
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) { status.textContent = "Sign-in failed: " + error.message; return; }
    status.textContent = ""; await loadAdmin();
  });
  document.getElementById("signout").addEventListener("click", async () => {
    await db.auth.signOut(); status.textContent = "Signed out."; await loadAdmin();
  });
  db.auth.onAuthStateChange(() => { loadAdmin(); });
  loadPublic();
  loadAdmin();
  // Refresh the public archive periodically so visitors see new posts without reloading.
  setInterval(loadPublic, 30000);
})();
