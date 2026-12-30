// ==========================================
// AUTHENTICATION, RBAC & ACCOUNT MANAGEMENT
// ==========================================

    // ==========================================
    // HỆ THỐNG ĐĂNG NHẬP, PHÂN QUYỀN (RBAC) & QUẢN LÝ TÀI KHOẢN NỘI BỘ
    // (ĐĂNG NHẬP BẰNG USERNAME THAY VÌ EMAIL, KHÔNG CẦN KIOSK THỦ CÔNG)
    // ==========================================
    const DEFAULT_ACCOUNTS = [
      {
        username: 'admin',
        name: 'Quản Lý Xưởng',
        password: '123',
        role: 'admin',
        status: 'active',
        createdAt: '2026-01-01'
      },
      {
        username: 'operator',
        name: 'Operator Xưởng Cắt',
        password: '123',
        role: 'worker',
        status: 'active',
        createdAt: '2026-01-01'
      },
      {
        username: 'congnhan',
        name: 'Operator Cắt Cáp',
        password: '123',
        role: 'worker',
        status: 'active',
        createdAt: '2026-01-01'
      }
    ];
    window.DEFAULT_ACCOUNTS = DEFAULT_ACCOUNTS;

    function sanitizeMojibakeName(str, fallbackRole = 'worker', username = '') {
      const u = String(username || '').toLowerCase().trim();
      if (u === 'admin') return 'Quản Lý Xưởng';
      if (u === 'operator') return 'Operator Xưởng Cắt';
      if (u === 'congnhan') return 'Operator Cắt Cáp';
      if (!str) return fallbackRole === 'admin' ? 'Quản Lý Xưởng' : 'Operator Xưởng Cắt';
      const s = String(str).trim();
      if (s === 'Quản Lý Xưởng' || s === 'Admin Xưởng Cắt' || s === 'Admin' || s === 'Operator Xưởng Cắt' || s === 'Operator') {
        return s;
      }
      if (/[\u00C0-\u00C3\u00C8-\u00CA\u00CC-\u00CD\u00D2-\u00D5\u00D9-\u00DA\u00DD\u00E0-\u00E3\u00E8-\u00EA\u00EC-\u00ED\u00F2-\u00F5\u00F9-\u00FA\u00FD][\u0080-\u00BF]/.test(s) ||
          s.includes('Quá') || s.includes('LÃ') || s.includes('XÆ') || s.includes('Ã½') || s.includes('Æ°') || 
          s.includes('°£') || s.includes('º£') || s.includes('Ã') || s.includes('Â') || s.includes('Æ') || 
          s.includes('»Ÿ') || s.includes('»') || s.includes('?')) {
        return fallbackRole === 'admin' ? 'Quản Lý Xưởng' : 'Operator Xưởng Cắt';
      }
      return s;
    }
    function getAvailableRosterGroups() {
      const src = (typeof AppState !== 'undefined' && Array.isArray(AppState.staffList) && AppState.staffList.length)
        ? AppState.staffList
        : ((typeof DEFAULT_STAFF_LIST !== 'undefined' && Array.isArray(DEFAULT_STAFF_LIST)) ? DEFAULT_STAFF_LIST : []);
      return Array.from(new Set(src.map(m => String(m?.group || '').trim()).filter(Boolean)))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    }

    function getRoleLabel(role) {
      if (role === 'admin') return 'Admin';
      if (role === 'leader') return 'Leader';
      return 'Operator';
    }

    function populateLeaderGroupSelect(selectId, selectedValue = '') {
      const sel = document.getElementById(selectId);
      if (!sel) return;
      const groups = getAvailableRosterGroups();
      sel.innerHTML = '<option value="">-- Chọn tổ / line phụ trách --</option>' +
        groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
      if (selectedValue && groups.includes(selectedValue)) sel.value = selectedValue;
    }

    window.sanitizeMojibakeName = sanitizeMojibakeName;

    function loadAccounts() {
      try {
        const raw = localStorage.getItem('cutting_accounts');
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr) && arr.length > 0) {
            let changed = false;
            arr.forEach(acc => {
              const cleaned = sanitizeMojibakeName(acc.name, acc.role, acc.username);
              if (cleaned !== acc.name) {
                acc.name = cleaned;
                changed = true;
              }
            });
            if (changed) {
              try { localStorage.setItem('cutting_accounts', JSON.stringify(arr)); } catch (e) {}
            }
            return arr;
          }
        }
      } catch (e) {}
      return JSON.parse(JSON.stringify(DEFAULT_ACCOUNTS));
    }

    function saveAccounts(accounts, syncCloud = true) {
      AppState.accounts = accounts;
      try {
        localStorage.setItem('cutting_accounts', JSON.stringify(accounts));
      } catch (e) {}
      if (syncCloud && firestoreDb) {
        try {
          firestoreDb.collection('cutting_workshop').doc('accounts').set({
            updatedAt: new Date().toISOString(),
            accounts: accounts
          }, { merge: true }).catch(err => console.warn('Lỗi sync accounts lên Firestore:', err));
        } catch (e) {}
      }
    }

    function initUserAuth() {
      // Tự động sửa lỗi UTF-8 nếu user hiện tại trong localStorage đang bị lỗi
      try {
        const savedUser = localStorage.getItem('cutting_current_user');
        if (savedUser) {
          const u = JSON.parse(savedUser);
          if (u) {
            const clean = sanitizeMojibakeName(u.name, u.role, u.username);
            if (clean !== u.name) {
              u.name = clean;
              localStorage.setItem('cutting_current_user', JSON.stringify(u));
            }
          }
        }
      } catch (e) {}

      AppState.accounts = loadAccounts();
      try {
        const savedUser = localStorage.getItem('cutting_current_user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          const match = AppState.accounts.find(a => (a.username || '').toLowerCase() === (parsed.username || '').toLowerCase());
          if (match && match.status !== 'locked') {
            const cleanName = sanitizeMojibakeName(match.name || parsed.name, match.role, match.username);
            match.name = cleanName;
            AppState.currentUser = {
              username: match.username,
              name: cleanName,
              role: match.role || 'worker',
              leaderGroup: match.role === 'leader' ? String(match.leaderGroup || '').trim() : ''
            };
            try { localStorage.setItem('cutting_current_user', JSON.stringify(AppState.currentUser)); } catch (e) {}
          } else {
            AppState.currentUser = null;
            localStorage.removeItem('cutting_current_user');
          }
        } else {
          AppState.currentUser = null;
        }
      } catch (e) {
        AppState.currentUser = null;
      }
      applyUserRole(AppState.currentUser);
    }

    function applyUserRole(user) {
      const body = document.body;
      body.classList.remove('role-admin', 'role-worker');
      if (!user) {
        body.classList.add('role-worker', 'auth-locked');
        updateUserAuthUI();
        if (typeof openLoginModal === 'function') openLoginModal();
        return;
      }
      body.classList.remove('auth-locked');
      const role = user.role || 'worker';
      body.classList.add(role === 'admin' ? 'role-admin' : 'role-worker');
      if (role !== 'admin') {
        if (typeof setViewMode === 'function') setViewMode('tabs');
        if (typeof switchTab === 'function') switchTab('schedule');
      }
      if (typeof exitRosterEditModeIfActive === 'function' && role === 'worker' && !(typeof canToggleRosterEdit === 'function' && canToggleRosterEdit())) {
        exitRosterEditModeIfActive();
      }
      updateUserAuthUI();
      if (typeof initScheduleSortables === 'function') {
        initScheduleSortables();
      }
    }

    function toggleUserDropdown(e) {
      if (e) e.stopPropagation();
      const menu = document.getElementById('userDropdownMenu');
      if (menu) menu.classList.toggle('hidden');
    }
    function closeUserDropdown() {
      const menu = document.getElementById('userDropdownMenu');
      if (menu) menu.classList.add('hidden');
    }
    window.toggleUserDropdown = toggleUserDropdown;
    window.closeUserDropdown = closeUserDropdown;

    document.addEventListener('click', function(e) {
      const menu = document.getElementById('userDropdownMenu');
      const btn = document.getElementById('userDropdownBtn');
      if (menu && !menu.classList.contains('hidden')) {
        if (!menu.contains(e.target) && (!btn || !btn.contains(e.target))) {
          menu.classList.add('hidden');
        }
      }
    });

    function updateUserAuthUI() {
      const container = document.getElementById('userAuthContainer');
      if (!container) return;
      const user = AppState.currentUser;
      const role = user ? (user.role || 'worker') : 'worker';
      const isAdmin = role === 'admin';
      const isLeader = role === 'leader';
      const roleLabel = getRoleLabel(role);
      const roleIcon = isAdmin ? '👑' : (isLeader ? '⭐' : '👷');
      const capsuleCls = isAdmin
        ? 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/80 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800'
        : (isLeader
            ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/70 dark:hover:bg-amber-900/80 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
            : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800');
      const roleBadgeCls = isAdmin
        ? 'bg-indigo-200/80 text-indigo-900 dark:bg-indigo-900 dark:text-indigo-200'
        : (isLeader
            ? 'bg-amber-200/80 text-amber-900 dark:bg-amber-900 dark:text-amber-200'
            : 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200');
      const dropBadgeCls = isAdmin
        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
        : (isLeader
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300');

      if (!user) {
        container.innerHTML = `
          <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span class="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0">
              <span>🔒</span>
              <span>Chưa đăng nhập</span>
            </span>
            <button type="button" onclick="openLoginModal()" class="px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-xs transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0">
              <span>🔑</span>
              <span class="hidden sm:inline">Đăng Nhập</span>
              <span class="sm:hidden">Login</span>
            </button>
          </div>
        `;
      } else {
        const cleanName = sanitizeMojibakeName(user.name || user.username, role, user.username);
        container.innerHTML = `
          <div class="relative inline-block text-left shrink-0" id="userMenuDropdown">
            <!-- User Button Capsule -->
            <button type="button" id="userDropdownBtn" onclick="toggleUserDropdown(event)" class="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold ${capsuleCls} transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0">
              <span>${roleIcon}</span>
              <span class="font-bold max-w-[78px] sm:max-w-[150px] truncate" title="${escapeHtml(cleanName)} (${escapeHtml(user.username)})">${escapeHtml(cleanName)}</span>
              <span class="hidden sm:inline-block text-[10px] uppercase font-mono px-1.5 py-0.5 rounded font-extrabold ${roleBadgeCls}">${roleLabel}</span>
              <svg class="w-3.5 h-3.5 opacity-60 transition-transform shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg>
            </button>

            <!-- Dropdown Menu Card -->
            <div id="userDropdownMenu" class="hidden absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.25rem)] rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <!-- User Info Header -->
              <div class="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                <div class="flex items-center justify-between">
                  <p class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">${escapeHtml(cleanName)}</p>
                  <span class="text-[9px] uppercase font-mono px-1.5 py-0.2 rounded font-extrabold ${dropBadgeCls}">${roleLabel}</span>
                </div>
                <p class="text-[11px] text-slate-400 font-mono mt-0.5">@${escapeHtml(user.username)}</p>
                ${isLeader && user.leaderGroup ? `<p class="text-[11px] font-bold text-amber-700 dark:text-amber-300 mt-1">🏷️ Tổ phụ trách: ${escapeHtml(user.leaderGroup)}</p>` : ''}
              </div>

              <!-- Menu Actions -->
              <div class="py-1">
                ${isAdmin ? `
                  <button type="button" onclick="closeUserDropdown(); openAccountManagerModal();" class="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer transition-colors">
                    <span class="text-base">👥</span>
                    <div>
                      <div class="font-semibold text-slate-800 dark:text-slate-200">Quản Lý Tài Khoản</div>
                      <div class="text-[10px] text-slate-400">Danh sách tài khoản &amp; phân quyền</div>
                    </div>
                  </button>
                  <button type="button" onclick="closeUserDropdown(); openBackupModal();" class="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer transition-colors">
                    <span class="text-base">💾</span>
                    <div>
                      <div class="font-semibold text-slate-800 dark:text-slate-200">Sao Lưu / Khôi Phục</div>
                      <div class="text-[10px] text-slate-400">Xuất file JSON &amp; Cloud Firestore</div>
                    </div>
                  </button>
                  <button type="button" onclick="closeUserDropdown(); openSettingsModal();" class="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer transition-colors">
                    <span class="text-base">⚙️</span>
                    <div>
                      <div class="font-semibold text-slate-800 dark:text-slate-200">Cài Đặt Hệ Thống</div>
                      <div class="text-[10px] text-slate-400">Cấu hình Google Sheet &amp; Firestore</div>
                    </div>
                  </button>
                ` : ''}

                <button type="button" onclick="closeUserDropdown(); openChangePasswordModal();" class="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2.5 cursor-pointer transition-colors">
                  <span class="text-base">🔑</span>
                  <div>
                    <div class="font-semibold text-slate-800 dark:text-slate-200">Đổi Mật Khẩu</div>
                    <div class="text-[10px] text-slate-400">Thay đổi mật khẩu cá nhân</div>
                  </div>
                </button>
              </div>

              <!-- Logout Button -->
              <div class="border-t border-slate-100 dark:border-slate-800 my-1"></div>
              <button type="button" onclick="closeUserDropdown(); logoutUser();" class="w-full text-left px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 cursor-pointer transition-colors">
                <span class="text-base">🚪</span>
                <span>Đăng Xuất (Thoát)</span>
              </button>
            </div>
          </div>
        `;
      }
    }

    function openLoginModal() {
      const errEl = document.getElementById('loginErrorMessage');
      if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
      const usernameInput = document.getElementById('inputLoginUsername');
      const passwordInput = document.getElementById('inputLoginPassword');
      if (usernameInput) usernameInput.value = '';
      if (passwordInput) passwordInput.value = '';
      openModal('modalLogin');
      setTimeout(() => { if (usernameInput) usernameInput.focus(); }, 150);
    }

    function quickFillLogin(username, password) {
      const u = document.getElementById('inputLoginUsername');
      const p = document.getElementById('inputLoginPassword');
      if (u) u.value = username;
      if (p) p.value = password;
      submitLoginForm();
    }

    function submitLoginForm(e) {
      if (e && e.preventDefault) e.preventDefault();
      const username = (document.getElementById('inputLoginUsername')?.value || '').trim();
      const password = document.getElementById('inputLoginPassword')?.value || '';
      const errEl = document.getElementById('loginErrorMessage');

      if (!username) {
        if (errEl) {
          errEl.textContent = 'Vui lòng nhập tên đăng nhập!';
          errEl.classList.remove('hidden');
        }
        return;
      }

      const accounts = AppState.accounts && AppState.accounts.length ? AppState.accounts : loadAccounts();
      const match = accounts.find(a => (a.username || '').toLowerCase() === username.toLowerCase());

      if (!match) {
        if (errEl) {
          errEl.textContent = `Tài khoản "${username}" không tồn tại trên hệ thống!`;
          errEl.classList.remove('hidden');
        }
        return;
      }

      if (match.status === 'locked') {
        if (errEl) {
          errEl.textContent = 'Tài khoản này đang bị khóa! Vui lòng liên hệ Admin.';
          errEl.classList.remove('hidden');
        }
        return;
      }

      if (String(match.password) !== String(password)) {
        if (errEl) {
          errEl.textContent = 'Mật khẩu không chính xác! Vui lòng kiểm tra lại.';
          errEl.classList.remove('hidden');
        }
        return;
      }

      const cleanName = sanitizeMojibakeName(match.name || match.username, match.role, match.username);
      match.name = cleanName;
      AppState.currentUser = {
        username: match.username,
        name: cleanName,
        role: match.role || 'worker',
        leaderGroup: match.role === 'leader' ? String(match.leaderGroup || '').trim() : ''
      };
      try {
        localStorage.setItem('cutting_current_user', JSON.stringify(AppState.currentUser));
      } catch (err) {}

      closeModal('modalLogin');
      applyUserRole(AppState.currentUser);
      renderAll();
      if (typeof syncActiveTabIndicator === 'function') {
        requestAnimationFrame(() => syncActiveTabIndicator(false));
      }
      const welcomeRole = match.role === 'admin'
        ? '👑 Admin'
        : (match.role === 'leader' ? `⭐ Leader${AppState.currentUser.leaderGroup ? ' (' + AppState.currentUser.leaderGroup + ')' : ''}` : '👷 Operator');
      showToast(`Xin chào ${cleanName}! Quyền: ${welcomeRole}`, '👋');
    }

    function logoutUser() {
      if (typeof exitRosterEditModeIfActive === 'function') exitRosterEditModeIfActive();
      AppState.currentUser = null;
      window.GoogleSheetsApi?.invalidateAccessToken();
      try {
        localStorage.removeItem('cutting_current_user');
      } catch (e) {}
      document.querySelectorAll('[id^="modal"]:not(.hidden)').forEach(m => {
        if (m.id !== 'modalLogin' && typeof closeModal === 'function') closeModal(m.id);
      });
      applyUserRole(null);
      showToast('Đã đăng xuất! Vui lòng đăng nhập lại để xem kế hoạch.', 'ℹ️');
    }

    function openAccountManagerModal() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        alert('Chỉ tài khoản Admin mới có quyền mở trình quản lý tài khoản!');
        return;
      }
      const formBox = document.getElementById('boxAddAccountForm');
      if (formBox) formBox.classList.add('hidden');
      renderAccountListTable();
      openModal('modalAccountManager');
    }

    function renderAccountListTable() {
      const tbody = document.getElementById('accountListTableBody');
      const countEl = document.getElementById('accountManagerCount');
      if (!tbody) return;

      const accounts = AppState.accounts && AppState.accounts.length ? AppState.accounts : loadAccounts();
      if (countEl) countEl.textContent = accounts.length;

      const currentU = (AppState.currentUser?.username || '').toLowerCase();

      tbody.innerHTML = accounts.map((acc, idx) => {
        const isMe = acc.username.toLowerCase() === currentU;
        const isRootAdmin = acc.username.toLowerCase() === 'admin';
        const isLocked = acc.status === 'locked';
        const isAdmin = acc.role === 'admin';
        const isLeaderAcc = acc.role === 'leader';

        const roleBadge = isAdmin
          ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">👑 Admin</span>`
          : (isLeaderAcc
              ? `<div><span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">⭐ Leader</span><div class="text-[10px] font-bold text-amber-700 dark:text-amber-300 mt-0.5">🏷️ ${escapeHtml(acc.leaderGroup || 'Chưa gắn tổ')}</div></div>`
              : `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">👷 Operator</span>`);

        const statusBadge = isLocked
          ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">🔒 Đã Khóa</span>`
          : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">🟢 Hoạt Động</span>`;

        return `
          <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
            <td class="px-3.5 py-2.5 text-center text-slate-400 font-mono text-xs">${idx + 1}</td>
            <td class="px-3.5 py-2.5">
              <div class="flex items-center gap-1.5">
                <span class="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs">${escapeHtml(acc.username)}</span>
                ${isMe ? '<span class="text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-1 rounded">(Tôi)</span>' : ''}
              </div>
            </td>
            <td class="px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 font-medium">
              ${escapeHtml(sanitizeMojibakeName(acc.name || acc.username, acc.role, acc.username))}
            </td>
            <td class="px-3.5 py-2.5">${roleBadge}</td>
            <td class="px-3.5 py-2.5">${statusBadge}</td>
            <td class="px-3.5 py-2.5 text-slate-400 font-mono text-[11px]">${escapeHtml(acc.createdAt || '-')}</td>
            <td class="px-3.5 py-2.5 text-right">
              <div class="inline-flex items-center gap-1">
                <button type="button" onclick="openChangePasswordModal('${escapeHtml(acc.username)}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer" title="Đổi hoặc đặt lại mật khẩu cho tài khoản này">
                  🔑 Mật khẩu
                </button>
                ${(!isRootAdmin && !isMe) ? `
                  <button type="button" onclick="openEditAccountRoleModal('${escapeHtml(acc.username)}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-700 transition-colors cursor-pointer" title="Đổi phân quyền hoặc tổ phụ trách của Leader">
                    🏷️ Quyền
                  </button>
                  <button type="button" onclick="toggleLockAccount('${escapeHtml(acc.username)}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold ${isLocked ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300 border-amber-300' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'} border transition-colors cursor-pointer" title="${isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}">
                    ${isLocked ? '🔓 Mở khóa' : '🔒 Khóa'}
                  </button>
                  <button type="button" onclick="deleteAccount('${escapeHtml(acc.username)}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer" title="Xóa vĩnh viễn tài khoản">
                    🗑️ Xóa
                  </button>
                ` : (isRootAdmin
                  ? '<span class="text-[10px] text-slate-400 italic px-2">Cố định</span>'
                  : '<span class="text-[10px] text-blue-500 dark:text-sky-400 font-semibold italic px-2">Đang dùng</span>')}
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    function onNewAccRoleChange() {
      const role = document.getElementById('selectNewAccRole')?.value || 'worker';
      const box = document.getElementById('boxNewAccLeaderGroup');
      if (box) box.classList.toggle('hidden', role !== 'leader');
      if (role === 'leader') populateLeaderGroupSelect('selectNewAccLeaderGroup');
    }

    function openEditAccountRoleModal(username) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') return;
      const accounts = AppState.accounts && AppState.accounts.length ? AppState.accounts : loadAccounts();
      const acc = accounts.find(a => (a.username || '').toLowerCase() === String(username || '').toLowerCase());
      if (!acc) return;
      const errEl = document.getElementById('editAccRoleError');
      if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }
      const uEl = document.getElementById('editAccRoleUsername');
      const lblEl = document.getElementById('editAccRoleDisplay');
      const roleSel = document.getElementById('inputEditAccRole');
      if (uEl) uEl.value = acc.username;
      if (lblEl) lblEl.textContent = `${acc.username} (${sanitizeMojibakeName(acc.name || acc.username, acc.role, acc.username)})`;
      if (roleSel) roleSel.value = ['admin', 'leader', 'worker'].includes(acc.role) ? acc.role : 'worker';
      populateLeaderGroupSelect('inputEditAccLeaderGroup', acc.leaderGroup || '');
      onEditAccRoleChange();
      openModal('modalEditAccountRole');
    }

    function onEditAccRoleChange() {
      const role = document.getElementById('inputEditAccRole')?.value || 'worker';
      const box = document.getElementById('boxEditAccLeaderGroup');
      if (box) box.classList.toggle('hidden', role !== 'leader');
    }

    function submitEditAccountRoleForm(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') return;
      const errEl = document.getElementById('editAccRoleError');
      const showErr = (m) => { if (errEl) { errEl.textContent = m; errEl.classList.remove('hidden'); } };
      const username = (document.getElementById('editAccRoleUsername')?.value || '').trim();
      const role = document.getElementById('inputEditAccRole')?.value || 'worker';
      const leaderGroup = (document.getElementById('inputEditAccLeaderGroup')?.value || '').trim();
      if (role === 'leader' && !leaderGroup) {
        showErr('Vui lòng chọn Tổ/Line phụ trách cho tài khoản Leader!');
        return;
      }
      const accounts = [...(AppState.accounts || loadAccounts())];
      const acc = accounts.find(a => (a.username || '').toLowerCase() === username.toLowerCase());
      if (!acc) { showErr('Không tìm thấy tài khoản!'); return; }
      if (acc.username.toLowerCase() === 'admin' && role !== 'admin') {
        showErr('Không thể hạ quyền tài khoản admin gốc!');
        return;
      }
      acc.role = ['admin', 'leader', 'worker'].includes(role) ? role : 'worker';
      acc.leaderGroup = acc.role === 'leader' ? leaderGroup : '';
      saveAccounts(accounts, true);
      closeModal('modalEditAccountRole');
      renderAccountListTable();
      showToast(`Đã cập nhật quyền "${acc.username}" → ${getRoleLabel(acc.role)}${acc.leaderGroup ? ' (' + acc.leaderGroup + ')' : ''}`, '✓');
    }

    function toggleAddAccountBox() {
      const formBox = document.getElementById('boxAddAccountForm');
      if (!formBox) return;
      formBox.classList.toggle('hidden');
      if (!formBox.classList.contains('hidden')) {
        document.getElementById('inputNewAccUsername').value = '';
        document.getElementById('inputNewAccName').value = '';
        document.getElementById('inputNewAccPassword').value = '';
        document.getElementById('selectNewAccRole').value = 'worker';
        onNewAccRoleChange();
        const errEl = document.getElementById('newAccErrorMessage');
        if (errEl) errEl.classList.add('hidden');
        setTimeout(() => document.getElementById('inputNewAccUsername')?.focus(), 100);
      }
    }

    function submitCreateAccount() {
      const username = (document.getElementById('inputNewAccUsername')?.value || '').trim();
      const name = (document.getElementById('inputNewAccName')?.value || '').trim();
      const password = document.getElementById('inputNewAccPassword')?.value || '';
      const role = document.getElementById('selectNewAccRole')?.value || 'worker';
      const errEl = document.getElementById('newAccErrorMessage');

      if (!username) {
        if (errEl) { errEl.textContent = 'Vui lòng nhập tên đăng nhập!'; errEl.classList.remove('hidden'); }
        return;
      }
      if (!/^[a-zA-Z0-9_\-\.]+$/.test(username)) {
        if (errEl) { errEl.textContent = 'Tên đăng nhập chỉ gồm chữ cái, số, dấu gạch dưới (_) hoặc chấm (.), không khoảng trắng!'; errEl.classList.remove('hidden'); }
        return;
      }
      if (!password) {
        if (errEl) { errEl.textContent = 'Vui lòng nhập mật khẩu khởi tạo!'; errEl.classList.remove('hidden'); }
        return;
      }

      const accounts = [...(AppState.accounts || loadAccounts())];
      if (accounts.some(a => (a.username || '').toLowerCase() === username.toLowerCase())) {
        if (errEl) { errEl.textContent = `Tên đăng nhập "${username}" đã tồn tại! Vui lòng chọn tên khác.`; errEl.classList.remove('hidden'); }
        return;
      }

      const normalizedRole = ['admin', 'leader', 'worker'].includes(role) ? role : 'worker';
      const leaderGroup = normalizedRole === 'leader'
        ? (document.getElementById('selectNewAccLeaderGroup')?.value || '').trim()
        : '';
      if (normalizedRole === 'leader' && !leaderGroup) {
        if (errEl) { errEl.textContent = 'Vui lòng chọn Tổ/Line phụ trách cho tài khoản Leader!'; errEl.classList.remove('hidden'); }
        return;
      }

      const newAcc = {
        username: username,
        name: name || username,
        password: password,
        role: normalizedRole,
        leaderGroup: leaderGroup,
        status: 'active',
        createdAt: new Date().toISOString().split('T')[0]
      };

      accounts.push(newAcc);
      saveAccounts(accounts, true);
      renderAccountListTable();
      toggleAddAccountBox();
      showToast(`Đã tạo tài khoản "${newAcc.username}" (${getRoleLabel(newAcc.role)}${leaderGroup ? ' · ' + leaderGroup : ''}) thành công!`, '✓');
    }

    let changePasswordState = {
      mode: 'self', // 'self', 'admin_reset', 'unauthenticated'
      targetUsername: ''
    };

    function openChangePasswordModal(targetUsername = null) {
      const errEl = document.getElementById('changePassErrorMessage');
      if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); }

      const currUser = AppState.currentUser;
      const inputTarget = document.getElementById('inputChangePassUsername');
      const boxUserReadonly = document.getElementById('boxChangePassUserReadonly');
      const boxUserEditable = document.getElementById('boxChangePassUserEditable');
      const textUser = document.getElementById('textChangePassUser');
      const badgeMode = document.getElementById('badgeChangePassMode');
      const boxCurrentPass = document.getElementById('boxChangePassCurrent');
      const inputCurrentPass = document.getElementById('inputChangePassCurrent');
      const inputNewPass = document.getElementById('inputChangePassNew');
      const inputConfirmPass = document.getElementById('inputChangePassConfirm');

      if (inputCurrentPass) inputCurrentPass.value = '';
      if (inputNewPass) inputNewPass.value = '';
      if (inputConfirmPass) inputConfirmPass.value = '';

      if (targetUsername && currUser && currUser.role === 'admin' && targetUsername.toLowerCase() !== currUser.username.toLowerCase()) {
        // Mode 1: Admin Reset mật khẩu cho tài khoản khác trong Trình Quản Lý
        changePasswordState = { mode: 'admin_reset', targetUsername: targetUsername };
        if (boxUserReadonly) boxUserReadonly.classList.remove('hidden');
        if (boxUserEditable) boxUserEditable.classList.add('hidden');
        if (textUser) textUser.textContent = targetUsername;
        if (badgeMode) {
          badgeMode.textContent = '👑 Admin Đặt Lại';
          badgeMode.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300';
        }
        if (boxCurrentPass) boxCurrentPass.classList.add('hidden');
        if (inputCurrentPass) inputCurrentPass.removeAttribute('required');
      } else if (currUser) {
        // Mode 2: Người dùng (Admin hoặc Operator) tự đổi mật khẩu khi đã đăng nhập
        changePasswordState = { mode: 'self', targetUsername: currUser.username };
        if (boxUserReadonly) boxUserReadonly.classList.remove('hidden');
        if (boxUserEditable) boxUserEditable.classList.add('hidden');
        const safeSelfName = sanitizeMojibakeName(currUser.name || currUser.username, currUser.role, currUser.username);
        if (textUser) textUser.textContent = `${currUser.username} (${safeSelfName})`;
        if (badgeMode) {
          badgeMode.textContent = currUser.role === 'admin' ? '👑 Admin' : (currUser.role === 'leader' ? '⭐ Leader' : '👷 Operator');
          badgeMode.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
        }
        if (boxCurrentPass) boxCurrentPass.classList.remove('hidden');
        if (inputCurrentPass) inputCurrentPass.setAttribute('required', 'required');
      } else {
        // Mode 3: Tự đổi mật khẩu từ màn hình đăng nhập (chưa đăng nhập)
        changePasswordState = { mode: 'unauthenticated', targetUsername: '' };
        if (boxUserReadonly) boxUserReadonly.classList.add('hidden');
        if (boxUserEditable) boxUserEditable.classList.remove('hidden');
        const loginU = (document.getElementById('inputLoginUsername')?.value || '').trim();
        if (inputTarget) inputTarget.value = loginU;
        if (badgeMode) {
          badgeMode.textContent = 'Xác thực tài khoản';
          badgeMode.className = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
        }
        if (boxCurrentPass) boxCurrentPass.classList.remove('hidden');
        if (inputCurrentPass) inputCurrentPass.setAttribute('required', 'required');
      }

      openModal('modalChangePassword');
      setTimeout(() => {
        if (changePasswordState.mode === 'unauthenticated' && !document.getElementById('inputChangePassUsername')?.value) {
          document.getElementById('inputChangePassUsername')?.focus();
        } else if (changePasswordState.mode === 'admin_reset') {
          document.getElementById('inputChangePassNew')?.focus();
        } else {
          document.getElementById('inputChangePassCurrent')?.focus();
        }
      }, 150);
    }

    function promptChangeAccountPassword(username) {
      openChangePasswordModal(username);
    }

    function submitChangePasswordForm(e) {
      if (e && e.preventDefault) e.preventDefault();
      const errEl = document.getElementById('changePassErrorMessage');
      const showErr = (msg) => {
        if (errEl) {
          errEl.textContent = msg;
          errEl.classList.remove('hidden');
        }
      };

      let username = '';
      if (changePasswordState.mode === 'unauthenticated') {
        username = (document.getElementById('inputChangePassUsername')?.value || '').trim();
      } else {
        username = changePasswordState.targetUsername;
      }

      if (!username) {
        showErr('Vui lòng nhập tên tài khoản!');
        return;
      }

      const accounts = [...(AppState.accounts && AppState.accounts.length ? AppState.accounts : loadAccounts())];
      const acc = accounts.find(a => (a.username || '').toLowerCase() === username.toLowerCase());

      if (!acc) {
        showErr(`Tài khoản "${username}" không tồn tại trên hệ thống!`);
        return;
      }

      if (acc.status === 'locked') {
        showErr('Tài khoản này đang bị khóa, không thể đổi mật khẩu!');
        return;
      }

      const currentPass = document.getElementById('inputChangePassCurrent')?.value || '';
      const newPass = document.getElementById('inputChangePassNew')?.value || '';
      const confirmPass = document.getElementById('inputChangePassConfirm')?.value || '';

      // Kiểm tra mật khẩu hiện tại nếu không phải Admin reset
      if (changePasswordState.mode !== 'admin_reset') {
        if (!currentPass) {
          showErr('Vui lòng nhập mật khẩu hiện tại!');
          return;
        }
        if (String(acc.password) !== String(currentPass)) {
          showErr('Mật khẩu hiện tại không chính xác! Vui lòng thử lại.');
          return;
        }
      }

      if (!newPass || !newPass.trim()) {
        showErr('Mật khẩu mới không được để trống!');
        return;
      }

      if (newPass.length < 3) {
        showErr('Mật khẩu mới phải có ít nhất 3 ký tự!');
        return;
      }

      if (newPass !== confirmPass) {
        showErr('Mật khẩu xác nhận không khớp với mật khẩu mới!');
        return;
      }

      if (changePasswordState.mode !== 'admin_reset' && String(newPass) === String(currentPass)) {
        showErr('Mật khẩu mới không được trùng với mật khẩu hiện tại!');
        return;
      }

      // Cập nhật mật khẩu và đồng bộ Firestore
      acc.password = newPass.trim();
      saveAccounts(accounts, true);

      closeModal('modalChangePassword');

      // Nếu đang mở bảng quản lý tài khoản, refresh lại
      if (document.getElementById('modalAccountManager') && !document.getElementById('modalAccountManager').classList.contains('hidden')) {
        renderAccountListTable();
      }

      if (changePasswordState.mode === 'unauthenticated') {
        showToast(`Đã đổi mật khẩu cho "${acc.username}"! Hãy đăng nhập lại.`, '🔑');
        openLoginModal();
        const uIn = document.getElementById('inputLoginUsername');
        if (uIn) uIn.value = acc.username;
        setTimeout(() => document.getElementById('inputLoginPassword')?.focus(), 200);
      } else {
        showToast(`Đã đổi mật khẩu cho tài khoản "${acc.username}" thành công!`, '🔑');
      }
    }

    function toggleLockAccount(username) {
      const accounts = [...(AppState.accounts || loadAccounts())];
      const acc = accounts.find(a => (a.username || '').toLowerCase() === username.toLowerCase());
      if (!acc) return;
      if (acc.username.toLowerCase() === 'admin') {
        alert('Không thể khóa tài khoản quản trị viên gốc (admin)!');
        return;
      }
      if (AppState.currentUser && AppState.currentUser.username.toLowerCase() === acc.username.toLowerCase()) {
        alert('Bạn không thể tự khóa tài khoản đang đăng nhập!');
        return;
      }

      acc.status = (acc.status === 'locked') ? 'active' : 'locked';
      saveAccounts(accounts, true);
      renderAccountListTable();
      showToast(`Tài khoản "${acc.username}" hiện đã ${acc.status === 'locked' ? 'bị khóa 🔒' : 'được mở khóa 🟢'}!`, acc.status === 'locked' ? '🔒' : '🔓');
    }

    async function deleteAccount(username) {
      const accounts = [...(AppState.accounts || loadAccounts())];
      const acc = accounts.find(a => (a.username || '').toLowerCase() === username.toLowerCase());
      if (!acc) return;

      if (acc.username.toLowerCase() === 'admin') {
        alert('Không thể xóa tài khoản quản trị viên gốc (admin)!');
        return;
      }
      if (AppState.currentUser && AppState.currentUser.username.toLowerCase() === acc.username.toLowerCase()) {
        alert('Bạn không thể tự xóa tài khoản đang đăng nhập!');
        return;
      }

      const ok = confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${acc.username}" (${acc.name})?`);
      if (!ok) return;

      const filtered = accounts.filter(a => (a.username || '').toLowerCase() !== username.toLowerCase());
      saveAccounts(filtered, true);
      renderAccountListTable();
      showToast(`Đã xóa vĩnh viễn tài khoản "${acc.username}"!`, '🗑️');
    }

    window.onNewAccRoleChange = onNewAccRoleChange;
    window.openEditAccountRoleModal = openEditAccountRoleModal;
    window.onEditAccRoleChange = onEditAccRoleChange;
    window.submitEditAccountRoleForm = submitEditAccountRoleForm;
