// ==========================================
// APPLICATION ENTRY POINT & NAVIGATION
// ==========================================
    function checkPinLock() {
      if (AppState.settings.pinEnabled && sessionStorage.getItem('isPinUnlocked') !== 'true') {
        document.getElementById('pinLockScreen').classList.remove('hidden');
      } else {
        document.getElementById('pinLockScreen').classList.add('hidden');
      }
    }
    function verifyPinCode() {
      const val = document.getElementById('inputPinCode').value.trim();
      if (val === AppState.settings.pinValue) {
        sessionStorage.setItem('isPinUnlocked', 'true');
        document.getElementById('pinLockScreen').classList.add('hidden');
        showToast('Mở khóa thành công!', '🔓');
      } else {
        document.getElementById('pinErrorMsg').classList.remove('hidden');
      }
    }
    let currentActiveTab = 'schedule';
    let currentViewMode = 'tabs';
    function setViewMode(mode) {
      currentViewMode = mode;
      const btnTabs = document.getElementById('btnViewTabs');
      const btnAll = document.getElementById('btnViewAll');
      if (mode === 'all') {
        btnAll.className = 'px-3 py-1 text-xs font-bold rounded-lg transition-all bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs cursor-pointer whitespace-nowrap';
        btnTabs.className = 'px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-all cursor-pointer whitespace-nowrap';
        syncActiveTabIndicator(false);
        ['stock', 'catalog', 'schedule', 'roster', 'wos', 'agent'].forEach(id => {
          const el = document.getElementById('content-' + id);
          if (el) { el.classList.remove('hidden'); el.style.display = 'block'; }
        });
        renderAll();
        showToast('Đang hiển thị toàn bộ trên một màn hình cuộn dọc!', '📜');
      } else {
        btnTabs.className = 'px-3 py-1 text-xs font-bold rounded-lg transition-all bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs cursor-pointer whitespace-nowrap';
        btnAll.className = 'px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-all cursor-pointer whitespace-nowrap';
        switchTab(currentActiveTab);
      }
    }
    window.setViewMode = setViewMode;

    const TAB_ORDER = ['stock', 'catalog', 'schedule', 'roster', 'wos', 'agent'];
    let _activeTabAnim = null;

    function syncActiveTabIndicator(animate = true) {
      const group = document.getElementById('tabButtonGroup');
      const pill = document.getElementById('navTabPill');
      const ink = document.getElementById('navTabInk');
      const activeBtn = document.getElementById('tab-' + currentActiveTab);
      if (!group || !pill || !ink || !activeBtn || currentViewMode === 'all') {
        if (pill) pill.style.opacity = '0';
        if (ink) ink.style.opacity = '0';
        return;
      }
      if (activeBtn.offsetParent === null || activeBtn.offsetWidth === 0) {
        pill.style.opacity = '0';
        ink.style.opacity = '0';
        return;
      }
      if (!animate) {
        pill.classList.add('no-anim');
        ink.classList.add('no-anim');
      }
      const x = activeBtn.offsetLeft;
      const w = activeBtn.offsetWidth;
      const inkInset = Math.min(10, Math.round(w * 0.08));
      pill.style.width = `${w}px`;
      pill.style.transform = `translate3d(${x}px, 0, 0)`;
      pill.style.opacity = '1';

      ink.style.width = `${Math.max(16, w - inkInset * 2)}px`;
      ink.style.transform = `translate3d(${x + inkInset}px, 0, 0)`;
      ink.style.opacity = '1';

      if (!animate) {
        // Force reflow before restoring smooth transition
        void pill.offsetWidth;
        pill.classList.remove('no-anim');
        ink.classList.remove('no-anim');
      }
    }
    window.syncActiveTabIndicator = syncActiveTabIndicator;

    function switchTab(tabId) {
      const prevTab = currentActiveTab;
      if (prevTab === 'roster' && tabId !== 'roster' && typeof exitRosterEditModeIfActive === 'function') {
        exitRosterEditModeIfActive();
      }
      const prevIdx = TAB_ORDER.indexOf(prevTab);
      const nextIdx = TAB_ORDER.indexOf(tabId);
      const direction = (prevIdx !== -1 && nextIdx !== -1 && prevTab !== tabId)
        ? (nextIdx > prevIdx ? 1 : -1)
        : 0;

      currentActiveTab = tabId;
      if (tabId === 'schedule') {
        // Mỗi khi người dùng bấm vào tab Kế Hoạch Cắt, luôn đưa về Tuần Hiện Tại & chọn Hôm Nay
        if (typeof getScheduleWeekInfo === 'function') {
          const weekInfo = getScheduleWeekInfo(0);
          AppState.weekOffset = 0;
          AppState.selectedDayIndex = weekInfo.todayIndex;
        }
      }
      if (currentViewMode === 'all') {
        if (tabId === 'schedule' && AppState.currentUser && typeof renderScheduleGrid === 'function') {
          renderScheduleGrid();
        } else if (tabId === 'roster' && AppState.currentUser && typeof renderRoster === 'function') {
          renderRoster();
        }
        syncActiveTabIndicator(false);
        const targetEl = document.getElementById('content-' + tabId);
        if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      TAB_ORDER.forEach(t => {
        const btn = document.getElementById('tab-' + t);
        const content = document.getElementById('content-' + t);
        if (btn) {
          const isAdminTab = t !== 'schedule' && t !== 'stock' && t !== 'roster';
          const prefix = isAdminTab ? 'admin-only ' : '';
          if (t === tabId) {
            btn.className = prefix + 'tab-btn is-active relative z-10 py-2.5 px-3.5 text-xs sm:text-sm font-bold text-blue-700 dark:text-sky-300 flex items-center gap-2 cursor-pointer rounded-xl whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50';
          } else {
            btn.className = prefix + 'tab-btn relative z-10 py-2.5 px-3.5 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-2 cursor-pointer rounded-xl whitespace-nowrap hover:bg-slate-100/60 dark:hover:bg-slate-800/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50';
          }
        }
        if (content) {
          if (t === tabId) {
            content.classList.remove('hidden');
            content.style.display = 'block';
          } else {
            content.classList.add('hidden');
            content.style.display = 'none';
          }
        }
      });

      renderTabContent(tabId);
      syncActiveTabIndicator(direction !== 0);

      // Chuyển cảnh nội dung theo hướng không gian (trái <-> phải), hủy mượt nếu bấm liên tiếp
      const nextContent = document.getElementById('content-' + tabId);
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (nextContent && direction !== 0 && typeof nextContent.animate === 'function') {
        if (_activeTabAnim) {
          try { _activeTabAnim.cancel(); } catch (e) {}
        }
        const offsetPx = reduceMotion ? 0 : direction * 12;
        _activeTabAnim = nextContent.animate(
          [
            { opacity: 0, transform: `translate3d(${offsetPx}px, 0, 0)` },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          {
            duration: reduceMotion ? 90 : 200,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'none'
          }
        );
      }
    }
    window.switchTab = switchTab;

    // Tự động căn lại vạch trượt tab khi đổi kích thước màn hình hoặc đăng nhập/đăng xuất (ẩn/hiện tab Admin)
    window.addEventListener('DOMContentLoaded', () => {
      const group = document.getElementById('tabButtonGroup');
      if (group && typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => syncActiveTabIndicator(false));
        ro.observe(group);
        TAB_ORDER.forEach(t => {
          const b = document.getElementById('tab-' + t);
          if (b) ro.observe(b);
        });
      }
      window.addEventListener('resize', () => syncActiveTabIndicator(false));
    });
    function openModal(id) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('hidden');
        el.style.display = 'flex';
      } else {
        console.warn('openModal: Khong tim thay element modal voi id:', id);
      }
    }
    function closeModal(id) {
      if (id === 'modalLogin' && (!AppState || !AppState.currentUser)) return;
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('hidden');
        el.style.display = 'none';
      }
    }
    window.openModal = openModal; window.closeModal = closeModal;

    function renderTabContent(tabId) {
      if (!AppState || !AppState.currentUser) return;
      if (tabId === 'stock') {
        try { renderCableDropdowns(); } catch (e) { console.error('Lỗi renderCableDropdowns:', e); }
        try { renderStock(); } catch (e) { console.error('Lỗi renderStock:', e); }
      } else if (tabId === 'catalog') {
        try { renderCableDropdowns(); } catch (e) { console.error('Lỗi renderCableDropdowns:', e); }
        try { renderCatalog(); } catch (e) { console.error('Lỗi renderCatalog:', e); }
      } else if (tabId === 'schedule') {
        try { renderScheduleGrid(); } catch (e) { console.error('Lỗi renderScheduleGrid:', e); }
      } else if (tabId === 'roster') {
        try { if (typeof renderRoster === 'function') renderRoster(); } catch (e) { console.error('Lỗi renderRoster:', e); }
      } else if (tabId === 'wos') {
        try { renderCableDropdowns(); } catch (e) { console.error('Lỗi renderCableDropdowns:', e); }
        try { renderWOTable(); } catch (e) { console.error('Lỗi renderWOTable:', e); }
      } else if (tabId === 'agent') {
        try { if (typeof renderFactoryRules === 'function') renderFactoryRules(); } catch (e) {}
        try { if (typeof renderAiChat === 'function') renderAiChat(); } catch (e) {}
      }
    }

    function renderAll() {
      if (!AppState || !AppState.currentUser) return;
      try { updateKPIs(); } catch (e) { console.error('Lỗi updateKPIs:', e); }
      const badgeRoster = document.getElementById('badgeRosterCount');
      if (badgeRoster) {
        const count = Array.isArray(AppState.staffList) && AppState.staffList.length
          ? AppState.staffList.length
          : (Array.isArray(window.DEFAULT_STAFF_LIST) ? window.DEFAULT_STAFF_LIST.length : 0);
        badgeRoster.textContent = `${count} NV`;
      }
      if (currentViewMode === 'all') {
        try { renderCableDropdowns(); } catch (e) { console.error('Lỗi renderCableDropdowns:', e); }
        try { renderStock(); } catch (e) { console.error('Lỗi renderStock:', e); }
        try { renderCatalog(); } catch (e) { console.error('Lỗi renderCatalog:', e); }
        try { renderScheduleGrid(); } catch (e) { console.error('Lỗi renderScheduleGrid:', e); }
        try { renderWOTable(); } catch (e) { console.error('Lỗi renderWOTable:', e); }
        try { if (typeof renderRoster === 'function') renderRoster(); } catch (e) { console.error('Lỗi renderRoster:', e); }
        try { if (typeof renderFactoryRules === 'function') renderFactoryRules(); } catch (e) {}
        try { if (typeof renderAiChat === 'function') renderAiChat(); } catch (e) {}
      } else {
        renderTabContent(currentActiveTab);
      }
    }

    function renderStock() {
      if (typeof syncStockMaterialLabels === 'function') syncStockMaterialLabels();
      const quickDate = document.getElementById('quickReceiveDate');
      if (quickDate && !quickDate.value && typeof getLocalNowDateTimeISO === 'function') {
        quickDate.value = getLocalNowDateTimeISO();
      }
      const quickRec = document.getElementById('quickReceiveReceiver');
      if (quickRec && !quickRec.value && typeof getDefaultReceiverName === 'function') {
        quickRec.value = getDefaultReceiverName();
      }
      if (typeof renderStockCompareTable === 'function') renderStockCompareTable();
      if (typeof renderDailyReceiveList === 'function') renderDailyReceiveList();
      if (typeof renderWoBomListTable === 'function') renderWoBomListTable();
      if (typeof renderWoBomPickerOptions === 'function') renderWoBomPickerOptions();
    }
    function renderCatalog() {
      const tbody = document.getElementById('cableCatalogBody');
      if (!tbody) return;
      tbody.innerHTML = '';
      AppState.cableCatalog.forEach(c => {
        const totalMeters = AppState.stock.filter(s => (s.materialType || 'cable') === 'cable' && s.cableCode === c.code).reduce((sum, s) => sum + Number(s.totalMeters || 0), 0);
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition-colors';
        tr.innerHTML = `
          <td class="px-4 py-3 font-mono font-bold text-blue-700">${c.code}</td>
          <td class="px-4 py-3 font-medium text-slate-800">${c.name}</td>
          <td class="px-4 py-3 text-center"><span class="px-2 py-0.5 rounded-full bg-slate-100 font-mono font-bold text-slate-700">${c.fibers}F</span></td>
          <td class="px-4 py-3 text-slate-600">${c.standard || '-'}</td>
          <td class="px-4 py-3 text-slate-600"><span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]">${c.jacket || 'LSZH'}</span></td>
          <td class="px-4 py-3 text-right font-mono font-bold text-slate-800">${totalMeters.toLocaleString()} m</td>
          <td class="px-4 py-3 text-right space-x-1">
            <button type="button" onclick="editCableType('${c.id}')" class="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors cursor-pointer" title="Sửa">✏️</button>
            <button type="button" onclick="deleteCableType('${c.id}')" class="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer" title="Xóa">🗑️</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }
    // ==========================================
    // ĐỊNH MỨC NĂNG SUẤT & QUẢN LÝ MÁY CẮT
    // ==========================================


    // ==========================================
    // CHẾ ĐỘ MỞ RỘNG GIAO DIỆN (FULL-WIDTH FLUID UI)
    // ==========================================
    function isWideUi() {
      // Mặc định mở rộng giao diện nếu chưa từng chọn thu gọn
      return localStorage.getItem('cutting_ui_wide') !== 'boxed';
    }

    function applyWideUi(isWide) {
      const headerContainer = document.getElementById('headerContainer');
      const navContainer = document.getElementById('navContainer');
      const mainContainer = document.getElementById('mainContainer');
      const icon = document.getElementById('iconWideUi');
      const label = document.getElementById('labelWideUi');
      const btn = document.getElementById('btnToggleWideUi');

      const elements = [headerContainer, navContainer, mainContainer];
      elements.forEach(el => {
        if (!el) return;
        if (isWide) {
          el.classList.remove('max-w-7xl', 'mx-auto');
          el.classList.add('w-full');
        } else {
          el.classList.remove('w-full');
          el.classList.add('max-w-7xl', 'mx-auto');
        }
      });

      if (btn) {
        if (isWide) {
          if (icon) icon.textContent = '🗗';
          if (label) label.textContent = 'Thu Gọn';
          btn.className = 'px-2.5 py-1 text-xs font-bold rounded-xl transition-all border border-blue-300 dark:border-blue-700 bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 hover:bg-blue-200 cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap';
          btn.title = 'Thu gọn giao diện về khung tiêu chuẩn (1280px)';
        } else {
          if (icon) icon.textContent = '↔️';
          if (label) label.textContent = 'Mở Rộng UI';
          btn.className = 'px-2.5 py-1 text-xs font-bold rounded-xl transition-all border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap';
          btn.title = 'Mở rộng giao diện tràn toàn màn hình (100% Full Width)';
        }
      }
    }

    function toggleWideUi() {
      const next = !isWideUi();
      localStorage.setItem('cutting_ui_wide', next ? 'wide' : 'boxed');
      applyWideUi(next);
      if (typeof showToast === 'function') {
        showToast(next ? 'Đã bật chế độ Mở Rộng UI toàn màn hình!' : 'Đã chuyển về khung tiêu chuẩn 1280px!', next ? '↔️' : '🗗');
      }
    }
    window.isWideUi = isWideUi;
    window.applyWideUi = applyWideUi;
    window.toggleWideUi = toggleWideUi;

    window.addEventListener('DOMContentLoaded', () => {
      initTheme();
      applyWideUi(isWideUi());
      updateUndoUI();
      loadState();
      // Đảm bảo khi khởi động hoặc làm mới trang luôn mặc định chọn Hôm Nay (Tuần hiện tại)
      if (typeof getScheduleWeekInfo === 'function') {
        const weekInfo = getScheduleWeekInfo(0);
        AppState.weekOffset = 0;
        AppState.selectedDayIndex = weekInfo.todayIndex;
      }
      initUserAuth();
      initF1Datalist();
      renderAll();
      switchTab('schedule');
      if (!firestoreDb) {
        updateWorkshopSettingsEffects(pickSharedSettings(AppState.settings), true);
      }
    });
