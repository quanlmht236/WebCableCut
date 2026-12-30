// ==========================================
// INVENTORY (STOCK), CABLE CATALOG & BOM ENGINE
// ==========================================
    let currentStockMaterial = 'cable'; // 'cable' | 'fanout'

    function getStockItemType(item) {
      return item && item.materialType === 'fanout' ? 'fanout' : 'cable';
    }

    function getCurrentStockMaterial() {
      return currentStockMaterial === 'fanout' ? 'fanout' : 'cable';
    }

    function getKnownMaterialCodes(type = getCurrentStockMaterial()) {
      const targetType = type === 'fanout' ? 'fanout' : 'cable';
      if (targetType === 'fanout') {
        const codes = new Set();
        (AppState.stock || []).forEach(s => {
          if (getStockItemType(s) === 'fanout' && s.cableCode) codes.add(String(s.cableCode).trim());
        });
        (AppState.stockWoBomList || []).forEach(b => {
          if (getStockItemType(b) === 'fanout' && b.cableCode) codes.add(String(b.cableCode).trim());
        });
        return Array.from(codes)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
          .map(code => ({ code, name: '' }));
      }

      const map = new Map();
      (AppState.cableCatalog || []).forEach(c => {
        const code = String(c?.code || '').trim();
        if (code && !map.has(code.toLowerCase())) {
          map.set(code.toLowerCase(), { code, name: c.name || '' });
        }
      });
      (AppState.stock || []).forEach(s => {
        if (getStockItemType(s) === 'cable' && s.cableCode) {
          const code = String(s.cableCode).trim();
          if (code && !map.has(code.toLowerCase())) map.set(code.toLowerCase(), { code, name: '' });
        }
      });
      (AppState.stockWoBomList || []).forEach(b => {
        if (getStockItemType(b) === 'cable' && b.cableCode) {
          const code = String(b.cableCode).trim();
          if (code && !map.has(code.toLowerCase())) map.set(code.toLowerCase(), { code, name: '' });
        }
      });
      return Array.from(map.values());
    }

    function syncStockMaterialLabels() {
      const isFanout = getCurrentStockMaterial() === 'fanout';
      const stockAll = Array.isArray(AppState.stock) ? AppState.stock : [];
      const cableCount = stockAll.filter(s => getStockItemType(s) === 'cable').length;
      const fanoutCount = stockAll.filter(s => getStockItemType(s) === 'fanout').length;

      const btnCable = document.getElementById('btnStockMatCable');
      const btnFanout = document.getElementById('btnStockMatFanout');
      const badgeCable = document.getElementById('badgeMatCableCount');
      const badgeFanout = document.getElementById('badgeMatFanoutCount');

      if (badgeCable) {
        badgeCable.textContent = cableCount;
        badgeCable.className = !isFanout
          ? 'px-1.5 py-0.2 rounded-full bg-white/25 text-[10px] font-mono'
          : 'px-1.5 py-0.2 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px] font-mono';
      }
      if (badgeFanout) {
        badgeFanout.textContent = fanoutCount;
        badgeFanout.className = isFanout
          ? 'px-1.5 py-0.2 rounded-full bg-white/25 text-[10px] font-mono'
          : 'px-1.5 py-0.2 rounded-full bg-slate-200/80 dark:bg-slate-700 text-[10px] font-mono';
      }

      const idleTabCls = 'px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer transition-colors flex items-center gap-1.5';
      if (btnCable) btnCable.className = !isFanout
        ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-xs cursor-pointer transition-colors flex items-center gap-1.5'
        : idleTabCls;
      if (btnFanout) btnFanout.className = isFanout
        ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-600 text-white shadow-xs cursor-pointer transition-colors flex items-center gap-1.5'
        : idleTabCls;

      const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setText('btnOpenAddStockLabel', isFanout ? '+ Nhận Fanout (Chi Tiết)' : '+ Nhận Cáp (Chi Tiết)');
      const btnOpenAdd = document.getElementById('btnOpenAddStock');
      if (btnOpenAdd) {
        btnOpenAdd.className = isFanout
          ? 'px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5'
          : 'px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5';
      }
      setText('labelFilterStockCode', isFanout ? 'Xem theo mã Fanout:' : 'Xem theo loại cáp:');
      setText('stockFilterHelperText', isFanout
        ? 'Fanout nhận hằng ngày tự cộng dồn so với Tổng BOM List WO'
        : 'Cáp nhận hằng ngày tự cộng dồn so với Tổng BOM List WO');
      setText('kpiTotalReceivedTitle', isFanout ? 'Tổng Fanout đã nhận' : 'Tổng cáp đã nhận');
      setText('stockCompareTitle', isFanout
        ? '📊 Đối Chiếu Theo Mã Fanout (Đã Nhận vs Tổng BOM)'
        : '📊 Đối Chiếu Theo Mã Cáp (Đã Nhận vs Tổng BOM)');
      setText('thCompareCode', isFanout ? 'Mã Fanout' : 'Mã Cáp');
      setText('thCompareProgress', isFanout ? 'Tiến Độ Nhận Fanout' : 'Tiến Độ Nhận Cáp');
      setText('dailyReceiveTitle', isFanout ? '🔌 Phần 1: Nhận Fanout Hằng Ngày' : '🚚 Phần 1: Nhận Cáp Hằng Ngày');
      setText('dailyReceiveSub', isFanout
        ? 'Ghi nhận từng đợt Fanout giao về xưởng mỗi ngày'
        : 'Ghi nhận từng đợt cáp giao về xưởng mỗi ngày');
      setText('labelQuickReceiveCode', isFanout ? 'Mã Fanout (gõ mới / chọn) *' : 'Mã cáp (gõ tìm / chọn) *');
      setText('labelQuickReceiveDesc', isFanout ? 'Thông tin / Gợi ý Fanout' : 'Mô tả cáp (Desc)');
      setText('labelQuickReceivePhoto', isFanout ? 'Chụp / Chọn ảnh nhận Fanout' : 'Chụp / Chọn ảnh nhận cáp');
      setText('woBomSectionTitle', isFanout ? '📋 Phần 2: Tổng BOM Fanout (List WO)' : '📋 Phần 2: Tổng BOM Của List WO');
      setText('labelBomSelectCode', isFanout ? 'Mã Fanout *' : 'Mã cáp (tự lấy theo WO)');
      setText('labelBomManualCode', isFanout ? 'Mã Fanout *' : 'Mã cáp *');
      setText('thWoBomCode', isFanout ? 'Mã Fanout' : 'Mã Cáp');

      const quickInput = document.getElementById('quickReceiveCable');
      if (quickInput) quickInput.placeholder = isFanout ? 'Gõ mã Fanout mới hoặc chọn...' : 'Gõ tìm hoặc bấm chọn mã cáp...';
      const bomSelInput = document.getElementById('bomSelectCable');
      if (bomSelInput) bomSelInput.placeholder = isFanout ? 'Gõ hoặc chọn mã Fanout...' : 'Chọn hoặc gõ mã...';
      const bomManInput = document.getElementById('bomManualCable');
      if (bomManInput) bomManInput.placeholder = isFanout ? 'Gõ hoặc chọn mã Fanout...' : 'Gõ hoặc chọn mã...';

      const btnQuick = document.getElementById('btnQuickReceiveSubmit');
      if (btnQuick) {
        btnQuick.textContent = isFanout ? '+ Ghi Nhận Fanout' : '+ Ghi Nhận Cáp';
        btnQuick.className = isFanout
          ? 'w-full min-h-[42px] sm:min-h-[36px] py-2 sm:py-1.5 px-3 bg-violet-600 hover:bg-violet-700 active:scale-95 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer'
          : 'w-full min-h-[42px] sm:min-h-[36px] py-2 sm:py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer';
      }
      const badgeDaily = document.getElementById('badgeDailyReceiveCount');
      if (badgeDaily) {
        badgeDaily.className = isFanout
          ? 'px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 text-[11px] font-bold'
          : 'px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold';
      }
      if (typeof syncStockTrashBadge === 'function') syncStockTrashBadge();
    }

    function setStockMaterialMode(mode) {
      currentStockMaterial = mode === 'fanout' ? 'fanout' : 'cable';
      if (typeof cancelEditWoBom === 'function') cancelEditWoBom(true);
      const filterEl = document.getElementById('filterStockCableType');
      if (filterEl) filterEl.value = 'ALL';
      const quickCableEl = document.getElementById('quickReceiveCable');
      if (quickCableEl) quickCableEl.value = '';
      const bomSelCable = document.getElementById('bomSelectCable');
      if (bomSelCable) bomSelCable.value = '';
      const bomManCable = document.getElementById('bomManualCable');
      if (bomManCable) bomManCable.value = '';
      syncStockMaterialLabels();
      if (typeof updateCableDescPreview === 'function') updateCableDescPreview('quickReceiveCable', 'quickReceiveCableDesc');
      if (typeof syncCableClearBtn === 'function') syncCableClearBtn('quick');
      if (typeof closeAllCableCombos === 'function') closeAllCableCombos();
      if (typeof renderCableDropdowns === 'function') renderCableDropdowns();
      renderStock();
      if (typeof updateKPIs === 'function') updateKPIs();
    }

    function onModalStockMaterialChange() {
      const matType = document.getElementById('inputStockMaterialType')?.value === 'fanout' ? 'fanout' : 'cable';
      const isFanout = matType === 'fanout';
      const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setText('labelModalStockCode', isFanout ? 'Mã Fanout (gõ mới hoặc chọn) *' : 'Mã Cáp Thô (gõ tìm hoặc chọn) *');
      setText('labelModalStockDesc', isFanout ? 'Thông tin / Gợi ý Fanout' : 'Mô tả cáp (Desc)');
      setText('labelModalStockReceiver', isFanout ? 'Người Nhận Fanout *' : 'Người Nhận Cáp *');
      const codeInput = document.getElementById('inputStockCableCodeSelect');
      if (codeInput) codeInput.placeholder = isFanout ? 'Gõ mã Fanout mới hoặc chọn...' : 'Gõ tìm hoặc bấm chọn mã cáp...';
      const saveBtn = document.getElementById('btnSaveStockModal');
      if (saveBtn) {
        saveBtn.textContent = isFanout ? 'Lưu Đợt Fanout' : 'Lưu Lô Cáp';
        saveBtn.className = isFanout
          ? 'px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer'
          : 'px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer';
      }
      const editId = document.getElementById('editStockId')?.value || '';
      if (!editId) {
        setText('modalStockTitle', isFanout ? 'Ghi Nhận Fanout Mới' : 'Ghi Nhận Cáp Mới');
      }
      if (typeof updateCableDescPreview === 'function') {
        updateCableDescPreview('inputStockCableCodeSelect', 'modalStockCableDesc');
      }
    }

    function getDefaultReceiverName() {
      const u = typeof AppState !== 'undefined' ? AppState.currentUser : null;
      return (u?.name || u?.username || '').trim();
    }

    function canModifyStockItem(item) {
      const u = typeof AppState !== 'undefined' ? AppState.currentUser : null;
      if (!u) return false;
      if (u.role === 'admin') return true;
      if (!item || !item.createdBy) return false;
      return String(item.createdBy).trim().toLowerCase() === String(u.username || '').trim().toLowerCase();
    }

    function openAddStockModal() {
      const matType = getCurrentStockMaterial();
      const isFanout = matType === 'fanout';
      document.getElementById('editStockId').value = '';
      const matEl = document.getElementById('inputStockMaterialType');
      if (matEl) matEl.value = matType;
      document.getElementById('modalStockTitle').textContent = isFanout ? 'Ghi Nhận Fanout Mới' : 'Ghi Nhận Cáp Mới';
      const codeEl = document.getElementById('inputStockCableCodeSelect');
      const currentFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
      if (codeEl) codeEl.value = currentFilter !== 'ALL' ? currentFilter : '';
      onModalStockMaterialChange();
      if (typeof syncCableClearBtn === 'function') syncCableClearBtn('modal');
      document.getElementById('inputStockMeters').value = '';
      if (typeof setStockReceiveUnit === 'function') setStockReceiveUnit('modal', 'm');
      document.getElementById('inputStockDate').value = typeof getLocalNowDateTimeISO === 'function' ? getLocalNowDateTimeISO() : '';
      const recEl = document.getElementById('inputStockReceiver');
      if (recEl) recEl.value = getDefaultReceiverName();
      document.getElementById('inputStockNote').value = '';
      document.getElementById('btnDeleteStockInModal')?.classList.add('hidden');
      if (typeof resetModalStockPhotoState === 'function') resetModalStockPhotoState(null);
      openModal('modalAddStock');
      setTimeout(() => codeEl?.focus(), 100);
    }
    async function editStock(id) {
      const s = AppState.stock.find(item => item.id === id); if (!s) return;
      if (!canModifyStockItem(s)) {
        showToast('Chỉ tài khoản tạo phiếu này hoặc Admin mới có quyền sửa!', '🔒');
        return;
      }
      const matType = getStockItemType(s);
      document.getElementById('editStockId').value = s.id;
      const matEl = document.getElementById('inputStockMaterialType');
      if (matEl) matEl.value = matType;
      document.getElementById('modalStockTitle').textContent = `Điều Chỉnh Đợt Nhận ${matType === 'fanout' ? 'Fanout' : 'Cáp'} (${s.cableCode})`;
      document.getElementById('inputStockCableCodeSelect').value = s.cableCode || '';
      onModalStockMaterialChange();
      if (typeof syncCableClearBtn === 'function') syncCableClearBtn('modal');
      if (s.inputUnit === 'ft' && Number(s.inputQty) > 0) {
        document.getElementById('inputStockMeters').value = s.inputQty;
        if (typeof setStockReceiveUnit === 'function') setStockReceiveUnit('modal', 'ft');
      } else {
        document.getElementById('inputStockMeters').value = s.totalMeters;
        if (typeof setStockReceiveUnit === 'function') setStockReceiveUnit('modal', 'm');
      }
      document.getElementById('inputStockDate').value = s.receivedAt || (s.date ? `${s.date}T08:00` : (typeof getLocalNowDateTimeISO === 'function' ? getLocalNowDateTimeISO() : ''));
      const recEl = document.getElementById('inputStockReceiver');
      if (recEl) recEl.value = s.receiver || getDefaultReceiverName();
      document.getElementById('inputStockNote').value = s.note || '';
      const delBtn = document.getElementById('btnDeleteStockInModal');
      if (delBtn) delBtn.classList.toggle('hidden', !canModifyStockItem(s));
      if (typeof resetModalStockPhotoState === 'function') resetModalStockPhotoState(s);
      openModal('modalAddStock');
      if (s.hasPhoto || s.photoUrl) {
        const dataUrl = s.photoUrl || (typeof loadStockPhoto === 'function' ? await loadStockPhoto(s.id) : null);
        if (dataUrl && document.getElementById('editStockId')?.value === s.id) {
          const box = document.getElementById('modalStockPhotoPreviewBox');
          const img = document.getElementById('modalStockPhotoPreview');
          const meta = document.getElementById('modalStockPhotoMeta');
          if (img) img.src = dataUrl;
          if (meta) meta.textContent = s.photoUrl ? 'Ảnh Cloudinary' : 'Ảnh đã lưu';
          if (box) box.classList.remove('hidden');
        }
      }
    }
    const STOCK_TRASH_RETENTION_DAYS = 30;
    let _dailyReceiveViewMode = 'code'; // 'code' | 'date'
    let _dailyReceiveSearch = '';
    const _expandedStockGroups = new Set();
    let _currentVisibleStockGroupKeys = [];
    let _stockTrashFilter = 'ALL'; // 'ALL' | 'stock' | 'woBom'
    let _undoTrashIds = [];
    let _undoSnackbarTimer = null;

    function getActiveStockTrashEntries() {
      const list = Array.isArray(AppState.stockTrash) ? AppState.stockTrash : [];
      const maxAgeMs = STOCK_TRASH_RETENTION_DAYS * 86400000;
      const now = Date.now();
      return list.filter(entry => {
        if (!entry || !entry.data) return false;
        const ts = Date.parse(entry.deletedAt || '');
        if (!Number.isFinite(ts)) return true;
        return (now - ts) < maxAgeMs;
      });
    }

    function pruneExpiredStockTrash() {
      if (!Array.isArray(AppState.stockTrash) || AppState.stockTrash.length === 0) return false;
      const maxAgeMs = STOCK_TRASH_RETENTION_DAYS * 86400000;
      const now = Date.now();
      const kept = [];
      const expired = [];
      AppState.stockTrash.forEach(entry => {
        const ts = Date.parse(entry?.deletedAt || '');
        if (!entry || !entry.data || (Number.isFinite(ts) && (now - ts) >= maxAgeMs)) {
          expired.push(entry);
        } else {
          kept.push(entry);
        }
      });
      if (expired.length === 0) return false;
      expired.forEach(entry => {
        if (entry?.trashType === 'stock' && entry?.data?.id) {
          if (window._stockPhotoUploading) window._stockPhotoUploading.delete(entry.data.id);
          if (window._stockPhotoCache) delete window._stockPhotoCache[entry.data.id];
          if (entry.data.hasPhoto && typeof deleteStockPhoto === 'function') deleteStockPhoto(entry.data.id);
        }
      });
      AppState.stockTrash = kept;
      scheduleStockPersist(0);
      return true;
    }

    function syncStockTrashBadge() {
      const count = getActiveStockTrashEntries().length;
      const btn = document.getElementById('btnOpenStockTrash');
      const badge = document.getElementById('badgeStockTrashCount');
      if (badge) {
        badge.textContent = count;
        badge.className = count > 0
          ? 'px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-mono font-bold'
          : 'px-1.5 py-0.2 rounded-full bg-slate-200/90 dark:bg-slate-700 text-[10px] font-mono';
      }
      if (btn) {
        btn.className = count > 0
          ? 'px-3 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5'
          : 'px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5';
      }
    }

    function pushToStockTrash(entries) {
      if (!Array.isArray(AppState.stockTrash)) AppState.stockTrash = [];
      const nowIso = new Date().toISOString();
      const deletedBy = (AppState.currentUser?.username || '').trim();
      const deletedByName = (AppState.currentUser?.name || deletedBy || 'Hệ thống').trim();
      const createdIds = [];
      entries.forEach((raw, i) => {
        if (!raw || !raw.data) return;
        const trashId = 'tr_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 10000);
        AppState.stockTrash.unshift({
          id: trashId,
          trashType: raw.trashType === 'woBom' ? 'woBom' : 'stock',
          materialType: raw.materialType === 'fanout' ? 'fanout' : 'cable',
          deletedAt: nowIso,
          deletedBy,
          deletedByName,
          data: JSON.parse(JSON.stringify(raw.data))
        });
        createdIds.push(trashId);
      });
      return createdIds;
    }

    function hideUndoSnackbar() {
      const bar = document.getElementById('undoSnackbar');
      if (_undoSnackbarTimer) {
        clearTimeout(_undoSnackbarTimer);
        _undoSnackbarTimer = null;
      }
      if (bar) {
        bar.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
      }
    }

    function showUndoSnackbar(message, trashIds) {
      const ids = Array.isArray(trashIds) ? trashIds.filter(Boolean) : [];
      if (ids.length === 0) return;
      _undoTrashIds = ids;
      const bar = document.getElementById('undoSnackbar');
      const txt = document.getElementById('undoSnackbarText');
      if (!bar || !txt) return;
      txt.textContent = message;
      bar.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
      if (_undoSnackbarTimer) clearTimeout(_undoSnackbarTimer);
      _undoSnackbarTimer = setTimeout(() => {
        hideUndoSnackbar();
      }, 8000);
    }

    function triggerUndoLastTrash() {
      const ids = [..._undoTrashIds];
      hideUndoSnackbar();
      if (ids.length === 0) return;
      const restoredCount = restoreStockTrashEntries(ids);
      if (restoredCount > 0) {
        showToast(`Đã hoàn tác & khôi phục ${restoredCount} mục!`, '↩️');
      } else {
        showToast('Mục này đã được khôi phục hoặc dọn khỏi Thùng rác.', 'ℹ️');
      }
    }

    function canManageTrashEntry(entry) {
      const u = typeof AppState !== 'undefined' ? AppState.currentUser : null;
      if (!u) return false;
      if (u.role === 'admin') return true;
      const uname = String(u.username || '').trim().toLowerCase();
      if (entry?.deletedBy && String(entry.deletedBy).trim().toLowerCase() === uname) return true;
      if (entry?.data?.createdBy && String(entry.data.createdBy).trim().toLowerCase() === uname) return true;
      return false;
    }

    function formatTrashDateTimeVN(isoStr) {
      if (!isoStr) return '---';
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 16);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${dd}/${mm} ${hh}:${mi}`;
    }

    function formatShortStockDateTime(receivedAt, dateStr) {
      const dOnly = extractDateOnly(receivedAt || dateStr);
      const tOnly = extractTimeOnly(receivedAt || dateStr);
      const parts = dOnly ? dOnly.split('-') : [];
      const dm = parts.length === 3 ? `${parts[2]}/${parts[1]}` : '';
      if (dm && tOnly) return `${dm} ${tOnly}`;
      return dm || tOnly || '';
    }

    function restoreStockTrashEntries(trashIds) {
      const idSet = new Set(Array.isArray(trashIds) ? trashIds : [trashIds]);
      if (idSet.size === 0 || !Array.isArray(AppState.stockTrash)) return 0;
      if (!Array.isArray(AppState.stock)) AppState.stock = [];
      if (!Array.isArray(AppState.stockWoBomList)) AppState.stockWoBomList = [];

      const stockIds = new Set(AppState.stock.map(x => x?.id));
      const bomIds = new Set(AppState.stockWoBomList.map(x => x?.id));
      const remaining = [];
      let restored = 0;

      AppState.stockTrash.forEach(entry => {
        if (!idSet.has(entry?.id)) {
          remaining.push(entry);
          return;
        }
        const item = entry.data ? JSON.parse(JSON.stringify(entry.data)) : null;
        if (!item) return;
        if (entry.trashType === 'woBom') {
          if (!item.id) item.id = 'wb_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
          if (!bomIds.has(item.id)) {
            AppState.stockWoBomList.push(item);
            bomIds.add(item.id);
          }
          restored++;
        } else {
          if (!item.id) item.id = 'st_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
          if (!stockIds.has(item.id)) {
            AppState.stock.push(item);
            stockIds.add(item.id);
          }
          restored++;
        }
      });

      if (restored === 0) return 0;
      AppState.stockTrash = remaining;
      syncStockMaterialLabels();
      renderStockCompareTable();
      renderDailyReceiveList();
      renderWoBomListTable();
      if (typeof renderCableDropdowns === 'function') renderCableDropdowns();
      if (typeof updateKPIs === 'function') updateKPIs();
      const trashModal = document.getElementById('modalStockTrash');
      if (trashModal && !trashModal.classList.contains('hidden')) renderStockTrashList();
      scheduleStockPersist(0);
      return restored;
    }

    function restoreStockTrashItem(trashId) {
      const count = restoreStockTrashEntries([trashId]);
      if (count > 0) showToast('Đã khôi phục dữ liệu thành công!', '↩️');
    }

    function restoreAllStockTrash() {
      const entries = getActiveStockTrashEntries().filter(entry => {
        if (_stockTrashFilter === 'stock') return entry.trashType === 'stock';
        if (_stockTrashFilter === 'woBom') return entry.trashType === 'woBom';
        return true;
      });
      if (entries.length === 0) return;
      const count = restoreStockTrashEntries(entries.map(e => e.id));
      if (count > 0) showToast(`Đã khôi phục ${count} mục từ Thùng rác!`, '↩️');
    }

    async function permanentlyDeleteTrashItem(trashId) {
      const list = Array.isArray(AppState.stockTrash) ? AppState.stockTrash : [];
      const entry = list.find(x => x?.id === trashId);
      if (!entry) return;
      if (!canManageTrashEntry(entry)) {
        showToast('Chỉ người xóa, người tạo hoặc Admin mới xóa vĩnh viễn được!', '🔒');
        return;
      }
      const isWo = entry.trashType === 'woBom';
      const label = isWo ? `WO ${entry.data?.woNumber || ''}` : `${entry.data?.cableCode || ''} (+${Number(entry.data?.totalMeters || 0).toLocaleString()}m)`;
      const ok = await openConfirmDialog({
        title: `Xóa vĩnh viễn ${label}?`,
        subtitle: 'Hành động này không thể hoàn tác. Ảnh đính kèm cục bộ (nếu có) cũng sẽ bị xóa.',
        confirmText: '🗑️ Xóa Vĩnh Viễn',
        confirmIcon: '⚠️',
        confirmType: 'danger'
      });
      if (!ok) return;
      AppState.stockTrash = list.filter(x => x?.id !== trashId);
      if (entry.trashType === 'stock' && entry.data?.id) {
        if (window._stockPhotoUploading) window._stockPhotoUploading.delete(entry.data.id);
        if (window._stockPhotoCache) delete window._stockPhotoCache[entry.data.id];
        if (entry.data.hasPhoto && typeof deleteStockPhoto === 'function') deleteStockPhoto(entry.data.id);
      }
      syncStockTrashBadge();
      renderStockTrashList();
      scheduleStockPersist(0);
      showToast('Đã xóa vĩnh viễn khỏi Thùng rác.', '🗑️');
    }

    async function emptyStockTrash() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ Admin mới có quyền dọn sạch Thùng rác!', '🔒');
        return;
      }
      const list = Array.isArray(AppState.stockTrash) ? AppState.stockTrash : [];
      if (list.length === 0) return;
      const ok = await openConfirmDialog({
        title: `Dọn sạch ${list.length} mục trong Thùng rác?`,
        subtitle: 'Toàn bộ các mục đang lưu trong Thùng rác sẽ bị xóa vĩnh viễn và KHÔNG thể khôi phục.',
        confirmText: '🗑️ Dọn Sạch Vĩnh Viễn',
        confirmIcon: '⚠️',
        confirmType: 'danger'
      });
      if (!ok) return;
      list.forEach(entry => {
        if (entry?.trashType === 'stock' && entry?.data?.id) {
          if (window._stockPhotoUploading) window._stockPhotoUploading.delete(entry.data.id);
          if (window._stockPhotoCache) delete window._stockPhotoCache[entry.data.id];
          if (entry.data.hasPhoto && typeof deleteStockPhoto === 'function') deleteStockPhoto(entry.data.id);
        }
      });
      AppState.stockTrash = [];
      syncStockTrashBadge();
      renderStockTrashList();
      scheduleStockPersist(0);
      showToast('Đã dọn sạch Thùng rác!', '🗑️');
    }

    function openStockTrashModal() {
      pruneExpiredStockTrash();
      syncStockTrashBadge();
      setStockTrashFilter(_stockTrashFilter || 'ALL');
      openModal('modalStockTrash');
    }

    function setStockTrashFilter(filter) {
      _stockTrashFilter = (filter === 'stock' || filter === 'woBom') ? filter : 'ALL';
      const activeCls = 'px-3 py-1 rounded-xl font-bold bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 cursor-pointer transition-colors';
      const idleCls = 'px-3 py-1 rounded-xl font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors';
      const bAll = document.getElementById('btnTrashFilterALL');
      const bStk = document.getElementById('btnTrashFilterSTOCK');
      const bBom = document.getElementById('btnTrashFilterWOBOM');
      if (bAll) bAll.className = _stockTrashFilter === 'ALL' ? activeCls : idleCls;
      if (bStk) bStk.className = _stockTrashFilter === 'stock' ? activeCls : idleCls;
      if (bBom) bBom.className = _stockTrashFilter === 'woBom' ? activeCls : idleCls;
      renderStockTrashList();
    }

    function renderStockTrashList() {
      const container = document.getElementById('stockTrashList');
      const summaryEl = document.getElementById('stockTrashFooterSummary');
      const btnRestoreAll = document.getElementById('btnRestoreAllTrash');
      const btnEmpty = document.getElementById('btnEmptyStockTrash');
      if (!container) return;

      const allEntries = getActiveStockTrashEntries().sort((a, b) => String(b.deletedAt || '').localeCompare(String(a.deletedAt || '')));
      const filtered = allEntries.filter(entry => {
        if (_stockTrashFilter === 'stock') return entry.trashType === 'stock';
        if (_stockTrashFilter === 'woBom') return entry.trashType === 'woBom';
        return true;
      });

      const isAdmin = AppState.currentUser?.role === 'admin';
      if (summaryEl) summaryEl.textContent = `${filtered.length} / ${allEntries.length} mục đang lưu (giữ ${STOCK_TRASH_RETENTION_DAYS} ngày)`;
      if (btnRestoreAll) btnRestoreAll.classList.toggle('hidden', filtered.length === 0);
      if (btnEmpty) btnEmpty.classList.toggle('hidden', !isAdmin || allEntries.length === 0);

      if (filtered.length === 0) {
        container.innerHTML = `<div class="py-10 text-center text-xs text-slate-400">✨ Thùng rác đang trống. Không có dữ liệu nào bị xóa gần đây.</div>`;
        return;
      }

      const now = Date.now();
      container.innerHTML = filtered.map(entry => {
        const d = entry.data || {};
        const isWo = entry.trashType === 'woBom';
        const isFanout = entry.materialType === 'fanout';
        const delTs = Date.parse(entry.deletedAt || '');
        const daysLeft = Number.isFinite(delTs)
          ? Math.max(1, STOCK_TRASH_RETENTION_DAYS - Math.floor((now - delTs) / 86400000))
          : STOCK_TRASH_RETENTION_DAYS;
        const typeBadge = isWo
          ? `<span class="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-sky-300 font-bold text-[10px]">WO BOM${isFanout ? ' · Fanout' : ''}</span>`
          : (isFanout
              ? `<span class="px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300 font-bold text-[10px]">Nhận Fanout</span>`
              : `<span class="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">Nhận Cáp</span>`);
        const metersVal = isWo ? Number(d.meters || 0) : Number(d.totalMeters || 0);
        const ftBadge = d.inputUnit === 'ft' && Number(d.inputQty) > 0
          ? `<span class="px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700 font-mono text-[10px] font-bold">${Number(d.inputQty).toLocaleString()} ft</span>`
          : '';
        const photoTag = (!isWo && (d.hasPhoto || d.photoUrl))
          ? `<span class="text-[10px] font-semibold text-sky-600 dark:text-sky-400">📷 Có ảnh</span>`
          : '';
        const canPurge = canManageTrashEntry(entry);

        return `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 text-xs">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                ${typeBadge}
                ${isWo ? `<span class="font-mono font-bold text-slate-900 dark:text-white">WO ${escapeHtml(d.woNumber || '-')}</span>` : ''}
                <span class="font-mono font-bold text-slate-700 dark:text-slate-200">${escapeHtml(d.cableCode || '-')}</span>
                <span class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">${metersVal.toLocaleString()} m</span>
                ${ftBadge}
                ${photoTag}
              </div>
              <div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                <span>🗑️ Xóa bởi <b>${escapeHtml(entry.deletedByName || 'Hệ thống')}</b> lúc ${escapeHtml(formatTrashDateTimeVN(entry.deletedAt))}</span>
                <span class="text-amber-600 dark:text-amber-400 font-semibold">Còn ${daysLeft} ngày</span>
                ${d.note ? `<span class="truncate max-w-[200px]" title="${escapeHtml(d.note)}">• ${escapeHtml(d.note)}</span>` : ''}
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-trash-id="${escapeHtml(entry.id)}" onclick="restoreStockTrashItem(this.dataset.trashId)" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer transition-colors whitespace-nowrap">↩️ Khôi phục</button>
              ${canPurge ? `<button type="button" data-trash-id="${escapeHtml(entry.id)}" onclick="permanentlyDeleteTrashItem(this.dataset.trashId)" class="px-2 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold text-[11px] cursor-pointer transition-colors" title="Xóa vĩnh viễn">✕</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    function setDailyReceiveViewMode(mode) {
      _dailyReceiveViewMode = mode === 'date' ? 'date' : 'code';
      const activeCls = 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs cursor-pointer transition-colors';
      const idleCls = 'px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors';
      const bCode = document.getElementById('btnStockViewByCode');
      const bDate = document.getElementById('btnStockViewByDate');
      if (bCode) bCode.className = _dailyReceiveViewMode === 'code' ? activeCls : idleCls;
      if (bDate) bDate.className = _dailyReceiveViewMode === 'date' ? activeCls : idleCls;
      renderDailyReceiveList();
    }

    function onDailyReceiveSearchInput() {
      const inp = document.getElementById('inputSearchDailyReceive');
      _dailyReceiveSearch = (inp?.value || '').trim().toLowerCase();
      const clr = document.getElementById('btnClearDailyReceiveSearch');
      if (clr) clr.classList.toggle('hidden', !_dailyReceiveSearch);
      renderDailyReceiveList();
    }

    function clearDailyReceiveSearch() {
      const inp = document.getElementById('inputSearchDailyReceive');
      if (inp) inp.value = '';
      _dailyReceiveSearch = '';
      const clr = document.getElementById('btnClearDailyReceiveSearch');
      if (clr) clr.classList.add('hidden');
      renderDailyReceiveList();
    }

    function toggleStockGroup(groupKey) {
      if (!groupKey) return;
      if (_expandedStockGroups.has(groupKey)) _expandedStockGroups.delete(groupKey);
      else _expandedStockGroups.add(groupKey);
      renderDailyReceiveList();
    }

    function toggleAllStockGroups() {
      const keys = _currentVisibleStockGroupKeys || [];
      if (keys.length === 0) return;
      const hasAnyOpen = keys.some(k => _expandedStockGroups.has(k));
      if (hasAnyOpen) {
        keys.forEach(k => _expandedStockGroups.delete(k));
      } else {
        keys.forEach(k => _expandedStockGroups.add(k));
      }
      renderDailyReceiveList();
    }

    function focusStockCableGroup(code) {
      if (!code) return;
      const key = `code::${String(code).trim().toLowerCase()}`;
      _dailyReceiveViewMode = 'code';
      const activeCls = 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs cursor-pointer transition-colors';
      const idleCls = 'px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors';
      const bCode = document.getElementById('btnStockViewByCode');
      const bDate = document.getElementById('btnStockViewByDate');
      if (bCode) bCode.className = activeCls;
      if (bDate) bDate.className = idleCls;
      _expandedStockGroups.add(key);
      renderDailyReceiveList();
      setTimeout(() => {
        const safeKey = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(key) : key.replace(/"/g, '\\"');
        const el = document.querySelector(`[data-stock-group="${safeKey}"]`);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 30);
    }

    function deleteStockFromModal() {
      const id = document.getElementById('editStockId')?.value || '';
      if (!id) return;
      deleteStock(id);
    }

    async function deleteStock(id) {
      const s = AppState.stock.find(item => item.id === id);
      if (!s) return;
      if (!canModifyStockItem(s)) {
        showToast('Chỉ tài khoản tạo phiếu này hoặc Admin mới có quyền xóa!', '🔒');
        return;
      }
      const isFanout = getStockItemType(s) === 'fanout';
      const typeLabel = isFanout ? 'Fanout' : 'Lô Cáp';
      const ok = await openConfirmDialog({
        title: `Chuyển ${typeLabel} vào Thùng rác?`,
        subtitle: `Bạn vẫn có thể khôi phục lại đợt nhận ${isFanout ? 'Fanout' : 'cáp'} này trong ${STOCK_TRASH_RETENTION_DAYS} ngày (giữ nguyên ảnh đính kèm).`,
        itemHtml: `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="font-bold font-mono text-slate-800 dark:text-slate-100">${escapeHtml(s.lotId || '')} • Mã: ${escapeHtml(s.cableCode || '')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Chiều dài: ${Number(s.totalMeters || 0).toLocaleString()}m${s.inputUnit === 'ft' && Number(s.inputQty) > 0 ? ` (${Number(s.inputQty).toLocaleString()} ft)` : ''} • Nhập: ${s.date || '---'}</div>
          </div>
        `,
        confirmText: '🗑️ Chuyển vào Thùng rác',
        confirmIcon: isFanout ? '🔌' : '📦',
        confirmType: 'danger'
      });
      if (!ok) return;
      const trashIds = pushToStockTrash([{ trashType: 'stock', materialType: getStockItemType(s), data: s }]);
      AppState.stock = AppState.stock.filter(item => item.id !== id);
      if (document.getElementById('editStockId')?.value === id) {
        closeModal('modalAddStock');
      }
      syncStockMaterialLabels();
      renderStockCompareTable();
      renderDailyReceiveList();
      if (typeof updateKPIs === 'function') updateKPIs();
      scheduleStockPersist(0);
      showUndoSnackbar(`Đã chuyển ${s.cableCode} (+${Number(s.totalMeters || 0).toLocaleString()}m) vào Thùng rác`, trashIds);
    }
    function saveStockForm() {
      const id = document.getElementById('editStockId').value;
      const materialType = document.getElementById('inputStockMaterialType')?.value === 'fanout' ? 'fanout' : 'cable';
      const isFanout = materialType === 'fanout';
      const code = (document.getElementById('inputStockCableCodeSelect')?.value || '').trim();
      const unit = _stockReceiveUnits.modal || 'm';
      const rawQty = Number(document.getElementById('inputStockMeters').value);
      const rawDateTime = document.getElementById('inputStockDate').value || (typeof getLocalNowDateTimeISO === 'function' ? getLocalNowDateTimeISO() : '');
      const date = extractDateOnly(rawDateTime) || getLocalTodayISO();
      const receivedAt = rawDateTime.includes('T') ? rawDateTime : `${date}T${getLocalNowTimeHM()}`;
      const receiver = (document.getElementById('inputStockReceiver')?.value || '').trim() || getDefaultReceiverName();
      const note = document.getElementById('inputStockNote').value.trim();
      if (!code || !rawQty || rawQty <= 0 || !Number.isFinite(rawQty)) { alert(`Vui lòng chọn/nhập mã ${isFanout ? 'Fanout' : 'cáp'} và chiều dài (${unit}) hợp lệ!`); return; }
      const inputQty = normalizeWoBomInputQty(rawQty);
      const meters = convertWoBomToMeters(rawQty, unit);
      const dParts = date.split('-');
      const ddmm = dParts.length === 3 ? `${dParts[2]}${dParts[1]}` : '0000';
      const autoLot = `${isFanout ? 'FO' : 'NHAN'}-${ddmm}-${Math.floor(100 + Math.random() * 900)}`;
      const modalPhotoUrl = _modalStockPhotoDataUrl;
      const modalPhotoRemoved = _modalStockPhotoRemoved;
      const wasKnownCode = getKnownMaterialCodes(materialType).some(c => c.code.toLowerCase() === code.toLowerCase());
      let targetId = id;
      let lotForUpload = autoLot;
      let photoUploading = false;
      if (id) {
        const idx = AppState.stock.findIndex(s => s.id === id);
        if (idx >= 0) {
          if (!canModifyStockItem(AppState.stock[idx])) {
            showToast('Chỉ tài khoản tạo phiếu này hoặc Admin mới có quyền sửa!', '🔒');
            return;
          }
          const lot = AppState.stock[idx].lotId || autoLot;
          lotForUpload = lot;
          let hasPhoto = Boolean(AppState.stock[idx].hasPhoto || AppState.stock[idx].photoUrl);
          let photoUrl = AppState.stock[idx].photoUrl || '';
          let photoPublicId = AppState.stock[idx].photoPublicId || '';
          if (modalPhotoRemoved) {
            hasPhoto = false;
            photoUrl = '';
            photoPublicId = '';
            if (window._stockPhotoUploading) window._stockPhotoUploading.delete(id);
            if (window._stockPhotoCache) delete window._stockPhotoCache[id];
            if (typeof deleteStockPhoto === 'function') deleteStockPhoto(id);
          } else if (modalPhotoUrl) {
            hasPhoto = true;
            photoUrl = '';
            photoPublicId = '';
            photoUploading = true;
            window._stockPhotoCache = window._stockPhotoCache || {};
            window._stockPhotoCache[id] = modalPhotoUrl;
            window._stockPhotoUploading = window._stockPhotoUploading || new Set();
            window._stockPhotoUploading.add(id);
          }
          AppState.stock[idx] = { ...AppState.stock[idx], materialType, lotId: lot, cableCode: code, totalMeters: meters, inputQty, inputUnit: unit, date, receivedAt, receiver, note, hasPhoto, photoUrl, photoPublicId };
          showToast(`Đã cập nhật đợt nhận ${isFanout ? 'Fanout' : 'cáp'} ${code} (${meters.toLocaleString()}m${unit === 'ft' ? ` · ${inputQty.toLocaleString()} ft` : ''})${photoUploading ? ' (đang tải ảnh lên mây...)' : ''}`, '✓');
        }
      } else {
        targetId = 'st_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
        const hasPhoto = Boolean(modalPhotoUrl);
        if (hasPhoto) {
          photoUploading = true;
          window._stockPhotoCache = window._stockPhotoCache || {};
          window._stockPhotoCache[targetId] = modalPhotoUrl;
          window._stockPhotoUploading = window._stockPhotoUploading || new Set();
          window._stockPhotoUploading.add(targetId);
        }
        const createdBy = (AppState.currentUser?.username || '').trim();
        const createdByName = (AppState.currentUser?.name || createdBy).trim();
        AppState.stock.push({ id: targetId, materialType, lotId: autoLot, cableCode: code, totalMeters: meters, inputQty, inputUnit: unit, allocatedMeters: 0, date, receivedAt, receiver, createdBy, createdByName, note, hasPhoto, photoUrl: '', photoPublicId: '' });
        _lastJustAddedStockId = targetId;
        setTimeout(() => { if (_lastJustAddedStockId === targetId) _lastJustAddedStockId = null; }, 650);
        showToast(`Đã ghi nhận +${meters.toLocaleString()}m${unit === 'ft' ? ` (${inputQty.toLocaleString()} ft)` : ''} ${isFanout ? 'Fanout' : 'cáp'} ${code}${photoUploading ? ' (đang tải ảnh lên mây...)' : ''}`, '✓');
      }
      if (typeof resetModalStockPhotoState === 'function') resetModalStockPhotoState(null);
      closeModal('modalAddStock');
      syncStockMaterialLabels();
      renderStockCompareTable();
      renderDailyReceiveList();
      if (typeof updateKPIs === 'function') updateKPIs();
      if (!wasKnownCode && typeof renderCableDropdowns === 'function') renderCableDropdowns();
      scheduleStockPersist(0);
      if (photoUploading && modalPhotoUrl) {
        uploadStockPhotoInBackground(targetId, modalPhotoUrl, { date, cableCode: code, lotId: lotForUpload, materialType });
      }
    }
    function openAddCableTypeModal() {
      document.getElementById('editCableTypeId').value = '';
      document.getElementById('modalCableTypeTitle').textContent = 'Thêm Mã Cáp Mới';
      document.getElementById('inputCableCode').value = ''; document.getElementById('inputCableName').value = '';
      document.getElementById('inputCableFibers').value = '12'; document.getElementById('inputCableStandard').value = 'SM G657A1'; document.getElementById('inputCableJacket').value = 'LSZH';
      openModal('modalAddCableType');
    }
    function editCableType(id) {
      const c = AppState.cableCatalog.find(item => item.id === id); if (!c) return;
      document.getElementById('editCableTypeId').value = c.id; document.getElementById('modalCableTypeTitle').textContent = `Sửa Mã Cáp ${c.code}`;
      document.getElementById('inputCableCode').value = c.code; document.getElementById('inputCableName').value = c.name;
      document.getElementById('inputCableFibers').value = c.fibers; document.getElementById('inputCableStandard').value = c.standard || ''; document.getElementById('inputCableJacket').value = c.jacket || '';
      openModal('modalAddCableType');
    }
    async function deleteCableType(id) {
      const c = AppState.cableCatalog.find(item => item.id === id);
      if (!c) return;
      const ok = await openConfirmDialog({
        title: `Xóa Mã Cáp: ${c.code}`,
        subtitle: `Bạn có chắc muốn xóa mã cáp "${c.code}" khỏi danh mục chuẩn?`,
        itemHtml: `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(c.code)} - ${escapeHtml(c.name || '')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">${c.fibers} sợi • Chuẩn: ${c.standard || '---'} • Vỏ: ${c.jacket || '---'}</div>
          </div>
        `,
        confirmText: '🗑️ Xác Nhận Xóa Mã Cáp',
        confirmIcon: '🔌',
        confirmType: 'danger'
      });
      if (!ok) return;
      AppState.cableCatalog = AppState.cableCatalog.filter(item => item.id !== id);
      saveState();
      renderCatalog();
      showToast(`Đã xóa ${c.code}`, '🗑️');
    }
    function saveCableTypeForm() {
      const id = document.getElementById('editCableTypeId').value;
      const code = document.getElementById('inputCableCode').value.trim(); const name = document.getElementById('inputCableName').value.trim();
      const fibers = parseInt(document.getElementById('inputCableFibers').value, 10) || 12;
      const standard = document.getElementById('inputCableStandard').value.trim(); const jacket = document.getElementById('inputCableJacket').value.trim();
      if (!code || !name) { alert('Vui lòng nhập mã cáp và tên mô tả!'); return; }
      if (id) {
        const idx = AppState.cableCatalog.findIndex(item => item.id === id);
        if (idx >= 0) { AppState.cableCatalog[idx] = { ...AppState.cableCatalog[idx], code, name, fibers, standard, jacket }; showToast(`Đã cập nhật ${code}`, '✓'); }
      } else {
        if (AppState.cableCatalog.some(c => c.code.toUpperCase() === code.toUpperCase())) { alert('Mã cáp đã tồn tại!'); return; }
        AppState.cableCatalog.push({ id: 'cc_' + Date.now(), code, name, fibers, standard, jacket }); showToast(`Đã thêm ${code}`, '✓');
      }
      saveState(); closeModal('modalAddCableType');
    }
    function calcTotalMeters() {
      const len = Number(document.getElementById('inputWoLength').value) || 0;
      const qty = Number(document.getElementById('inputWoQty').value) || 0;
      const total = Math.round(len * qty * 10) / 10;
      document.getElementById('labelTotalMeters').textContent = `${total.toLocaleString()} m`;
    }

    function getF1SheetData() {
      try {
        const cached = localStorage.getItem('cached_plan_cable_data') || localStorage.getItem('cached_f1_data');
        if (cached) {
          const p = JSON.parse(cached);
          if (Array.isArray(p) && p.length >= 300) return p;
        }
      } catch (e) {}
      return DEFAULT_F1_DATA;
    }
    function initF1Datalist() {
      const data = AppState.f1SheetData || getF1SheetData(); AppState.f1SheetData = data;
      const datalist = document.getElementById('listF1Wos');
      if (datalist) datalist.innerHTML = data.map(item => `<option value="${item.wo}">${item.wo} | ${item.pn} | ${item.customer || ''} (SL: ${item.qty || 0})</option>`).join('');
      const badge = document.getElementById('f1StatusBadge'); if (badge) badge.textContent = `${data.length} WO khả dụng`;
    }
    function getFixedFamilyBomLength(pn) {
      const cleanPN = (pn || '').trim().toUpperCase();
      if (!/(?:^|-)961(?:32|41|44)(?:-|$)/i.test(cleanPN)) return null;
      const m = cleanPN.match(/(\d{3})$/);
      if (!m) return null;
      const baseMeters = parseInt(m[1], 10);
      if (!baseMeters || baseMeters <= 0) return null;
      return {
        baseMeters,
        length: Math.round(baseMeters * 1.02 * 100) / 100
      };
    }
    window.getFixedFamilyBomLength = getFixedFamilyBomLength;

    function getBomLookup(pn, desc) {
      const cleanPN = (pn || '').trim().toUpperCase();
      const bomMap = AppState.bomData || DEFAULT_BOM_DATA || {};
      const fixedRule = getFixedFamilyBomLength(cleanPN);
      if (cleanPN && bomMap[cleanPN]) {
        const entry = bomMap[cleanPN];
        const exactLen = fixedRule ? fixedRule.length : (Math.round(Number(entry.m) * 100) / 100);
        const exactSrc = fixedRule
          ? `BOM (${fixedRule.baseMeters}m × 1.02 = ${fixedRule.length}m)`
          : ('BOM Chính Xác (' + entry.q + ' ' + entry.u + ')');
        return {
          matched: true,
          source: exactSrc,
          length: exactLen,
          cableCode: entry.c,
          cableName: entry.n || ''
        };
      }
      // Tầng 2: Tìm theo họ P/N (2 cụm đầu, VD: 942-96120) để lấy đúng mã cáp thô trong BOM
      let familyCableCode = null;
      let familyCableName = '';
      if (cleanPN.includes('-')) {
        const parts = cleanPN.split('-');
        if (parts.length >= 2) {
          const prefix = parts[0] + '-' + parts[1] + '-';
          for (const k in bomMap) {
            if (k.startsWith(prefix)) {
              familyCableCode = bomMap[k].c;
              familyCableName = bomMap[k].n || '';
              break;
            }
          }
        }
      }
      // Nội suy chiều dài từ P/N
      let calcLen = 10;
      let lenSource = 'Mặc định 10m';
      // Quy tắc chuẩn xưởng: các mã họ 96132, 96141, 96144 -> lấy 3 số cuối * 1.02 = số mét BOM
      const matchF = cleanPN.match(/-F0*(\d+(\.\d+)?)$/i);
      const matchM = cleanPN.match(/-(?:10|11|12|M)0*(\d+(\.\d+)?)$/i);

      if (fixedRule) {
        calcLen = fixedRule.length;
        lenSource = `Công thức 96132/96141/96144 (${fixedRule.baseMeters}m × 1.02)`;
      } else if (matchF && matchF[1]) {
        const ftVal = parseFloat(matchF[1]);
        // Cộng ~1.8% bù hao hụt cắt theo chuẩn BOM thực tế
        calcLen = Math.round(ftVal * 0.3048 * 1.018 * 100) / 100;
        lenSource = `Nội suy từ ${ftVal}ft (+hao hụt)`;
      } else if (matchM && matchM[1]) {
        const mVal = parseFloat(matchM[1]);
        calcLen = Math.round(mVal * 1.02 * 100) / 100;
        lenSource = `Nội suy từ ${mVal}m (+hao hụt)`;
      }
      return {
        matched: false,
        source: familyCableCode ? `Họ BOM (${familyCableCode}) • ${lenSource}` : lenSource,
        length: calcLen,
        cableCode: familyCableCode || matchCableCodeFallback(desc, cleanPN),
        cableName: familyCableName
      };
    }

    function matchCableCodeFallback(desc, pn) {
      const text = ((desc || '') + ' ' + (pn || '')).toUpperCase();
      if (text.includes('1728F')) { const f = AppState.cableCatalog.find(c => c.code === '33-2150-16' || c.fibers === 1728); if (f) return f.code; }
      if (text.includes('576F')) { const f = AppState.cableCatalog.find(c => c.code === '33-2158-576-16' || c.fibers === 576); if (f) return f.code; }
      if (text.includes('288F') || text.includes('288')) { const f = AppState.cableCatalog.find(c => c.code === '33-2126-16' || c.fibers === 288 || c.code.includes('288')); if (f) return f.code; }
      if (text.includes('24F') || text.includes('OM4')) { const f = AppState.cableCatalog.find(c => c.fibers === 24 || c.code.includes('24')); if (f) return f.code; }
      if (text.includes('2F') || text.includes('ZIP')) { const f = AppState.cableCatalog.find(c => c.fibers === 2 || c.code.includes('2F')); if (f) return f.code; }
      return AppState.cableCatalog[0] ? AppState.cableCatalog[0].code : 'CABLE-12F-SM';
    }

    function matchCableCode(desc, pn) {
      return getBomLookup(pn, desc).cableCode;
    }

    function extractLengthFromPN(pn, desc) {
      return getBomLookup(pn, desc).length;
    }

    function onWoPnInput(pnVal) {
      const clean = (pnVal || '').trim();
      const badge = document.getElementById('bomMatchBadge');
      if (!clean) {
        if (badge) { badge.textContent = 'Tự động tra BOM'; badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold'; }
        return;
      }
      const info = getBomLookup(clean, '');
      if (info.cableCode) {
        ensureCableInCatalog(info.cableCode, info.cableName);
        renderCableDropdowns();
        document.getElementById('inputWoCableSelect').value = info.cableCode;
      }
      document.getElementById('inputWoLength').value = info.length;
      if (badge) {
        if (info.matched) {
          badge.textContent = `✓ Khớp BOM: ${info.length}m/cái • Cáp ${info.cableCode}`;
          badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300';
        } else {
          badge.textContent = `⚡ ${info.source}: ${info.length}m/cái`;
          badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold border border-amber-200';
        }
      }
      calcTotalMeters();
    }

    function ensureCableInCatalog(code, name) {
      if (!code) return;
      const exists = AppState.cableCatalog.some(c => c.code.toUpperCase() === code.toUpperCase());
      if (!exists) {
        const mFib = (name || '').match(/(\d+)F/i);
        const fibers = mFib ? parseInt(mFib[1], 10) : 12;
        AppState.cableCatalog.push({
          id: 'cc_bom_' + Date.now() + '_' + Math.random().toString(36).substr(2, 3),
          code: code,
          name: name || ('Cáp BOM ' + code),
          fibers: fibers,
          standard: 'SM G657A1',
          jacket: 'LSZH'
        });
      }
    }
    function checkF1AutoFill(woNum) {
      if (!woNum) return;
      const item = (AppState.f1SheetData || getF1SheetData()).find(d => String(d.wo).trim() === woNum.trim());
      if (item) applyF1Item(item);
    }
    function onF1SearchInput(val) {
      if (!val) return;
      const item = (AppState.f1SheetData || getF1SheetData()).find(d => String(d.wo).trim() === val.trim() || (d.pn && d.pn.toUpperCase() === val.trim().toUpperCase()));
      if (item) applyF1Item(item);
    }
    function applyF1Lookup() {
      const val = (document.getElementById('inputSearchF1').value || document.getElementById('inputWoNumber').value || '').trim();
      if (!val) { alert('Vui lòng nhập mã WO hoặc chọn từ danh sách!'); return; }
      const item = (AppState.f1SheetData || getF1SheetData()).find(d => String(d.wo).trim() === val || (d.pn && d.pn.toUpperCase() === val.toUpperCase()));
      if (item) { applyF1Item(item); showToast(`Đã tải dữ liệu WO ${item.wo} từ Plan Cable Cutting!`, '⚡'); } else { alert(`Không tìm thấy WO "${val}"!`); }
    }
    function applyF1Item(item) {
      document.getElementById('inputWoNumber').value = item.wo || ''; document.getElementById('inputWoPN').value = item.pn || '';
      if (item.qty) document.getElementById('inputWoQty').value = item.qty;
      const bomInfo = getBomLookup(item.pn, item.desc);
      ensureCableInCatalog(bomInfo.cableCode, bomInfo.cableName);
      renderCableDropdowns();
      document.getElementById('inputWoLength').value = bomInfo.length;
      if (bomInfo.cableCode) document.getElementById('inputWoCableSelect').value = bomInfo.cableCode;
      onWoPnInput(item.pn);
      if (item.ngayXuat) {
        let dStr = item.ngayXuat.trim();
        if (dStr.includes('/')) { const p = dStr.split('/'); if (p.length === 3) { dStr = `${p[2].length === 2 ? '20' + p[2] : p[2]}-${p[0].padStart(2, '0')}-${p[1].padStart(2, '0')}`; } }
        document.getElementById('inputWoDueDate').value = dStr;
      }
      const box = document.getElementById('boxF1Preview');
      if (box) {
        box.classList.remove('hidden'); document.getElementById('f1PreviewCust').textContent = item.customer || 'Khách hàng';
        document.getElementById('f1PreviewLine').textContent = item.line || 'Line F1/F3.1'; document.getElementById('f1PreviewDesc').textContent = item.desc || item.pn || '';
        document.getElementById('f1PreviewQty').textContent = (item.qty || 0).toLocaleString(); document.getElementById('f1PreviewDate').textContent = item.ngayXuat || 'Theo kế hoạch';
      }
      calcTotalMeters();
    }
    let selectedF1Wos = new Set();
    function openModalImportF1() {
      selectedF1Wos.clear(); document.getElementById('checkAllF1').checked = false; document.getElementById('countSelectedF1').textContent = '0';
      document.getElementById('filterF1Search').value = ''; 
      document.getElementById('filterF1Line').value = 'ALL';
      const sizeEl = document.getElementById('filterF1Size'); if (sizeEl) sizeEl.value = 'ALL';
      renderF1ImportTable(); openModal('modalImportF1');
    }
    function renderF1ImportTable() {
      const tbody = document.getElementById('tbodyF1Import'); const search = (document.getElementById('filterF1Search').value || '').trim().toLowerCase();
      const lineFilter = document.getElementById('filterF1Line').value; 
      const sizeFilter = document.getElementById('filterF1Size')?.value || 'ALL';
      const data = AppState.f1SheetData || getF1SheetData();
      const filtered = data.filter(item => {
        const normLine = (typeof getWoLineRemark === 'function') ? getWoLineRemark(item) : String(item.line || '').trim().toUpperCase();
        if (lineFilter !== 'ALL' && normLine !== lineFilter) return false;
        const bomInfo = getBomLookup(item.pn, item.desc);
        const len = bomInfo.length || 10;
        const total = Math.round((item.qty || 0) * len * 10) / 10;

        if (sizeFilter === 'SMALL_50' && len > 50) return false;
        if (sizeFilter === 'SMALL_100' && len > 100) return false;
        if (sizeFilter === 'SMALL_500' && total > 500) return false;
        if (sizeFilter === 'LARGE' && total <= 500) return false;

        if (search) { const m1 = String(item.wo).toLowerCase().includes(search); const m2 = (item.pn || '').toLowerCase().includes(search); const m3 = (item.customer || '').toLowerCase().includes(search); const m4 = normLine.toLowerCase().includes(search); if (!m1 && !m2 && !m3 && !m4) return false; }
        return true;
      });
      if (filtered.length === 0) { tbody.innerHTML = '<tr><td colspan="11" class="text-center py-8 text-slate-400">Không tìm thấy lệnh nào phù hợp</td></tr>'; return; }
      tbody.innerHTML = filtered.map(item => {
        const isChecked = selectedF1Wos.has(String(item.wo));
        const bomInfo = getBomLookup(item.pn, item.desc);
        const normLine = (typeof getWoLineRemark === 'function') ? getWoLineRemark(item) : (item.line || 'F3.1');
        const badgeCls = (typeof getWoLineBadgeClass === 'function') ? getWoLineBadgeClass(normLine) : 'bg-purple-50 text-purple-700 border-purple-200';
        const lineBadge = `<span class="px-2 py-0.5 rounded border font-bold text-[10px] ${badgeCls}" title="${escapeHtml(item.line || normLine)}">${escapeHtml(normLine || '-')}</span>`;
        return `<tr class="hover:bg-slate-50 transition-colors cursor-pointer" onclick="toggleF1RowCheck('${item.wo}', event)">
          <td class="px-3 py-2 text-center" onclick="event.stopPropagation()"><input type="checkbox" value="${item.wo}" ${isChecked ? 'checked' : ''} onchange="onF1CheckboxChange('${item.wo}', this.checked)" class="rounded text-blue-600 cursor-pointer" /></td>
          <td class="px-3 py-2 font-mono font-bold text-slate-800">${item.wo}</td>
          <td class="px-3 py-2 font-mono font-semibold text-blue-600">${item.pn || ''}</td>
          <td class="px-3 py-2 text-slate-700 max-w-[150px] truncate" title="${item.customer || ''}">${item.customer || ''}</td>
          <td class="px-3 py-2 text-slate-600 max-w-[220px] truncate" title="${item.desc || ''}">${item.desc || ''}</td>
          <td class="px-3 py-2 text-center">${lineBadge}</td>
          <td class="px-3 py-2 font-mono text-[11px]"><span class="px-1.5 py-0.5 rounded ${bomInfo.matched ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold' : 'bg-slate-100 text-slate-700'}">${escapeHtml(bomInfo.cableCode)}</span></td>
          <td class="px-3 py-2 text-right font-mono ${bomInfo.matched ? 'text-emerald-700 font-bold' : 'text-amber-700'}" title="${escapeHtml(bomInfo.source)}">${bomInfo.length}m ${bomInfo.matched ? '✓' : '≈'}</td>
          <td class="px-3 py-2 text-right font-mono font-bold">${(item.qty || 0).toLocaleString()}</td>
          <td class="px-3 py-2 text-right font-mono font-bold text-blue-700">${Math.round((item.qty || 0) * bomInfo.length * 10) / 10}m</td>
          <td class="px-3 py-2 text-center text-slate-500">${item.ngayXuat || '-'}</td>
        </tr>`;
      }).join('');
    }
    function selectF1SmallWos(maxLen = 100) {
      const data = AppState.f1SheetData || getF1SheetData();
      let countAdded = 0;
      data.forEach(item => {
        const bomInfo = getBomLookup(item.pn, item.desc);
        const len = bomInfo.length || 10;
        const total = Math.round((item.qty || 0) * len * 10) / 10;
        if (len <= maxLen || (maxLen === 100 && total <= 500)) {
          selectedF1Wos.add(String(item.wo));
          countAdded++;
        }
      });
      updateF1SelectedCount();
      renderF1ImportTable();
      showToast(`Đã chọn ${selectedF1Wos.size} lệnh WO nhỏ (≤ ${maxLen}m)!`, '⚡');
    }
    window.selectF1SmallWos = selectF1SmallWos;
    function filterF1ImportTable() { renderF1ImportTable(); }
    function toggleF1RowCheck(wo, evt) { if (selectedF1Wos.has(wo)) selectedF1Wos.delete(wo); else selectedF1Wos.add(wo); updateF1SelectedCount(); renderF1ImportTable(); }
    function onF1CheckboxChange(wo, checked) { if (checked) selectedF1Wos.add(wo); else selectedF1Wos.delete(wo); updateF1SelectedCount(); }
    function toggleSelectAllF1(checked) { const data = AppState.f1SheetData || getF1SheetData(); if (checked) data.forEach(item => selectedF1Wos.add(String(item.wo))); else selectedF1Wos.clear(); updateF1SelectedCount(); renderF1ImportTable(); }
    function updateF1SelectedCount() { document.getElementById('countSelectedF1').textContent = selectedF1Wos.size; }
    function importSelectedF1WOs() {
      if (selectedF1Wos.size === 0) { alert('Vui lòng chọn ít nhất 1 WO để nhập!'); return; }
      const data = AppState.f1SheetData || getF1SheetData(); let count = 0;
      selectedF1Wos.forEach(woNum => {
        const item = data.find(d => String(d.wo) === String(woNum));
        if (item) {
          const exists = AppState.wos.find(w => String(w.woNumber) === String(item.wo));
          const bomInfo = getBomLookup(item.pn, item.desc);
          ensureCableInCatalog(bomInfo.cableCode, bomInfo.cableName);
          const len = bomInfo.length; const qty = item.qty || 1;
          const code = bomInfo.cableCode; const total = Math.round(len * qty * 10) / 10;
          if (!exists) {
            AppState.wos.push({ id: 'wo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4), woNumber: item.wo, pn: item.pn || '', cableCode: code, length: len, qty: qty, totalMeters: total, cutMeters: 0, status: 'pending', dueDate: item.ngayXuat || new Date().toISOString().split('T')[0], customer: item.customer, desc: item.desc, line: item.line, capDaCat: item.capDaCat || 0 });
            count++;
          }
        }
      });
      saveState(); closeModal('modalImportF1'); showToast(`Đã nhập ${count} WO từ Plan Cable Cutting!`, '🎉');
    }


    // ==========================================
    // QUẢN LÝ BẢNG ĐỊNH MỨC BOM & ĐỒNG BỘ FIRESTORE (doc: bom_catalog)
    // ==========================================
    function openBomManagerModal() {
      updateBomBadges();
      const searchEl = document.getElementById('inputSearchBomModal');
      if (searchEl) searchEl.value = '';
      renderBomTable();
      openModal('modalBomManager');
    }

    function renderBomTable() {
      const tbody = document.getElementById('bomTableBody');
      if (!tbody) return;
      const q = (document.getElementById('inputSearchBomModal')?.value || '').trim().toUpperCase();
      const bomMap = AppState.bomData || DEFAULT_BOM_DATA || {};
      const keys = Object.keys(bomMap).filter(pn => {
        if (!q) return true;
        const item = bomMap[pn];
        return pn.includes(q) || (item.c && item.c.toUpperCase().includes(q)) || (item.n && item.n.toUpperCase().includes(q));
      });

      const displayKeys = keys.slice(0, 120); // Hiển thị tối đa 120 dòng để mượt giao diện
      if (displayKeys.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center text-slate-400">Không tìm thấy mã P/N nào khớp từ khóa</td></tr>';
        return;
      }

      tbody.innerHTML = displayKeys.map(pn => {
        const it = bomMap[pn];
        return `
          <tr class="hover:bg-slate-50 transition-colors">
            <td class="px-3 py-2 font-mono font-bold text-slate-900">${escapeHtml(pn)}</td>
            <td class="px-3 py-2 font-mono font-semibold text-blue-700"><span class="px-2 py-0.5 rounded bg-blue-50 border border-blue-200">${escapeHtml(it.c)}</span></td>
            <td class="px-3 py-2 text-slate-600 max-w-[220px] truncate" title="${escapeHtml(it.n || '')}">${escapeHtml(it.n || '-')}</td>
            <td class="px-3 py-2 text-right font-mono text-slate-600">${it.q} ${escapeHtml(it.u || 'mt')}</td>
            <td class="px-3 py-2 text-right font-mono font-bold text-emerald-700">${Number(it.m).toFixed(3)} m</td>
            <td class="px-3 py-2 text-right space-x-1">
              <button type="button" onclick="fillBomEditForm('${escapeHtml(pn)}')" class="p-1 text-slate-400 hover:text-blue-600 cursor-pointer" title="Sửa mã này">✏️</button>
              <button type="button" onclick="deleteBomEntry('${escapeHtml(pn)}')" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Xóa mã này">🗑️</button>
            </td>
          </tr>
        `;
      }).join('') + (keys.length > 120 ? `<tr><td colspan="6" class="p-2.5 text-center text-[11px] text-slate-400 bg-slate-50">Đang hiển thị 120 / ${keys.length.toLocaleString()} mã P/N. Hãy gõ ô tìm kiếm để lọc nhanh mã cần tìm.</td></tr>` : '');
    }

    function fillBomEditForm(pn) {
      const it = (AppState.bomData || {})[pn];
      if (!it) return;
      document.getElementById('inputBomEditPN').value = pn;
      document.getElementById('inputBomEditCable').value = it.c || '';
      document.getElementById('inputBomEditName').value = it.n || '';
      document.getElementById('inputBomEditQty').value = it.q || it.m || 1;
      document.getElementById('inputBomEditUom').value = (it.u || 'mt').toLowerCase();
    }

    async function saveManualBomItem() {
      const pn = (document.getElementById('inputBomEditPN')?.value || '').trim().toUpperCase();
      const cable = (document.getElementById('inputBomEditCable')?.value || '').trim();
      const name = (document.getElementById('inputBomEditName')?.value || '').trim();
      const qty = parseFloat(document.getElementById('inputBomEditQty')?.value);
      const uom = (document.getElementById('inputBomEditUom')?.value || 'mt').toLowerCase();

      if (!pn || !cable || isNaN(qty) || qty <= 0) {
        alert('Vui lòng nhập đầy đủ P/N thành phẩm, Mã cáp thô (item no) và Định mức (>0)!');
        return;
      }

      const meters = uom === 'ft' ? Math.round(qty * 0.3048 * 10000) / 10000 : Math.round(qty * 10000) / 10000;
      if (!AppState.bomData) AppState.bomData = { ...DEFAULT_BOM_DATA };
      AppState.bomData[pn] = { c: cable, n: name || ('CABLE ' + cable), m: meters, q: qty, u: uom };

      ensureCableInCatalog(cable, name);
      await syncBomToFirestoreCloud();
      renderBomTable();
      renderAll();
      showToast(`Đã lưu BOM cho P/N ${pn} (${meters}m/cái)!`, '✅');
    }

    async function deleteBomEntry(pn) {
      const it = (AppState.bomData || {})[pn];
      const ok = await openConfirmDialog({
        title: `Xóa P/N: ${pn}`,
        subtitle: `Bạn có chắc muốn xóa mã P/N "${pn}" khỏi bảng định mức BOM?`,
        itemHtml: it ? `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="font-bold text-slate-800 dark:text-slate-100">P/N: ${escapeHtml(pn)}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Mã cáp: ${escapeHtml(it.cableCode || it.component || '---')} • Chiều dài: ${it.lengthMeters ? it.lengthMeters + 'm' : (it.lengthFt + ' ft')}</div>
          </div>
        ` : '',
        confirmText: '🗑️ Xác Nhận Xóa P/N',
        confirmIcon: '📋',
        confirmType: 'danger'
      });
      if (!ok) return;

      if (AppState.bomData && AppState.bomData[pn]) {
        delete AppState.bomData[pn];
        await syncBomToFirestoreCloud();
        renderBomTable();
        updateBomBadges();
        showToast(`Đã xóa ${pn} khỏi BOM`, '🗑️');
      }
    }

    async function syncBomToFirestoreCloud() {
      try { localStorage.setItem('cached_bom_data', JSON.stringify(AppState.bomData)); } catch (e) {}
      updateBomBadges();
      if (firestoreDb) {
        try {
          await firestoreDb.collection('cutting_workshop').doc('bom_catalog').set({
            updatedAt: new Date().toISOString(),
            totalCount: Object.keys(AppState.bomData).length,
            items: AppState.bomData
          }, { merge: true });
          const st = document.getElementById('bomFirestoreStatus');
          if (st) st.innerHTML = '<span class="text-emerald-600 font-bold">✓ Đã đồng bộ lên Firestore (bom_catalog)</span>';
        } catch (err) {
          console.error('Lỗi đồng bộ BOM lên Firestore:', err);
          alert('Lưu localStorage thành công nhưng lỗi đẩy lên Firestore: ' + err.message);
        }
      }
    }

    // ==========================================
    // BOM ENGINE 5 BƯỚC: UPLOAD -> READ -> NORMALIZE -> PREVIEW -> IMPORT TO FIREBASE
    // ==========================================
    let uploadedBomRawState = null;
    let previewBomFilter = 'ALL';

    function importBomExcelOrCsv(file) {
      if (!file) return;
      const ext = file.name.split('.').pop().toLowerCase();
      const reader = new FileReader();

      showToast(`Đang đọc file ${file.name}...`, '⏳');

      reader.onload = function(evt) {
        try {
          let rows = [];
          if (ext === 'csv') {
            const text = evt.target.result;
            const rawRows = parseCsvToRows(text);
            if (rawRows.length < 2) { alert('File CSV rỗng hoặc không đúng định dạng!'); return; }
            const headers = rawRows[0].map(h => h.toLowerCase().trim());
            for (let i = 1; i < rawRows.length; i++) {
              const r = rawRows[i];
              const obj = {};
              headers.forEach((h, idx) => obj[h] = r[idx]);
              rows.push(obj);
            }
          } else {
            if (typeof XLSX === 'undefined') {
              alert('Thư viện đọc Excel SheetJS đang tải, vui lòng kiểm tra kết nối mạng hoặc lưu file sang .CSV!');
              return;
            }
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // Tìm sheet chứa dữ liệu BOM phù hợp nhất
            let chosenSheet = workbook.SheetNames[0];
            for (const sName of workbook.SheetNames) {
              const previewJson = XLSX.utils.sheet_to_json(workbook.Sheets[sName], { header: 1, range: 0, defval: '' });
              if (previewJson && previewJson.length > 0) {
                const flatHeaders = (previewJson[0] || []).map(x => String(x).toLowerCase());
                if (flatHeaders.some(h => h.includes('pn') || h.includes('part') || h.includes('item'))) {
                  chosenSheet = sName;
                  break;
                }
              }
            }
            rows = XLSX.utils.sheet_to_json(workbook.Sheets[chosenSheet], { defval: '' });
          }

          if (!rows || rows.length === 0) {
            alert('Không đọc được dòng dữ liệu nào từ file!');
            return;
          }

          // BƯỚC 3: NORMALIZE DATA (Chuẩn hóa mã hàng, chuyển FT sang M, kiểm tra trùng lặp & tính hợp lệ)
          const seenPns = new Set();
          const validMap = {};
          const normalizedList = [];
          let ftConvertedCount = 0;
          let duplicateCount = 0;
          let invalidCount = 0;

          rows.forEach((row, idx) => {
            const keys = Object.keys(row);
            const getVal = (candidates) => {
              for (const k of keys) {
                const normK = k.trim().toLowerCase();
                if (candidates.some(c => normK === c || normK.includes(c))) return row[k];
              }
              return '';
            };

            const rawPn = String(getVal(['p/n', 'pn', 'part number', 'part_number', 'mã hàng', 'thành phẩm', 'fg']) || '').trim().toUpperCase();
            const rawComp = String(getVal(['component', 'item no', 'item_no', 'itemno', 'mã cáp', 'cable code', 'cáp thô', 'mã linh kiện']) || '').trim();
            const rawDesc = String(getVal(['description', 'item name', 'item_name', 'tên cáp', 'tên hàng', 'desc', 'quy cách']) || '').trim();
            const rawQtyStr = String(getVal(['quantity', 'qty', 'length', 'chiều dài', 'định mức', 'soluong', 'sl', 'độ dài']) || '0').replace(/,/g, '');
            const rawQty = parseFloat(rawQtyStr);
            const rawUom = String(getVal(['unit', 'uom', 'đơn vị', 'dvt', 'đvt']) || 'mt').trim().toLowerCase();

            let isValid = true;
            let errorNote = '';
            let isDuplicate = false;
            let isFtToM = false;
            let standardMeters = 0;

            if (!rawPn) {
              isValid = false;
              errorNote = 'Thiếu mã P/N';
            } else if (!rawComp) {
              isValid = false;
              errorNote = 'Thiếu mã cáp (Component)';
            } else if (isNaN(rawQty) || rawQty <= 0) {
              isValid = false;
              errorNote = 'Chiều dài định mức không hợp lệ (<= 0)';
            }

            if (isValid) {
              // Chuyển FT sang M (công thức: m = ft * 0.3048)
              if (rawUom === 'ft' || rawUom === 'feet' || rawUom === 'foot') {
                standardMeters = Math.round(rawQty * 0.3048 * 10000) / 10000;
                isFtToM = true;
                ftConvertedCount++;
              } else if (rawUom === 'mm') {
                standardMeters = Math.round((rawQty / 1000) * 10000) / 10000;
              } else if (rawUom === 'inch' || rawUom === 'in') {
                standardMeters = Math.round((rawQty * 0.0254) * 10000) / 10000;
              } else {
                standardMeters = Math.round(rawQty * 10000) / 10000;
              }

              // Kiểm tra PN trùng lặp — KHÔNG cộng dồn (tránh nhân bội khi upload file danh sách WO có nhiều dòng cùng P/N)
              if (seenPns.has(rawPn)) {
                isDuplicate = true;
                duplicateCount++;
              } else {
                seenPns.add(rawPn);
                validMap[rawPn] = {
                  c: rawComp,
                  n: rawDesc || ('Cáp ' + rawComp),
                  m: standardMeters,
                  q: Math.round(rawQty * 10000) / 10000,
                  u: rawUom
                };
              }
            } else {
              invalidCount++;
            }

            normalizedList.push({
              stt: idx + 1,
              pn: rawPn || '---',
              comp: rawComp || '---',
              desc: rawDesc || '-',
              qtyRaw: isNaN(rawQty) ? 0 : rawQty,
              uomRaw: rawUom,
              meters: standardMeters,
              isFtToM: isFtToM,
              isDuplicate: isDuplicate,
              isValid: isValid,
              errorNote: errorNote
            });
          });

          const validPnsCount = Object.keys(validMap).length;
          if (validPnsCount === 0) {
            alert('Không tìm thấy dữ liệu hợp lệ trong file! Hãy đảm bảo file có các cột: PN, Component, Quantity / Length, Unit.');
            return;
          }

          // Lưu trạng thái xem trước
          uploadedBomRawState = {
            fileName: file.name,
            fileSize: (file.size / 1024).toFixed(1) + ' KB',
            totalRows: rows.length,
            validCount: validPnsCount,
            ftCount: ftConvertedCount,
            duplicateCount: duplicateCount,
            invalidCount: invalidCount,
            normalizedList: normalizedList,
            validMap: validMap
          };

          // BƯỚC 4: PREVIEW (Mở Modal xem trước)
          openBomPreviewModal();
        } catch (err) {
          console.error('Lỗi xử lý file BOM:', err);
          alert('Lỗi đọc file: ' + err.message);
        }
      };

      if (ext === 'csv') reader.readAsText(file);
      else reader.readAsArrayBuffer(file);
    }

    function openBomPreviewModal() {
      if (!uploadedBomRawState) return;
      document.getElementById('bomPreviewFileBadge').textContent = `${uploadedBomRawState.fileName} (${uploadedBomRawState.fileSize})`;
      document.getElementById('bomPreviewStatTotal').textContent = uploadedBomRawState.totalRows.toLocaleString();
      document.getElementById('bomPreviewStatValid').textContent = uploadedBomRawState.validCount.toLocaleString();
      document.getElementById('bomPreviewStatFt').textContent = uploadedBomRawState.ftCount.toLocaleString();
      document.getElementById('bomPreviewStatDup').textContent = uploadedBomRawState.duplicateCount.toLocaleString();
      document.getElementById('bomPreviewStatErr').textContent = uploadedBomRawState.invalidCount.toLocaleString();
      
      const searchEl = document.getElementById('inputSearchBomPreview');
      if (searchEl) searchEl.value = '';
      previewBomFilter = 'ALL';
      updateBomPreviewFilterButtons();
      renderBomPreviewTable();
      openModal('modalBomPreview');
    }

    function setBomPreviewFilter(filter) {
      previewBomFilter = filter;
      updateBomPreviewFilterButtons();
      renderBomPreviewTable();
    }

    function updateBomPreviewFilterButtons() {
      ['ALL', 'FT', 'DUP', 'ERR'].forEach(f => {
        const btn = document.getElementById('btnFilterBom' + f);
        if (!btn) return;
        if (f === previewBomFilter) {
          btn.className = 'px-2.5 py-1 rounded-lg bg-white shadow-2xs text-blue-700 font-bold cursor-pointer';
        } else {
          btn.className = 'px-2.5 py-1 rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer';
        }
      });
    }

    function renderBomPreviewTable() {
      const tbody = document.getElementById('bomPreviewTableBody');
      if (!tbody || !uploadedBomRawState) return;
      const search = (document.getElementById('inputSearchBomPreview')?.value || '').trim().toUpperCase();

      let list = uploadedBomRawState.normalizedList.filter(item => {
        if (previewBomFilter === 'FT' && !item.isFtToM) return false;
        if (previewBomFilter === 'DUP' && !item.isDuplicate) return false;
        if (previewBomFilter === 'ERR' && item.isValid) return false;

        if (search) {
          return item.pn.includes(search) || item.comp.includes(search) || item.desc.toUpperCase().includes(search);
        }
        return true;
      });

      const displayList = list.slice(0, 100);
      if (displayList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-400">Không có dòng dữ liệu nào khớp bộ lọc</td></tr>`;
        return;
      }

      tbody.innerHTML = displayList.map(item => {
        let statusBadge = '';
        if (!item.isValid) {
          statusBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">✕ ${escapeHtml(item.errorNote)}</span>`;
        } else if (item.isFtToM) {
          statusBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">✓ Đã đổi FT &rarr; M</span>`;
        } else if (item.isDuplicate) {
          statusBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">⚠ Trùng P/N (bỏ qua)</span>`;
        } else {
          statusBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">✓ Chuẩn mét (m)</span>`;
        }

        return `
          <tr class="hover:bg-slate-50 transition-colors">
            <td class="px-3 py-2 text-center text-slate-400 font-mono">${item.stt}</td>
            <td class="px-3 py-2 font-mono font-bold text-slate-900">${escapeHtml(item.pn)}</td>
            <td class="px-3 py-2 font-mono font-semibold text-blue-700"><span class="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200">${escapeHtml(item.comp)}</span></td>
            <td class="px-3 py-2 text-slate-600 max-w-[200px] truncate" title="${escapeHtml(item.desc)}">${escapeHtml(item.desc)}</td>
            <td class="px-3 py-2 text-right font-mono text-slate-600">${item.qtyRaw} ${escapeHtml(item.uomRaw)}</td>
            <td class="px-3 py-2 text-right font-mono font-bold ${item.isValid ? 'text-emerald-700' : 'text-slate-300'}">${item.isValid ? Number(item.meters).toFixed(4) + ' m' : '---'}</td>
            <td class="px-3 py-2 text-center">${statusBadge}</td>
          </tr>
        `;
      }).join('') + (list.length > 100 ? `<tr><td colspan="7" class="p-2.5 text-center text-[11px] text-slate-400 bg-slate-50">Đang hiển thị 100 / ${list.length.toLocaleString()} dòng xem trước. Bấm <b>Xác Nhận Import Vào Firebase</b> bên dưới để lưu toàn bộ.</td></tr>` : '');
    }

    // BƯỚC 5: IMPORT TO FIREBASE
    async function confirmImportBomToFirestore() {
      if (!uploadedBomRawState || !uploadedBomRawState.validMap) return;
      const btn = document.getElementById('btnConfirmImportBom');
      const oldHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span>⏳ Đang ghi dữ liệu vào Firebase...</span>`;
      }

      try {
        if (!AppState.bomData) AppState.bomData = {};
        const normalizedUpload = {};
        for (const [k, v] of Object.entries(uploadedBomRawState.validMap)) {
          const fixed = getFixedFamilyBomLength(k);
          if (fixed && v) {
            normalizedUpload[k] = { ...v, m: fixed.length, q: fixed.length, u: 'M' };
          } else {
            normalizedUpload[k] = v;
          }
        }
        AppState.bomData = { ...AppState.bomData, ...normalizedUpload };

        // 1. Caching Local
        try { localStorage.setItem('cached_bom_data', JSON.stringify(AppState.bomData)); } catch (e) {}

        // 2. Ghi vào Firestore: Document bom_catalog và Subcollection bom_history
        if (firestoreDb && AppState.settings.firebaseEnabled) {
          try {
            await firestoreDb.collection('cutting_workshop').doc('bom_catalog').set({
              updatedAt: new Date().toISOString(),
              totalCount: Object.keys(AppState.bomData).length,
              items: AppState.bomData,
              lastImport: {
                fileName: uploadedBomRawState.fileName,
                fileSize: uploadedBomRawState.fileSize,
                importedAt: new Date().toISOString(),
                totalRows: uploadedBomRawState.totalRows,
                validCount: uploadedBomRawState.validCount,
                ftCount: uploadedBomRawState.ftCount,
                duplicateCount: uploadedBomRawState.duplicateCount
              }
            }, { merge: true });

            // Lưu lịch sử import
            try {
              await firestoreDb.collection('cutting_workshop').doc('bom_history').collection('imports').add({
                fileName: uploadedBomRawState.fileName,
                importedAt: new Date().toISOString(),
                totalRows: uploadedBomRawState.totalRows,
                validCount: uploadedBomRawState.validCount,
                ftCount: uploadedBomRawState.ftCount,
                duplicateCount: uploadedBomRawState.duplicateCount,
                user: 'Điều Độ Phân Xưởng'
              });
            } catch (histErr) { console.warn('Không thể ghi bom_history log:', histErr); }
          } catch (fbErr) {
            console.error('Lỗi ghi Firestore bom_catalog:', fbErr);
            alert('Lưu cục bộ thành công nhưng lỗi đẩy Firestore: ' + fbErr.message);
          }
        }

        // 3. Tự động cập nhật mã cáp thô vào Danh Mục
        syncBomCatalogToCables();

        // 4. Tự động tính toán lại toàn bộ đơn hàng có sẵn (342+ WOs)
        recalculateAllWOsWithBom();

        // 5. Cập nhật giao diện
        saveState();
        renderBomTable();
        updateBomBadges();
        closeModal('modalBomPreview');

        showToast(`🎉 Đã import thành công ${uploadedBomRawState.validCount.toLocaleString()} mã P/N vào Firebase! Toàn bộ đơn hàng đã cập nhật số mét chuẩn.`, '🚀');
      } catch (err) {
        console.error('Lỗi hoàn tất Import BOM:', err);
        alert('Lỗi hoàn tất import: ' + err.message);
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = oldHtml;
        }
      }
    }

    function syncBomCatalogToCables() {
      const bomMap = AppState.bomData || DEFAULT_BOM_DATA || {};
      let added = 0;
      const existing = new Set(AppState.cableCatalog.map(c => c.code.toUpperCase()));
      Object.values(bomMap).forEach(it => {
        if (it.c && !existing.has(it.c.toUpperCase())) {
          ensureCableInCatalog(it.c, it.n);
          existing.add(it.c.toUpperCase());
          added++;
        }
      });
      saveState();
      showToast(added > 0 ? `Đã bổ sung ${added} mã cáp thô từ BOM vào Danh Mục!` : 'Tất cả 77+ mã cáp thô từ BOM đã có mặt trong Danh Mục!', '🏷️');
    }

    function recalculateAllWOsWithBom() {
      if (!AppState.wos || AppState.wos.length === 0) {
        alert('Chưa có WO nào trong danh sách!');
        return;
      }
      let exactCount = 0;
      let familyCount = 0;
      AppState.wos.forEach(wo => {
        const info = getBomLookup(wo.pn, wo.desc);
        ensureCableInCatalog(info.cableCode, info.cableName);
        wo.length = info.length;
        wo.cableCode = info.cableCode;
        wo.totalMeters = Math.round((Number(wo.qty) || 0) * info.length * 10) / 10;
        if (info.matched) exactCount++;
        else familyCount++;
      });
      // Đồng bộ lại cả các thẻ lịch cắt đang xếp trên máy
      if (AppState.schedule && Array.isArray(AppState.schedule)) {
        AppState.schedule.forEach(s => {
          const wo = AppState.wos.find(w => String(w.woNumber).trim() === String(s.woNumber).trim().replace(/-\d+$/, ''));
          if (wo) {
            s.cableCode = wo.cableCode;
            s.pn = wo.pn;
            if (s.pcs && Number(s.pcs) > 0 && wo.length > 0) {
              s.meters = Math.round(Number(s.pcs) * Number(wo.length) * 10) / 10;
            }
          }
        });
      }
      saveState();
      showToast(`Đã áp chuẩn BOM cho ${AppState.wos.length} WO (${exactCount} khớp chính xác 100%, ${familyCount} nội suy theo họ cáp)!`, '⚡');
    }

    // ==========================================
    // KHO CÁP XƯỞNG v2: NHẬN CÁP HẰNG NGÀY & TỔNG BOM LIST WO
    // ==========================================
    function getLocalTodayISO() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function getLocalNowTimeHM() {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }

    function getLocalNowDateTimeISO() {
      return `${getLocalTodayISO()}T${getLocalNowTimeHM()}`;
    }

    function extractDateOnly(val) {
      if (!val) return '';
      const s = String(val).trim();
      const idx = s.indexOf('T');
      return idx >= 0 ? s.slice(0, idx) : s.slice(0, 10);
    }

    function extractTimeOnly(val) {
      if (!val) return '';
      const s = String(val).trim();
      const idx = s.indexOf('T');
      return idx >= 0 ? s.slice(idx + 1, idx + 6) : '';
    }

    function formatStockDateVN(isoDate) {
      if (!isoDate) return 'Chưa rõ ngày';
      const parts = String(isoDate).split('-');
      if (parts.length !== 3) return isoDate;
      const formatted = `${parts[2]}/${parts[1]}/${parts[0]}`;
      return isoDate === getLocalTodayISO() ? `${formatted} (Hôm nay)` : formatted;
    }

    function onStockDateFilterChange() {
      const mode = document.getElementById('filterStockDateMode')?.value || 'ALL';
      const exactInput = document.getElementById('filterStockExactDate');
      if (exactInput) {
        if (mode === 'DATE') {
          exactInput.classList.remove('hidden');
          if (!exactInput.value) exactInput.value = getLocalTodayISO();
        } else {
          exactInput.classList.add('hidden');
        }
      }
      renderStock();
    }

    window._stockPhotoCache = window._stockPhotoCache || {};
    window._stockPhotoUploading = window._stockPhotoUploading || new Set();
    let _lastJustAddedStockId = null;
    let _stockPersistTimer = null;
    let _stockPersistPending = false;
    let _lastWoBomPickerSig = '';

    function flushStockPersist() {
      if (_stockPersistTimer) {
        clearTimeout(_stockPersistTimer);
        _stockPersistTimer = null;
      }
      if (!_stockPersistPending) return;
      _stockPersistPending = false;
      saveState(true);
    }

    function scheduleStockPersist(delayMs = 0) {
      _stockPersistPending = true;
      if (_stockPersistTimer) clearTimeout(_stockPersistTimer);
      requestAnimationFrame(() => {
        _stockPersistTimer = setTimeout(flushStockPersist, delayMs);
      });
    }

    window.addEventListener('beforeunload', () => {
      if (_stockPersistPending) flushStockPersist();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && _stockPersistPending) flushStockPersist();
    });

    function buildStockPhotoButtonInner(item) {
      const thumbSrc = item.photoUrl
        ? getCloudinaryThumbUrl(item.photoUrl)
        : (window._stockPhotoCache && window._stockPhotoCache[item.id] ? window._stockPhotoCache[item.id] : '');
      const isUploading = Boolean(window._stockPhotoUploading && window._stockPhotoUploading.has(item.id));
      if (thumbSrc) {
        return `<img src="${escapeHtml(thumbSrc)}" alt="" class="w-5 h-5 rounded object-cover" loading="lazy" /><span>${isUploading ? '⏳ Đang lên mây' : 'Ảnh'}</span>`;
      }
      return isUploading ? '⏳ Đang lên mây' : '📷 Ảnh';
    }

    function patchStockCardPhotoButton(stockId) {
      const btn = document.querySelector(`[data-stock-photo-btn="${stockId}"]`);
      if (!btn) return;
      const item = (AppState.stock || []).find(s => s.id === stockId);
      if (!item) return;
      const hasThumb = Boolean(item.photoUrl || (window._stockPhotoCache && window._stockPhotoCache[stockId]));
      btn.className = hasThumb
        ? 'inline-flex items-center gap-1 pr-2 pl-0.5 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold cursor-pointer transition-colors'
        : 'px-2 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold cursor-pointer transition-colors';
      btn.innerHTML = buildStockPhotoButtonInner(item);
    }

    function uploadStockPhotoInBackground(stockId, dataUrl, meta = {}) {
      if (!stockId || !dataUrl) return;
      window._stockPhotoCache[stockId] = dataUrl;
      window._stockPhotoUploading.add(stockId);
      saveStockPhoto(stockId, dataUrl, meta)
        .then(res => {
          window._stockPhotoUploading.delete(stockId);
          const idx = (AppState.stock || []).findIndex(s => s.id === stockId);
          if (idx === -1) return; // item was deleted before upload finished
          if (res?.photoUrl) {
            AppState.stock[idx].photoUrl = res.photoUrl;
            AppState.stock[idx].photoPublicId = res.photoPublicId || '';
            AppState.stock[idx].hasPhoto = true;
            scheduleStockPersist(150);
          }
          patchStockCardPhotoButton(stockId);
        })
        .catch(err => {
          console.warn('Lỗi upload ảnh nền:', err);
          window._stockPhotoUploading.delete(stockId);
          patchStockCardPhotoButton(stockId);
        });
    }

    const _stockReceiveUnits = { quick: 'm', modal: 'm' };

    function setStockReceiveUnit(panel, unit) {
      const key = panel === 'modal' ? 'modal' : 'quick';
      const u = unit === 'ft' ? 'ft' : 'm';
      _stockReceiveUnits[key] = u;

      const btnM = document.getElementById(key === 'modal' ? 'btnModalStockUnitM' : 'btnQuickReceiveUnitM');
      const btnFt = document.getElementById(key === 'modal' ? 'btnModalStockUnitFt' : 'btnQuickReceiveUnitFt');
      const isModal = key === 'modal';
      const padCls = isModal ? 'px-2.5 py-1.5' : 'px-2 py-1';
      const activeMCls = `${padCls} rounded-lg text-[11px] font-bold ${isModal ? 'bg-blue-600' : 'bg-emerald-600'} text-white shadow-2xs cursor-pointer transition-colors`;
      const activeFtCls = `${padCls} rounded-lg text-[11px] font-bold bg-amber-500 text-white shadow-2xs cursor-pointer transition-colors`;
      const idleCls = `${padCls} rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors`;
      if (btnM) btnM.className = u === 'm' ? activeMCls : idleCls;
      if (btnFt) btnFt.className = u === 'ft' ? activeFtCls : idleCls;

      const labelEl = document.getElementById(isModal ? 'labelModalStockLength' : 'labelQuickReceiveLength');
      if (labelEl) {
        labelEl.textContent = isModal
          ? (u === 'ft' ? 'Chiều Dài Nhận (ft) *' : 'Số Mét Nhận (m) *')
          : (u === 'ft' ? 'Chiều dài (ft) *' : 'Số mét (m) *');
      }

      const inputEl = document.getElementById(isModal ? 'inputStockMeters' : 'quickReceiveMeters');
      if (inputEl) {
        inputEl.placeholder = u === 'ft' ? 'vd: 10000 ft' : 'vd: 5000';
        inputEl.classList.toggle('text-amber-700', u === 'ft');
        if (isModal) inputEl.classList.toggle('text-blue-700', u !== 'ft');
        else inputEl.classList.toggle('text-emerald-700', u !== 'ft');
      }

      updateStockReceiveUnitPreview(key);
    }

    function updateStockReceiveUnitPreview(panel) {
      const key = panel === 'modal' ? 'modal' : 'quick';
      const u = _stockReceiveUnits[key] || 'm';
      const inputEl = document.getElementById(key === 'modal' ? 'inputStockMeters' : 'quickReceiveMeters');
      const previewEl = document.getElementById(key === 'modal' ? 'modalStockUnitPreview' : 'quickReceiveUnitPreview');
      if (!previewEl) return;
      if (u !== 'ft') {
        previewEl.classList.add('hidden');
        previewEl.textContent = '';
        return;
      }
      previewEl.classList.remove('hidden');
      const val = Number(inputEl?.value);
      if (Number.isFinite(val) && val > 0) {
        previewEl.textContent = `= ${convertWoBomToMeters(val, 'ft').toLocaleString()} m`;
      } else {
        previewEl.textContent = '× 0.3048 → m';
      }
    }

    function quickAddDailyCableReceive(e) {
      if (e && e.preventDefault) e.preventDefault();
      const materialType = getCurrentStockMaterial();
      const isFanout = materialType === 'fanout';
      const rawDateTime = document.getElementById('quickReceiveDate')?.value || getLocalNowDateTimeISO();
      const date = extractDateOnly(rawDateTime) || getLocalTodayISO();
      const receivedAt = rawDateTime.includes('T') ? rawDateTime : `${date}T${getLocalNowTimeHM()}`;
      const code = (document.getElementById('quickReceiveCable')?.value || '').trim();
      const unit = _stockReceiveUnits.quick || 'm';
      const rawQty = Number(document.getElementById('quickReceiveMeters')?.value);
      const receiver = (document.getElementById('quickReceiveReceiver')?.value || '').trim() || getDefaultReceiverName();
      const note = (document.getElementById('quickReceiveNote')?.value || '').trim();

      if (!code) {
        alert(`Vui lòng chọn hoặc nhập mã ${isFanout ? 'Fanout' : 'cáp'}!`);
        return;
      }
      if (!rawQty || rawQty <= 0 || !Number.isFinite(rawQty)) {
        alert(`Vui lòng nhập chiều dài nhận (${unit}) hợp lệ (> 0)!`);
        return;
      }
      const inputQty = normalizeWoBomInputQty(rawQty);
      const meters = convertWoBomToMeters(rawQty, unit);
      const dParts = date.split('-');
      const ddmm = dParts.length === 3 ? `${dParts[2]}${dParts[1]}` : '0000';
      const lot = `${isFanout ? 'FO' : 'NHAN'}-${ddmm}-${Math.floor(100 + Math.random() * 900)}`;

      const newId = 'st_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      const photoDataUrl = _quickReceivePhotoDataUrl;
      const hasPhoto = Boolean(photoDataUrl);
      const wasKnownCode = getKnownMaterialCodes(materialType).some(c => c.code.toLowerCase() === code.toLowerCase());

      if (hasPhoto) {
        window._stockPhotoCache[newId] = photoDataUrl;
        window._stockPhotoUploading.add(newId);
      }

      if (!Array.isArray(AppState.stock)) AppState.stock = [];
      const createdBy = (AppState.currentUser?.username || '').trim();
      const createdByName = (AppState.currentUser?.name || createdBy).trim();
      AppState.stock.push({
        id: newId,
        materialType,
        lotId: lot,
        cableCode: code,
        totalMeters: meters,
        inputQty,
        inputUnit: unit,
        allocatedMeters: 0,
        date,
        receivedAt,
        receiver,
        createdBy,
        createdByName,
        note: note || '',
        hasPhoto,
        photoUrl: '',
        photoPublicId: ''
      });

      _lastJustAddedStockId = newId;
      setTimeout(() => { if (_lastJustAddedStockId === newId) _lastJustAddedStockId = null; }, 650);

      const dateEl = document.getElementById('quickReceiveDate');
      const cableEl = document.getElementById('quickReceiveCable');
      const metersEl = document.getElementById('quickReceiveMeters');
      const noteEl = document.getElementById('quickReceiveNote');
      if (dateEl) dateEl.value = getLocalNowDateTimeISO();
      if (cableEl) cableEl.value = '';
      if (metersEl) metersEl.value = '';
      if (noteEl) noteEl.value = '';
      updateStockReceiveUnitPreview('quick');
      updateCableDescPreview('quickReceiveCable', 'quickReceiveCableDesc');
      syncCableClearBtn('quick');
      clearQuickReceivePhoto();
      closeAllCableCombos();

      // Cập nhật giao diện tức thì (optimistic UI)
      syncStockMaterialLabels();
      renderStockCompareTable();
      renderDailyReceiveList();
      if (typeof updateKPIs === 'function') updateKPIs();
      if (!wasKnownCode && typeof renderCableDropdowns === 'function') renderCableDropdowns();
      showToast(`Đã ghi nhận +${meters.toLocaleString()}m${unit === 'ft' ? ` (${inputQty.toLocaleString()} ft)` : ''} ${isFanout ? 'Fanout' : 'cáp'} ${code}${hasPhoto ? ' (đang tải ảnh lên mây...)' : ''}`, isFanout ? '🔌' : '🚚');

      // Lưu localStorage + Firestore sau khi khung hình đã vẽ xong
      scheduleStockPersist(0);
      if (hasPhoto) {
        uploadStockPhotoInBackground(newId, photoDataUrl, { date, cableCode: code, lotId: lot, materialType });
      }
    }

    const WO_BOM_FT_TO_M = 0.3048;
    const _woBomUnits = { select: 'm', manual: 'm' };
    let _editingWoBomId = null;

    function convertWoBomToMeters(qty, unit) {
      const num = Number(qty);
      if (!Number.isFinite(num) || num <= 0) return 0;
      const raw = unit === 'ft' ? num * WO_BOM_FT_TO_M : num;
      const r1 = Math.round(raw * 10) / 10;
      return r1 > 0 ? r1 : Math.round(raw * 100) / 100;
    }

    function normalizeWoBomInputQty(qty) {
      const num = Number(qty);
      if (!Number.isFinite(num) || num <= 0) return 0;
      return Math.round(num * 100) / 100;
    }

    function setWoBomUnit(panel, unit) {
      const key = panel === 'manual' ? 'manual' : 'select';
      const u = unit === 'ft' ? 'ft' : 'm';
      _woBomUnits[key] = u;

      const btnM = document.getElementById(key === 'manual' ? 'btnBomManualUnitM' : 'btnBomSelectUnitM');
      const btnFt = document.getElementById(key === 'manual' ? 'btnBomManualUnitFt' : 'btnBomSelectUnitFt');
      const activeMCls = 'px-2 py-1 rounded-lg text-[11px] font-bold bg-blue-600 text-white shadow-2xs cursor-pointer transition-colors';
      const activeFtCls = 'px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-white shadow-2xs cursor-pointer transition-colors';
      const idleCls = 'px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors';
      if (btnM) btnM.className = u === 'm' ? activeMCls : idleCls;
      if (btnFt) btnFt.className = u === 'ft' ? activeFtCls : idleCls;

      const labelEl = document.getElementById(key === 'manual' ? 'labelBomManualLength' : 'labelBomSelectLength');
      if (labelEl) labelEl.textContent = u === 'ft' ? 'Chiều dài (ft) *' : 'Chiều dài (m) *';

      const inputEl = document.getElementById(key === 'manual' ? 'bomManualMeters' : 'bomSelectMeters');
      if (inputEl) {
        inputEl.placeholder = u === 'ft' ? 'vd: 1000 ft' : (key === 'select' ? 'Tự tính từ WO' : 'vd: 3500');
        inputEl.classList.toggle('text-amber-700', u === 'ft');
        inputEl.classList.toggle('text-blue-700', u !== 'ft');
      }

      updateWoBomUnitPreview(key);
    }

    function updateWoBomUnitPreview(panel) {
      const key = panel === 'manual' ? 'manual' : 'select';
      const u = _woBomUnits[key] || 'm';
      const inputEl = document.getElementById(key === 'manual' ? 'bomManualMeters' : 'bomSelectMeters');
      const previewEl = document.getElementById(key === 'manual' ? 'bomManualUnitPreview' : 'bomSelectUnitPreview');
      if (!previewEl) return;
      if (u !== 'ft') {
        previewEl.classList.add('hidden');
        previewEl.textContent = '';
        return;
      }
      previewEl.classList.remove('hidden');
      const val = Number(inputEl?.value);
      if (Number.isFinite(val) && val > 0) {
        previewEl.textContent = `= ${convertWoBomToMeters(val, 'ft').toLocaleString()} m`;
      } else {
        previewEl.textContent = '× 0.3048 → m';
      }
    }

    function syncWoBomManualFormMode() {
      const form = document.getElementById('bomPanelManual');
      const banner = document.getElementById('bomManualEditBanner');
      const targetEl = document.getElementById('bomManualEditTarget');
      const cancelBtn = document.getElementById('btnBomManualCancel');
      const submitBtn = document.getElementById('btnBomManualSubmit');
      const highlightClasses = ['p-2.5', 'rounded-xl', 'bg-amber-50/50', 'dark:bg-amber-950/20', 'ring-1', 'ring-amber-300', 'dark:ring-amber-700/70'];
      const editingItem = _editingWoBomId ? (AppState.stockWoBomList || []).find(x => x.id === _editingWoBomId) : null;

      if (editingItem) {
        if (banner) banner.classList.remove('hidden');
        if (targetEl) targetEl.textContent = `${editingItem.woNumber} · ${editingItem.cableCode}`;
        if (form) form.classList.add(...highlightClasses);
        if (cancelBtn) cancelBtn.classList.remove('hidden');
        if (submitBtn) {
          submitBtn.textContent = '💾 Lưu thay đổi';
          submitBtn.className = 'flex-1 py-1.5 px-3 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer';
        }
      } else {
        if (banner) banner.classList.add('hidden');
        if (targetEl) targetEl.textContent = '';
        if (form) form.classList.remove(...highlightClasses);
        if (cancelBtn) cancelBtn.classList.add('hidden');
        if (submitBtn) {
          submitBtn.textContent = '+ Thêm';
          submitBtn.className = 'flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer';
        }
      }
    }

    function cancelEditWoBom(silent = false) {
      const wasEditing = Boolean(_editingWoBomId);
      _editingWoBomId = null;
      if (wasEditing) {
        const woEl = document.getElementById('bomManualWo');
        const cableEl = document.getElementById('bomManualCable');
        const metersEl = document.getElementById('bomManualMeters');
        const noteEl = document.getElementById('bomManualNote');
        if (woEl) woEl.value = '';
        if (cableEl) cableEl.value = '';
        if (metersEl) metersEl.value = '';
        if (noteEl) noteEl.value = '';
        setWoBomUnit('manual', 'm');
      }
      syncWoBomManualFormMode();
      if (wasEditing && !silent) renderWoBomListTable();
    }

    let _woBomInputMode = 'select';
    function setWoBomInputMode(mode, opts = {}) {
      _woBomInputMode = mode === 'manual' ? 'manual' : 'select';
      if (_woBomInputMode !== 'manual' && _editingWoBomId && !opts.keepEdit) {
        cancelEditWoBom(true);
        renderWoBomListTable();
      }
      const pSel = document.getElementById('bomPanelSelect');
      const pMan = document.getElementById('bomPanelManual');
      const bSel = document.getElementById('btnBomModeSelect');
      const bMan = document.getElementById('btnBomModeManual');
      const activeCls = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-xs transition-all cursor-pointer';
      const idleCls = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 transition-all cursor-pointer';
      if (pSel) pSel.classList.toggle('hidden', _woBomInputMode !== 'select');
      if (pMan) pMan.classList.toggle('hidden', _woBomInputMode !== 'manual');
      if (bSel) bSel.className = _woBomInputMode === 'select' ? activeCls : idleCls;
      if (bMan) bMan.className = _woBomInputMode === 'manual' ? activeCls : idleCls;
      if (_woBomInputMode === 'select') {
        renderWoBomPickerOptions();
      } else if (!opts.keepEdit) {
        setTimeout(() => document.getElementById('bomManualWo')?.focus(), 50);
      }
    }

    function getWoComputedBomInfo(wo) {
      if (!wo) return { cableCode: '', meters: 0 };
      let cableCode = (wo.cableCode || '').trim();
      let meters = Number(wo.totalMeters) || 0;
      if ((!cableCode || meters <= 0) && typeof getBomLookup === 'function') {
        const info = getBomLookup(wo.pn, wo.desc);
        if (!cableCode && info?.cableCode) cableCode = info.cableCode;
        if (meters <= 0 && info?.length > 0 && Number(wo.qty) > 0) {
          meters = Math.round(Number(wo.qty) * Number(info.length) * 10) / 10;
        }
      }
      if (meters <= 0 && Number(wo.qty) > 0 && Number(wo.length) > 0) {
        meters = Math.round(Number(wo.qty) * Number(wo.length) * 10) / 10;
      }
      return { cableCode, meters: Math.round(meters * 10) / 10 };
    }

    function ensureSelectHasOption(selectEl, value, label) {
      if (!selectEl || !value) return;
      const exists = Array.from(selectEl.options).some(o => o.value === value);
      if (!exists) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label || value;
        selectEl.appendChild(opt);
      }
    }

    function renderWoBomPickerOptions() {
      const sel = document.getElementById('bomWoSelect');
      if (!sel) return;
      const kw = (document.getElementById('bomWoSearch')?.value || '').trim().toLowerCase();
      const prevVal = sel.value;
      const allWos = Array.isArray(AppState.wos) ? AppState.wos : [];
      const sig = `${kw}|${allWos.length}|${allWos[0]?.id || ''}:${allWos[0]?.totalMeters || ''}|${allWos[allWos.length - 1]?.id || ''}`;
      if (sel.options.length > 0 && sig === _lastWoBomPickerSig) return;
      _lastWoBomPickerSig = sig;
      const filtered = kw
        ? allWos.filter(w => {
            const hay = `${w.woNumber || ''} ${w.pn || ''} ${w.cableCode || ''} ${w.customer || ''} ${w.desc || ''}`.toLowerCase();
            return hay.includes(kw);
          })
        : allWos;

      sel.innerHTML = '';
      if (filtered.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = allWos.length === 0 ? '-- Chưa có WO trong hệ thống (chuyển sang Nhập tay) --' : '-- Không tìm thấy WO phù hợp --';
        sel.appendChild(opt);
        return;
      }

      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = `-- Chọn 1 WO (${filtered.length} lệnh) --`;
      sel.appendChild(placeholder);

      filtered.slice(0, 200).forEach(w => {
        const info = getWoComputedBomInfo(w);
        const opt = document.createElement('option');
        opt.value = w.id || w.woNumber;
        opt.textContent = `WO ${w.woNumber} · ${info.cableCode || 'Chưa rõ cáp'} · ${info.meters.toLocaleString()}m${w.pn ? ' (' + w.pn + ')' : ''}`;
        sel.appendChild(opt);
      });

      if (prevVal && Array.from(sel.options).some(o => o.value === prevVal)) {
        sel.value = prevVal;
      }
    }

    function onBomWoSelectChange() {
      const val = document.getElementById('bomWoSelect')?.value || '';
      if (!val) return;
      const wo = (AppState.wos || []).find(w => (w.id || w.woNumber) === val);
      if (!wo) return;
      const info = getWoComputedBomInfo(wo);
      const matType = getCurrentStockMaterial();
      const cableEl = document.getElementById('bomSelectCable');
      const metersEl = document.getElementById('bomSelectMeters');
      if (cableEl) {
        if (matType === 'cable') {
          if (info.cableCode) {
            if (cableEl.tagName === 'SELECT') ensureSelectHasOption(cableEl, info.cableCode, info.cableCode);
            cableEl.value = info.cableCode;
          }
        } else {
          // Chế độ Fanout: giữ nguyên mã đang gõ, hoặc lấy mã đang lọc nếu có
          const curFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
          if (!cableEl.value.trim() && curFilter !== 'ALL') {
            cableEl.value = curFilter;
          }
        }
      }
      if (metersEl) {
        metersEl.value = info.meters > 0 ? info.meters : '';
      }
      setWoBomUnit('select', 'm');
      updateWoBomUnitPreview('select');
    }

    function addWoBomFromSelect(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (!AppState.currentUser) {
        showToast('Vui lòng đăng nhập để nhập WO!', '🔒');
        return;
      }
      const materialType = getCurrentStockMaterial();
      const isFanout = materialType === 'fanout';
      const val = document.getElementById('bomWoSelect')?.value || '';
      const wo = (AppState.wos || []).find(w => (w.id || w.woNumber) === val);
      if (!wo) {
        alert('Vui lòng chọn một WO từ danh sách!');
        return;
      }
      const rawCode = (document.getElementById('bomSelectCable')?.value || '').trim();
      const cableCode = isFanout ? rawCode : (rawCode || wo.cableCode || 'CHUA-RO');
      if (isFanout && !cableCode) {
        alert('Vui lòng nhập mã Fanout!');
        return;
      }
      const unit = _woBomUnits.select || 'm';
      const rawQty = Number(document.getElementById('bomSelectMeters')?.value);
      if (!rawQty || rawQty <= 0 || !Number.isFinite(rawQty)) {
        alert(`Vui lòng nhập chiều dài BOM (${unit}) hợp lệ (> 0)!`);
        return;
      }
      const inputQty = normalizeWoBomInputQty(rawQty);
      const meters = convertWoBomToMeters(rawQty, unit);

      const wasKnownCode = getKnownMaterialCodes(materialType).some(c => c.code.toLowerCase() === cableCode.toLowerCase());
      const createdBy = (AppState.currentUser?.username || '').trim();
      const createdByName = (AppState.currentUser?.name || createdBy).trim();
      if (!Array.isArray(AppState.stockWoBomList)) AppState.stockWoBomList = [];
      AppState.stockWoBomList.push({
        id: 'wb_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        materialType,
        woNumber: String(wo.woNumber || '').trim(),
        pn: String(wo.pn || '').trim(),
        cableCode,
        meters,
        inputQty,
        inputUnit: unit,
        source: 'select',
        note: wo.pn ? `P/N: ${wo.pn}` : '',
        createdBy,
        createdByName,
        addedAt: getLocalTodayISO()
      });

      const sel = document.getElementById('bomWoSelect');
      const metersEl = document.getElementById('bomSelectMeters');
      if (sel) sel.value = '';
      if (metersEl) metersEl.value = '';
      updateWoBomUnitPreview('select');

      renderStockCompareTable();
      renderWoBomListTable();
      if (typeof updateKPIs === 'function') updateKPIs();
      if (!wasKnownCode && typeof renderCableDropdowns === 'function') renderCableDropdowns();
      scheduleStockPersist(0);
      showToast(`Đã thêm WO ${wo.woNumber} (${meters.toLocaleString()}m${unit === 'ft' ? ` · ${inputQty.toLocaleString()} ft` : ''} · ${cableCode}) vào List BOM ${isFanout ? 'Fanout' : 'Cáp'}`, '📋');
    }

    function addWoBomManual(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (!AppState.currentUser) {
        showToast('Vui lòng đăng nhập để nhập WO!', '🔒');
        return;
      }
      const materialType = getCurrentStockMaterial();
      const isFanout = materialType === 'fanout';
      const woNumber = (document.getElementById('bomManualWo')?.value || '').trim();
      const cableCode = (document.getElementById('bomManualCable')?.value || '').trim();
      const unit = _woBomUnits.manual || 'm';
      const rawQty = Number(document.getElementById('bomManualMeters')?.value);
      const note = (document.getElementById('bomManualNote')?.value || '').trim();

      if (!woNumber) {
        alert('Vui lòng nhập số WO!');
        return;
      }
      if (!cableCode) {
        alert(`Vui lòng nhập mã ${isFanout ? 'Fanout' : 'cáp'}!`);
        return;
      }
      if (!rawQty || rawQty <= 0 || !Number.isFinite(rawQty)) {
        alert(`Vui lòng nhập chiều dài (${unit}) hợp lệ (> 0)!`);
        return;
      }
      const inputQty = normalizeWoBomInputQty(rawQty);
      const meters = convertWoBomToMeters(rawQty, unit);
      const wasKnownCode = getKnownMaterialCodes(materialType).some(c => c.code.toLowerCase() === cableCode.toLowerCase());

      if (_editingWoBomId) {
        const list = AppState.stockWoBomList || [];
        const item = list.find(x => x.id === _editingWoBomId);
        if (!item) {
          cancelEditWoBom();
          showToast('WO này không còn tồn tại trong danh sách.', '⚠️');
          return;
        }
        if (!canModifyStockItem(item)) {
          cancelEditWoBom();
          showToast('Chỉ người tạo WO này hoặc Admin mới có quyền sửa/xóa!', '🔒');
          return;
        }
        item.woNumber = woNumber;
        item.cableCode = cableCode;
        item.meters = meters;
        item.inputQty = inputQty;
        item.inputUnit = unit;
        item.note = note;

        _editingWoBomId = null;
        const woEl = document.getElementById('bomManualWo');
        const cableEl = document.getElementById('bomManualCable');
        const metersEl = document.getElementById('bomManualMeters');
        const noteEl = document.getElementById('bomManualNote');
        if (woEl) woEl.value = '';
        if (cableEl) cableEl.value = '';
        if (metersEl) metersEl.value = '';
        if (noteEl) noteEl.value = '';
        setWoBomUnit('manual', 'm');
        syncWoBomManualFormMode();

        renderStockCompareTable();
        renderWoBomListTable();
        if (typeof updateKPIs === 'function') updateKPIs();
        if (!wasKnownCode && typeof renderCableDropdowns === 'function') renderCableDropdowns();
        scheduleStockPersist(0);
        showToast(`Đã cập nhật WO ${woNumber} → ${meters.toLocaleString()}m${unit === 'ft' ? ` (${inputQty.toLocaleString()} ft)` : ''}`, '✓');
        return;
      }

      const createdBy = (AppState.currentUser?.username || '').trim();
      const createdByName = (AppState.currentUser?.name || createdBy).trim();
      if (!Array.isArray(AppState.stockWoBomList)) AppState.stockWoBomList = [];
      AppState.stockWoBomList.push({
        id: 'wb_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        materialType,
        woNumber,
        pn: '',
        cableCode,
        meters,
        inputQty,
        inputUnit: unit,
        source: 'manual',
        note,
        createdBy,
        createdByName,
        addedAt: getLocalTodayISO()
      });

      document.getElementById('bomManualWo').value = '';
      document.getElementById('bomManualMeters').value = '';
      document.getElementById('bomManualNote').value = '';
      updateWoBomUnitPreview('manual');
      document.getElementById('bomManualWo')?.focus();

      renderStockCompareTable();
      renderWoBomListTable();
      if (typeof updateKPIs === 'function') updateKPIs();
      if (!wasKnownCode && typeof renderCableDropdowns === 'function') renderCableDropdowns();
      scheduleStockPersist(0);
      showToast(`Đã thêm WO ${woNumber} (${meters.toLocaleString()}m${unit === 'ft' ? ` · ${inputQty.toLocaleString()} ft` : ''} · ${cableCode}) vào List BOM ${isFanout ? 'Fanout' : 'Cáp'}`, '📋');
    }

    function editWoBomItem(id) {
      const list = AppState.stockWoBomList || [];
      const item = list.find(x => x.id === id);
      if (!item) return;
      if (!canModifyStockItem(item)) {
        showToast('Chỉ người tạo WO này hoặc Admin mới có quyền sửa/xóa!', '🔒');
        return;
      }
      _editingWoBomId = item.id;
      setWoBomInputMode('manual', { keepEdit: true });

      const woEl = document.getElementById('bomManualWo');
      const cableEl = document.getElementById('bomManualCable');
      const metersEl = document.getElementById('bomManualMeters');
      const noteEl = document.getElementById('bomManualNote');
      if (woEl) woEl.value = item.woNumber || '';
      if (cableEl) cableEl.value = item.cableCode || '';
      if (noteEl) noteEl.value = item.note || '';

      const origUnit = item.inputUnit === 'ft' && Number(item.inputQty) > 0 ? 'ft' : 'm';
      setWoBomUnit('manual', origUnit);
      if (metersEl) metersEl.value = origUnit === 'ft' ? item.inputQty : item.meters;

      updateWoBomUnitPreview('manual');
      syncWoBomManualFormMode();
      renderWoBomListTable();

      const form = document.getElementById('bomPanelManual');
      if (form && typeof form.scrollIntoView === 'function') {
        form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      setTimeout(() => {
        const el = document.getElementById('bomManualMeters');
        if (el) {
          el.focus();
          if (typeof el.select === 'function') el.select();
        }
      }, 40);
    }

    function deleteEditingWoBomItem() {
      if (!_editingWoBomId) return;
      deleteWoBomItem(_editingWoBomId);
    }

    async function deleteWoBomItem(id) {
      const list = AppState.stockWoBomList || [];
      const item = list.find(x => x.id === id);
      if (!item) return;
      if (!canModifyStockItem(item)) {
        showToast('Chỉ người tạo WO này hoặc Admin mới có quyền sửa/xóa!', '🔒');
        return;
      }
      const ok = await openConfirmDialog({
        title: `Chuyển WO ${item.woNumber} vào Thùng rác?`,
        subtitle: `Bạn vẫn có thể khôi phục lại dòng WO BOM này trong ${STOCK_TRASH_RETENTION_DAYS} ngày từ Thùng rác.`,
        itemHtml: `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="font-bold font-mono text-slate-800 dark:text-slate-100">WO ${escapeHtml(item.woNumber || '-')} • Mã: ${escapeHtml(item.cableCode || '-')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">BOM: ${Number(item.meters || 0).toLocaleString()}m${item.inputUnit === 'ft' && Number(item.inputQty) > 0 ? ` (${Number(item.inputQty).toLocaleString()} ft)` : ''}</div>
          </div>
        `,
        confirmText: '🗑️ Chuyển vào Thùng rác',
        confirmIcon: '📋',
        confirmType: 'danger'
      });
      if (!ok) return;
      const trashIds = pushToStockTrash([{ trashType: 'woBom', materialType: getStockItemType(item), data: item }]);
      if (_editingWoBomId === id) cancelEditWoBom(true);
      AppState.stockWoBomList = list.filter(x => x.id !== id);
      syncStockTrashBadge();
      renderStockCompareTable();
      renderWoBomListTable();
      if (typeof updateKPIs === 'function') updateKPIs();
      scheduleStockPersist(0);
      showUndoSnackbar(`Đã chuyển WO ${item.woNumber} (${item.cableCode}) vào Thùng rác`, trashIds);
    }

    async function clearAllWoBomList() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ Admin mới có quyền xóa sạch List WO BOM!', '🔒');
        return;
      }
      const list = AppState.stockWoBomList || [];
      if (list.length === 0) {
        showToast('List WO BOM hiện đang trống.', 'ℹ️');
        return;
      }
      const ok = await openConfirmDialog({
        title: 'Chuyển toàn bộ List WO BOM vào Thùng rác?',
        subtitle: `Toàn bộ ${list.length} WO sẽ được chuyển vào Thùng rác và vẫn có thể khôi phục trong ${STOCK_TRASH_RETENTION_DAYS} ngày.`,
        confirmText: '🗑️ Chuyển Vào Thùng Rác',
        confirmIcon: '📋',
        confirmType: 'danger'
      });
      if (!ok) return;
      const trashIds = pushToStockTrash(list.map(x => ({ trashType: 'woBom', materialType: getStockItemType(x), data: x })));
      AppState.stockWoBomList = [];
      cancelEditWoBom(true);
      syncStockTrashBadge();
      saveState();
      showUndoSnackbar(`Đã chuyển ${list.length} WO vào Thùng rác`, trashIds);
    }

    function renderStockCompareTable() {
      const tbody = document.getElementById('stockCompareBody');
      const badge = document.getElementById('badgeCompareCableCount');
      if (!tbody) return;

      syncStockMaterialLabels();
      const matType = getCurrentStockMaterial();
      const isFanout = matType === 'fanout';
      const selectedFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
      const stockAll = (Array.isArray(AppState.stock) ? AppState.stock : []).filter(s => getStockItemType(s) === matType);
      const bomAll = (Array.isArray(AppState.stockWoBomList) ? AppState.stockWoBomList : []).filter(b => getStockItemType(b) === matType);

      const byCode = new Map();
      const ensure = (code) => {
        const key = (code || 'CHUA-RO').trim();
        if (!byCode.has(key)) byCode.set(key, { code: key, received: 0, receiveCount: 0, bom: 0, woCount: 0 });
        return byCode.get(key);
      };

      stockAll.forEach(s => {
        if (selectedFilter !== 'ALL' && s.cableCode !== selectedFilter) return;
        const row = ensure(s.cableCode);
        row.received += Number(s.totalMeters || 0);
        row.receiveCount += 1;
      });
      bomAll.forEach(b => {
        if (selectedFilter !== 'ALL' && b.cableCode !== selectedFilter) return;
        const row = ensure(b.cableCode);
        row.bom += Number(b.meters || 0);
        row.woCount += 1;
      });

      const rows = Array.from(byCode.values()).sort((a, b) => (a.received - a.bom) - (b.received - b.bom));
      if (badge) badge.textContent = `${rows.length} mã`;

      if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-400">Chưa có dữ liệu nhận ${isFanout ? 'Fanout' : 'cáp'} hoặc List WO BOM để đối chiếu.</td></tr>`;
        return;
      }

      const catalogMap = isFanout ? new Map() : new Map((AppState.cableCatalog || []).map(c => [c.code, c.name]));

      tbody.innerHTML = rows.map(r => {
        const diff = Math.round((r.received - r.bom) * 10) / 10;
        const pct = r.bom > 0 ? Math.min(100, Math.round((r.received / r.bom) * 100)) : (r.received > 0 ? 100 : 0);
        const cableName = catalogMap.get(r.code) || '';
        const diffHtml = diff < 0
          ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">Thiếu ${Math.abs(diff).toLocaleString()} m</span>`
          : `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">${diff === 0 ? '✓ Đủ' : 'Dư +' + diff.toLocaleString() + ' m'}</span>`;
        const barColor = diff < 0 ? (pct >= 70 ? 'bg-amber-500' : 'bg-rose-500') : 'bg-emerald-500';
        const codeColorCls = isFanout ? 'text-violet-700 dark:text-violet-300' : 'text-blue-700 dark:text-sky-300';
        const rowClickAttr = r.receiveCount > 0
          ? `data-focus-code="${escapeHtml(r.code)}" onclick="focusStockCableGroup(this.dataset.focusCode)" title="Bấm để mở chi tiết các đợt nhận của mã ${escapeHtml(r.code)}"`
          : '';
        return `
          <tr ${rowClickAttr} class="${r.receiveCount > 0 ? 'cursor-pointer ' : ''}hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
            <td class="px-4 py-2.5">
              <div class="font-mono font-bold ${codeColorCls}">${escapeHtml(r.code)}</div>
              ${cableName ? `<div class="text-[11px] text-slate-400 truncate max-w-[240px]" title="${escapeHtml(cableName)}">${escapeHtml(cableName)}</div>` : ''}
            </td>
            <td class="px-4 py-2.5 text-right font-mono font-bold text-slate-800">
              ${(Math.round(r.bom * 10) / 10).toLocaleString()} m
              <div class="text-[10px] font-sans font-normal text-slate-400">${r.woCount} WO</div>
            </td>
            <td class="px-4 py-2.5 text-right font-mono font-bold text-emerald-600">
              ${(Math.round(r.received * 10) / 10).toLocaleString()} m
              <div class="text-[10px] font-sans font-normal text-slate-400">${r.receiveCount} đợt nhận</div>
            </td>
            <td class="px-4 py-2.5 text-right font-mono">${diffHtml}</td>
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-2">
                <div class="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div class="h-full rounded-full ${barColor} transition-all" style="width:${pct}%"></div>
                </div>
                <span class="font-mono font-bold text-[11px] w-10 text-right">${pct}%</span>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    function renderDailyReceiveList() {
      const container = document.getElementById('dailyReceiveList');
      const badge = document.getElementById('badgeDailyReceiveCount');
      const toggleAllBtn = document.getElementById('btnToggleAllStockGroups');
      if (!container) return;

      const matType = getCurrentStockMaterial();
      const isFanout = matType === 'fanout';
      const selectedFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
      const dateMode = document.getElementById('filterStockDateMode')?.value || 'ALL';
      const exactDate = document.getElementById('filterStockExactDate')?.value || getLocalTodayISO();
      const todayISO = getLocalTodayISO();
      const catalogMap = isFanout ? new Map() : new Map((AppState.cableCatalog || []).map(c => [String(c.code || '').toLowerCase(), c.name || '']));
      const searchKw = _dailyReceiveSearch;

      let items = (Array.isArray(AppState.stock) ? AppState.stock : []).filter(s => getStockItemType(s) === matType);
      if (selectedFilter !== 'ALL') {
        items = items.filter(s => s.cableCode === selectedFilter);
      }
      if (dateMode === 'TODAY') {
        items = items.filter(s => s.date === todayISO);
      } else if (dateMode === 'DATE' && exactDate) {
        items = items.filter(s => s.date === exactDate);
      }
      if (searchKw) {
        items = items.filter(s => {
          const desc = catalogMap.get(String(s.cableCode || '').toLowerCase()) || '';
          const hay = `${s.cableCode || ''} ${desc} ${s.receiver || ''} ${s.note || ''} ${s.lotId || ''}`.toLowerCase();
          return hay.includes(searchKw);
        });
      }

      const uniqueCodes = new Set(items.map(s => String(s.cableCode || 'CHUA-RO').trim().toLowerCase()));
      if (badge) {
        badge.textContent = items.length > 0
          ? `${items.length} đợt · ${uniqueCodes.size} mã`
          : '0 đợt';
      }

      if (items.length === 0) {
        _currentVisibleStockGroupKeys = [];
        if (toggleAllBtn) toggleAllBtn.classList.add('hidden');
        container.innerHTML = `<div class="text-center py-8 text-xs text-slate-400">${searchKw ? `Không tìm thấy đợt nhận nào khớp "${escapeHtml(searchKw)}".` : `Chưa có đợt nhận ${isFanout ? 'Fanout' : 'cáp'} nào phù hợp bộ lọc. Hãy nhập ở form phía trên.`}</div>`;
        return;
      }

      const codeBadgeCls = isFanout
        ? 'px-2 py-0.5 rounded bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 font-mono font-bold text-[11px]'
        : 'px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-sky-300 font-mono font-bold text-[11px]';

      const sortByRecent = (a, b) => {
        const ra = String(a.receivedAt || a.date || '');
        const rb = String(b.receivedAt || b.date || '');
        if (rb !== ra) return rb.localeCompare(ra);
        return String(b.id || '').localeCompare(String(a.id || ''));
      };

      const renderItemRow = (item, showCodeBadge) => {
        const desc = catalogMap.get(String(item.cableCode || '').toLowerCase()) || '';
        const receiver = (item.receiver || '').trim();
        const shortDT = formatShortStockDateTime(item.receivedAt, item.date);
        const canModify = canModifyStockItem(item);
        const isMine = Boolean(item.createdBy && AppState.currentUser?.username && String(item.createdBy).toLowerCase() === String(AppState.currentUser.username).toLowerCase());
        const isNew = Boolean(_lastJustAddedStockId && item.id === _lastJustAddedStockId);
        const hasThumb = Boolean(item.photoUrl || (window._stockPhotoCache && window._stockPhotoCache[item.id]));
        const photoBtnCls = hasThumb
          ? 'inline-flex items-center gap-1 pr-2 pl-0.5 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold cursor-pointer transition-colors'
          : 'px-2 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-bold cursor-pointer transition-colors';
        return `
          <div data-stock-card="${escapeHtml(item.id)}" class="${isNew ? 'stock-card-enter ' : ''}flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-slate-900/60 text-xs">
            <div class="min-w-0 flex-1 space-y-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                ${shortDT ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-bold text-[10px]">🕒 ${escapeHtml(shortDT)}</span>` : ''}
                ${showCodeBadge ? `<span class="${codeBadgeCls}">${escapeHtml(item.cableCode || '-')}</span>` : ''}
                ${showCodeBadge && desc ? `<span class="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate max-w-full sm:max-w-[230px]" title="${escapeHtml(desc)}">${escapeHtml(desc)}</span>` : ''}
                ${receiver ? `<span class="text-[11px] font-semibold text-slate-600 dark:text-slate-300">👤 ${escapeHtml(receiver)}${isMine ? ' <span class="text-[9px] text-blue-600 dark:text-sky-300 font-bold">(Tôi)</span>' : ''}</span>` : ''}
              </div>
              ${item.note ? `<div class="text-[11px] text-slate-400 truncate max-w-[340px]" title="${escapeHtml(item.note)}">• ${escapeHtml(item.note)}</div>` : ''}
            </div>
            <div class="flex items-center justify-between sm:justify-end gap-2 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-200/50 dark:border-slate-700/50 shrink-0">
              <div class="flex items-center gap-1.5">
                ${(item.hasPhoto || item.photoUrl) ? `<button type="button" data-stock-photo-btn="${escapeHtml(item.id)}" onclick="openStockPhotoViewer('${escapeHtml(item.id)}')" class="${photoBtnCls}" title="Xem ảnh nhận ${isFanout ? 'Fanout' : 'cáp'}">${buildStockPhotoButtonInner(item)}</button>` : ''}
                <span class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-sm sm:text-xs">+${Number(item.totalMeters || 0).toLocaleString()} m</span>
                ${item.inputUnit === 'ft' && Number(item.inputQty) > 0 ? `<span class="px-1.5 py-0.2 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-700/70 font-mono font-bold text-[10px]" title="Nhập theo đơn vị feet">${Number(item.inputQty).toLocaleString()} ft</span>` : ''}
              </div>
              <div class="flex items-center gap-1">
                ${canModify
                  ? `<button type="button" onclick="editStock('${escapeHtml(item.id)}')" class="px-2 py-1 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer text-xs font-semibold transition-colors" title="Chỉnh sửa đợt nhận / xóa vào Thùng rác">✏️</button>`
                  : `<span class="text-[11px] text-slate-400 px-1" title="Chỉ người tạo phiếu hoặc Admin mới sửa/xóa được">🔒</span>`}
              </div>
            </div>
          </div>
        `;
      };

      const prevScrollTop = container.scrollTop;
      const groups = new Map();

      if (_dailyReceiveViewMode === 'code') {
        items.forEach(item => {
          const code = String(item.cableCode || 'CHUA-RO').trim();
          const key = `code::${code.toLowerCase()}`;
          if (!groups.has(key)) groups.set(key, { key, code, items: [] });
          groups.get(key).items.push(item);
        });
        const sortedGroups = Array.from(groups.values()).map(g => {
          g.items.sort(sortByRecent);
          g.latest = String(g.items[0]?.receivedAt || g.items[0]?.date || '');
          g.totalMeters = Math.round(g.items.reduce((sum, x) => sum + Number(x.totalMeters || 0), 0) * 10) / 10;
          g.photoCount = g.items.filter(x => x.hasPhoto || x.photoUrl).length;
          g.totalFt = g.items.reduce((sum, x) => sum + (x.inputUnit === 'ft' && Number(x.inputQty) > 0 ? Number(x.inputQty) : 0), 0);
          return g;
        }).sort((a, b) => b.latest.localeCompare(a.latest));

        _currentVisibleStockGroupKeys = sortedGroups.map(g => g.key);
        const anyOpen = _currentVisibleStockGroupKeys.some(k => _expandedStockGroups.has(k));
        if (toggleAllBtn) {
          toggleAllBtn.classList.toggle('hidden', sortedGroups.length === 0);
          toggleAllBtn.textContent = anyOpen ? 'Thu gọn hết' : 'Mở tất cả';
        }

        container.innerHTML = sortedGroups.map(g => {
          const hasJustAdded = Boolean(_lastJustAddedStockId && g.items.some(x => x.id === _lastJustAddedStockId));
          const isOpen = _expandedStockGroups.has(g.key) || Boolean(searchKw) || hasJustAdded;
          const desc = catalogMap.get(g.code.toLowerCase()) || '';
          const latestLabel = formatShortStockDateTime(g.items[0]?.receivedAt, g.items[0]?.date);
          const groupBorder = isOpen
            ? (isFanout ? 'border-violet-300 dark:border-violet-700/80 bg-violet-50/30 dark:bg-violet-950/15' : 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/30 dark:bg-emerald-950/15')
            : 'border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-700';

          return `
            <div data-stock-group="${escapeHtml(g.key)}" class="rounded-2xl border ${groupBorder} transition-colors overflow-hidden">
              <button type="button" data-stock-group="${escapeHtml(g.key)}" onclick="toggleStockGroup(this.dataset.stockGroup)" class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer">
                <div class="min-w-0 flex-1 space-y-0.5">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="text-slate-400 text-xs w-3.5 inline-block transition-transform">${isOpen ? '▾' : '▸'}</span>
                    <span class="${codeBadgeCls}">${escapeHtml(g.code)}</span>
                    ${desc ? `<span class="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate max-w-[200px] sm:max-w-[280px]" title="${escapeHtml(desc)}">${escapeHtml(desc)}</span>` : ''}
                  </div>
                  <div class="pl-5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    <span class="font-bold">${g.items.length} đợt</span>
                    ${g.photoCount > 0 ? `<span>· 📷 ${g.photoCount} ảnh</span>` : ''}
                    ${latestLabel ? `<span>· Gần nhất ${escapeHtml(latestLabel)}</span>` : ''}
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <div class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">+${g.totalMeters.toLocaleString()} m</div>
                  ${g.totalFt > 0 ? `<div class="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">${Math.round(g.totalFt).toLocaleString()} ft</div>` : ''}
                </div>
              </button>
              ${isOpen ? `<div class="px-3 pb-3 pt-1 space-y-1.5 border-t border-slate-200/60 dark:border-slate-700/60">${g.items.map(it => renderItemRow(it, false)).join('')}</div>` : ''}
            </div>
          `;
        }).join('');
      } else {
        items.forEach(item => {
          const d = item.date || '0000-00-00';
          const key = `date::${d}`;
          if (!groups.has(key)) groups.set(key, { key, dateKey: d, items: [] });
          groups.get(key).items.push(item);
        });
        const sortedDates = Array.from(groups.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
        _currentVisibleStockGroupKeys = sortedDates.map(g => g.key);
        const anyOpen = _currentVisibleStockGroupKeys.some(k => _expandedStockGroups.has(k));
        if (toggleAllBtn) {
          toggleAllBtn.classList.toggle('hidden', sortedDates.length === 0);
          toggleAllBtn.textContent = anyOpen ? 'Thu gọn hết' : 'Mở tất cả';
        }

        container.innerHTML = sortedDates.map(g => {
          const dayItems = [...g.items].sort(sortByRecent);
          const dayTotal = Math.round(dayItems.reduce((sum, x) => sum + Number(x.totalMeters || 0), 0) * 10) / 10;
          const dayCodes = new Set(dayItems.map(x => String(x.cableCode || '').trim().toLowerCase())).size;
          const label = g.dateKey === '0000-00-00' ? 'Chưa rõ ngày' : formatStockDateVN(g.dateKey);
          const isToday = g.dateKey === todayISO;
          const hasJustAdded = Boolean(_lastJustAddedStockId && dayItems.some(x => x.id === _lastJustAddedStockId));
          const isOpen = _expandedStockGroups.has(g.key) || Boolean(searchKw) || hasJustAdded;

          return `
            <div data-stock-group="${escapeHtml(g.key)}" class="rounded-2xl border ${isToday ? 'border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30'} overflow-hidden">
              <button type="button" data-stock-group="${escapeHtml(g.key)}" onclick="toggleStockGroup(this.dataset.stockGroup)" class="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-left cursor-pointer">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-slate-400 text-xs w-3.5 inline-block">${isOpen ? '▾' : '▸'}</span>
                  <span class="font-extrabold ${isToday ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'} truncate">📅 ${escapeHtml(label)}</span>
                </div>
                <span class="font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">${dayItems.length} đợt · ${dayCodes} mã · ${dayTotal.toLocaleString()} m</span>
              </button>
              ${isOpen ? `<div class="px-3 pb-3 pt-1 space-y-1.5 border-t border-slate-200/60 dark:border-slate-700/60">${dayItems.map(it => renderItemRow(it, true)).join('')}</div>` : ''}
            </div>
          `;
        }).join('');
      }
      container.scrollTop = _lastJustAddedStockId ? 0 : prevScrollTop;
    }

    function renderWoBomListTable() {
      const tbody = document.getElementById('woBomTableBody');
      const totalMetersEl = document.getElementById('woBomTotalMeters');
      const totalCountEl = document.getElementById('woBomTotalCount');
      const badge = document.getElementById('badgeWoBomCount');
      if (!tbody) return;

      const matType = getCurrentStockMaterial();
      const isFanout = matType === 'fanout';
      const selectedFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
      const allList = (Array.isArray(AppState.stockWoBomList) ? AppState.stockWoBomList : []).filter(x => getStockItemType(x) === matType);
      const items = selectedFilter === 'ALL' ? allList : allList.filter(x => x.cableCode === selectedFilter);

      const totalMeters = Math.round(items.reduce((sum, x) => sum + Number(x.meters || 0), 0) * 10) / 10;
      if (totalMetersEl) totalMetersEl.textContent = `${totalMeters.toLocaleString()} m`;
      if (totalCountEl) totalCountEl.textContent = items.length;
      if (badge) badge.textContent = `${items.length} WO`;

      if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-slate-400">Chưa có WO nào trong List BOM ${isFanout ? 'Fanout' : 'Cáp'}. Chọn theo WO hoặc nhập tay ở khung trên.</td></tr>`;
        return;
      }

      const codeBadgeCls = isFanout
        ? 'px-2 py-0.5 rounded bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 font-mono font-bold text-[11px]'
        : 'px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-sky-300 font-mono font-bold text-[11px]';
      tbody.innerHTML = items.map((item, idx) => {
        const canModify = canModifyStockItem(item);
        const isMine = Boolean(item.createdBy && AppState.currentUser?.username && String(item.createdBy).toLowerCase() === String(AppState.currentUser.username).toLowerCase());
        const isEditing = Boolean(_editingWoBomId && item.id === _editingWoBomId);
        return `
        <tr class="${isEditing ? 'bg-amber-50/80 dark:bg-amber-950/30 ring-1 ring-inset ring-amber-300 dark:ring-amber-700' : 'hover:bg-slate-50'} transition-colors">
          <td class="px-3.5 py-2.5 text-center font-mono text-slate-400">${idx + 1}</td>
          <td class="px-3.5 py-2.5">
            <div class="font-mono font-bold text-slate-900">${escapeHtml(item.woNumber)}</div>
            ${item.note ? `<div class="text-[10px] text-slate-400 truncate max-w-[160px]" title="${escapeHtml(item.note)}">${escapeHtml(item.note)}</div>` : ''}
            ${item.createdByName ? `<div class="text-[10px] text-slate-400 truncate max-w-[160px]">👤 ${escapeHtml(item.createdByName)}${isMine ? ' <span class="text-[9px] text-blue-600 dark:text-sky-300 font-bold">(Tôi)</span>' : ''}</div>` : ''}
          </td>
          <td class="px-3.5 py-2.5">
            <span class="${codeBadgeCls}">${escapeHtml(item.cableCode || '-')}</span>
          </td>
          <td class="px-3.5 py-2.5 text-right font-mono">
            <div class="font-extrabold text-blue-700 dark:text-sky-300">${Number(item.meters || 0).toLocaleString()} m</div>
            ${item.inputUnit === 'ft' && Number(item.inputQty) > 0 ? `<div class="text-[10px] font-semibold text-amber-600 dark:text-amber-400">(${Number(item.inputQty).toLocaleString()} ft)</div>` : ''}
          </td>
          <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
            ${canModify ? `
              <button type="button" onclick="editWoBomItem('${escapeHtml(item.id)}')" class="px-2 py-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors" title="Chỉnh sửa hoặc xóa vào Thùng rác">✏️</button>
            ` : '<span class="text-[11px] text-slate-400" title="Chỉ người tạo hoặc Admin mới sửa/xóa được">🔒</span>'}
          </td>
        </tr>
      `;
      }).join('');
    }

    window.getLocalTodayISO = getLocalTodayISO;
    window.getLocalNowDateTimeISO = getLocalNowDateTimeISO;
    window.onStockDateFilterChange = onStockDateFilterChange;
    window.quickAddDailyCableReceive = quickAddDailyCableReceive;
    window.setWoBomInputMode = setWoBomInputMode;
    window.renderWoBomPickerOptions = renderWoBomPickerOptions;
    window.onBomWoSelectChange = onBomWoSelectChange;
    window.addWoBomFromSelect = addWoBomFromSelect;
    window.addWoBomManual = addWoBomManual;
    window.setWoBomUnit = setWoBomUnit;
    window.updateWoBomUnitPreview = updateWoBomUnitPreview;
    window.editWoBomItem = editWoBomItem;
    window.editWoBomMeters = editWoBomItem;
    window.cancelEditWoBom = cancelEditWoBom;
    window.deleteWoBomItem = deleteWoBomItem;
    window.deleteEditingWoBomItem = deleteEditingWoBomItem;
    window.deleteStockFromModal = deleteStockFromModal;
    window.clearAllWoBomList = clearAllWoBomList;
    window.setDailyReceiveViewMode = setDailyReceiveViewMode;
    window.onDailyReceiveSearchInput = onDailyReceiveSearchInput;
    window.clearDailyReceiveSearch = clearDailyReceiveSearch;
    window.toggleStockGroup = toggleStockGroup;
    window.toggleAllStockGroups = toggleAllStockGroups;
    window.focusStockCableGroup = focusStockCableGroup;
    window.openStockTrashModal = openStockTrashModal;
    window.setStockTrashFilter = setStockTrashFilter;
    window.renderStockTrashList = renderStockTrashList;
    window.restoreStockTrashEntries = restoreStockTrashEntries;
    window.restoreStockTrashItem = restoreStockTrashItem;
    window.restoreAllStockTrash = restoreAllStockTrash;
    window.permanentlyDeleteTrashItem = permanentlyDeleteTrashItem;
    window.emptyStockTrash = emptyStockTrash;
    window.triggerUndoLastTrash = triggerUndoLastTrash;
    window.hideUndoSnackbar = hideUndoSnackbar;
    window.syncStockTrashBadge = syncStockTrashBadge;
    window.renderStockCompareTable = renderStockCompareTable;
    window.renderDailyReceiveList = renderDailyReceiveList;
    window.renderWoBomListTable = renderWoBomListTable;

    // ==========================================
    // LƯU & XEM ẢNH NHẬN CÁP (NÉN CANVAS + INDEXEDDB + FIRESTORE)
    // ==========================================
    window._stockPhotoCache = window._stockPhotoCache || {};
    let _quickReceivePhotoDataUrl = null;
    let _modalStockPhotoDataUrl = null;
    let _modalStockPhotoRemoved = false;

    function openStockPhotoDB() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') { resolve(null); return; }
        const req = indexedDB.open('WebCatCapStockPhotos', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
    }

    async function idbGetPhoto(id) {
      try {
        const db = await openStockPhotoDB();
        if (!db) return null;
        return await new Promise(resolve => {
          const tx = db.transaction('photos', 'readonly');
          const req = tx.objectStore('photos').get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      } catch (e) { return null; }
    }

    async function idbSetPhoto(id, dataUrl) {
      try {
        const db = await openStockPhotoDB();
        if (!db) return;
        await new Promise(resolve => {
          const tx = db.transaction('photos', 'readwrite');
          tx.objectStore('photos').put(dataUrl, id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch (e) {}
    }

    async function idbDeletePhoto(id) {
      try {
        const db = await openStockPhotoDB();
        if (!db) return;
        await new Promise(resolve => {
          const tx = db.transaction('photos', 'readwrite');
          tx.objectStore('photos').delete(id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      } catch (e) {}
    }

    function compressStockPhotoFile(file, maxSide = 1280, quality = 0.8) {
      return new Promise((resolve, reject) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
          reject(new Error('Vui lòng chọn tệp hình ảnh hợp lệ!'));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Không đọc được tệp ảnh!'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Ảnh không hợp lệ!'));
          img.onload = () => {
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > maxSide || h > maxSide) {
              if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
              else { w = Math.round((w * maxSide) / h); h = maxSide; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            const sizeKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
            resolve({ dataUrl, sizeKb });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function buildUniqueStockPhotoId(meta = {}) {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const dateStr = (meta.date ? String(meta.date).replace(/[^0-9]/g, '') : `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`).slice(0, 8);
      const timeStr = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const clean = (s) => String(s || '').trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
      const prefix = meta.materialType === 'fanout' ? 'nhan-fanout' : 'nhan-cap';
      const cable = clean(meta.cableCode) || (meta.materialType === 'fanout' ? 'fanout' : 'cap');
      const lot = clean(meta.lotId) || 'lot';
      const rand = Math.random().toString(36).slice(2, 6);
      return `${prefix}_${dateStr}_${timeStr}_${cable}_${lot}_${rand}`;
    }

    function getCloudinaryThumbUrl(url) {
      if (!url || typeof url !== 'string') return '';
      if (url.includes('/image/upload/')) {
        return url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_80,h_80,c_fill/');
      }
      return url;
    }

    function dataUrlToBlob(dataUrl) {
      const parts = dataUrl.split(',');
      const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
      const bin = atob(parts[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    }

    async function uploadStockPhotoToCloudinary(dataUrl, meta = {}) {
      const cloudName = (AppState.settings?.cloudinaryCloudName || '').trim();
      const uploadPreset = (AppState.settings?.cloudinaryUploadPreset || '').trim();
      if (!cloudName || !uploadPreset) return null;

      const folder = (AppState.settings?.cloudinaryFolder || 'web-cat-cap/nhan-cap').trim();
      const uniqueId = buildUniqueStockPhotoId(meta);
      const blob = dataUrlToBlob(dataUrl);

      const formData = new FormData();
      // Đặt tên file mới duy nhất (tránh trùng image.jpg trên iPhone Safari)
      formData.append('file', blob, `${uniqueId}.jpg`);
      formData.append('upload_preset', uploadPreset);
      formData.append('public_id', uniqueId);
      if (folder) formData.append('folder', folder);

      const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
      const resp = await fetch(endpoint, { method: 'POST', body: formData });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.secure_url) {
        throw new Error(json?.error?.message || `Cloudinary HTTP ${resp.status}`);
      }
      return { photoUrl: json.secure_url, photoPublicId: json.public_id || uniqueId };
    }

    async function saveStockPhoto(stockId, dataUrl, meta = {}) {
      if (!stockId || !dataUrl) return null;
      window._stockPhotoCache[stockId] = dataUrl;
      await idbSetPhoto(stockId, dataUrl);

      // Ưu tiên upload lên Cloudinary nếu đã cấu hình Cloud Name & Upload Preset
      const hasCloudinary = Boolean((AppState.settings?.cloudinaryCloudName || '').trim() && (AppState.settings?.cloudinaryUploadPreset || '').trim());
      if (hasCloudinary) {
        try {
          const uploaded = await uploadStockPhotoToCloudinary(dataUrl, meta);
          if (uploaded?.photoUrl) {
            window._stockPhotoCache[stockId] = uploaded.photoUrl;
            return uploaded;
          }
        } catch (err) {
          console.warn('Upload Cloudinary thất bại, chuyển sang lưu dự phòng Firestore/IndexedDB:', err);
          showToast(`Cloudinary lỗi (${err.message}), đã lưu ảnh dự phòng trên Firestore.`, '⚠️');
        }
      }

      if (typeof firestoreDb !== 'undefined' && firestoreDb) {
        try {
          await firestoreDb.collection('cutting_workshop').doc('stock_photos').collection('items').doc(stockId).set({
            dataUrl,
            updatedAt: new Date().toISOString()
          });
        } catch (err) {
          console.warn('Lỗi đồng bộ ảnh nhận cáp lên Firestore:', err);
        }
      }
      return null;
    }

    async function loadStockPhoto(stockId) {
      if (!stockId) return null;
      const item = (AppState.stock || []).find(s => s.id === stockId);
      if (item?.photoUrl) return item.photoUrl;
      if (window._stockPhotoCache[stockId]) return window._stockPhotoCache[stockId];
      const local = await idbGetPhoto(stockId);
      if (local) {
        window._stockPhotoCache[stockId] = local;
        return local;
      }
      if (typeof firestoreDb !== 'undefined' && firestoreDb) {
        try {
          const doc = await firestoreDb.collection('cutting_workshop').doc('stock_photos').collection('items').doc(stockId).get();
          if (doc.exists && doc.data()?.dataUrl) {
            const url = doc.data().dataUrl;
            window._stockPhotoCache[stockId] = url;
            await idbSetPhoto(stockId, url);
            return url;
          }
        } catch (err) {
          console.warn('Lỗi tải ảnh từ Firestore:', err);
        }
      }
      return null;
    }

    async function deleteStockPhoto(stockId) {
      if (!stockId) return;
      delete window._stockPhotoCache[stockId];
      await idbDeletePhoto(stockId);
      if (typeof firestoreDb !== 'undefined' && firestoreDb) {
        try {
          await firestoreDb.collection('cutting_workshop').doc('stock_photos').collection('items').doc(stockId).delete();
        } catch (err) {
          console.warn('Lỗi xóa ảnh trên Firestore:', err);
        }
      }
    }

    async function onQuickReceivePhotoSelect(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      try {
        const { dataUrl, sizeKb } = await compressStockPhotoFile(file);
        _quickReceivePhotoDataUrl = dataUrl;
        const box = document.getElementById('quickReceivePhotoPreviewBox');
        const img = document.getElementById('quickReceivePhotoPreview');
        const meta = document.getElementById('quickReceivePhotoMeta');
        if (img) img.src = dataUrl;
        if (meta) meta.textContent = `Đã nén (${sizeKb} KB)`;
        if (box) box.classList.remove('hidden');
        // Tự động đọc tem nếu đã cấu hình AI Proxy/Key và ô mã cáp hoặc số mét còn trống
        const hasAi = Boolean((AppState.settings?.gptProxyUrl || '').trim() || (AppState.settings?.geminiApiKey || '').trim());
        const needCable = !(document.getElementById('quickReceiveCable')?.value || '').trim();
        const needMeters = !(document.getElementById('quickReceiveMeters')?.value || '').trim();
        if (hasAi && (needCable || needMeters)) {
          scanStockPhotoWithAI('quick', true);
        }
      } catch (err) {
        alert(err.message || 'Không thể xử lý ảnh!');
        clearQuickReceivePhoto();
      }
    }

    function clearQuickReceivePhoto() {
      _quickReceivePhotoDataUrl = null;
      const input = document.getElementById('quickReceivePhoto');
      const box = document.getElementById('quickReceivePhotoPreviewBox');
      const img = document.getElementById('quickReceivePhotoPreview');
      if (input) input.value = '';
      if (img) img.src = '';
      if (box) box.classList.add('hidden');
    }

    function resetModalStockPhotoState(stockItem) {
      _modalStockPhotoDataUrl = null;
      _modalStockPhotoRemoved = false;
      const input = document.getElementById('inputStockPhoto');
      const box = document.getElementById('modalStockPhotoPreviewBox');
      const img = document.getElementById('modalStockPhotoPreview');
      if (input) input.value = '';
      if (img) img.src = '';
      if (box) box.classList.add('hidden');
    }

    async function onModalStockPhotoSelect(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      try {
        const { dataUrl, sizeKb } = await compressStockPhotoFile(file);
        _modalStockPhotoDataUrl = dataUrl;
        _modalStockPhotoRemoved = false;
        const box = document.getElementById('modalStockPhotoPreviewBox');
        const img = document.getElementById('modalStockPhotoPreview');
        const meta = document.getElementById('modalStockPhotoMeta');
        if (img) img.src = dataUrl;
        if (meta) meta.textContent = `Ảnh mới (${sizeKb} KB)`;
        if (box) box.classList.remove('hidden');
        const hasAi = Boolean((AppState.settings?.gptProxyUrl || '').trim() || (AppState.settings?.geminiApiKey || '').trim());
        const needCable = !(document.getElementById('inputStockCableCodeSelect')?.value || '').trim();
        const needMeters = !(document.getElementById('inputStockMeters')?.value || '').trim();
        if (hasAi && (needCable || needMeters)) {
          scanStockPhotoWithAI('modal', true);
        }
      } catch (err) {
        alert(err.message || 'Không thể xử lý ảnh!');
      }
    }

    function clearModalStockPhoto() {
      _modalStockPhotoDataUrl = null;
      _modalStockPhotoRemoved = true;
      const input = document.getElementById('inputStockPhoto');
      const box = document.getElementById('modalStockPhotoPreviewBox');
      const img = document.getElementById('modalStockPhotoPreview');
      if (input) input.value = '';
      if (img) img.src = '';
      if (box) box.classList.add('hidden');
    }

    async function openStockPhotoViewer(stockId) {
      const item = (AppState.stock || []).find(s => s.id === stockId);
      const titleEl = document.getElementById('photoViewerTitle');
      const subEl = document.getElementById('photoViewerSub');
      const loadingEl = document.getElementById('photoViewerLoading');
      const imgEl = document.getElementById('photoViewerImg');
      const dlEl = document.getElementById('photoViewerDownload');

      const timeHM = item ? extractTimeOnly(item.receivedAt || item.date) : '';
      const isFanout = item ? getStockItemType(item) === 'fanout' : false;
      if (titleEl) titleEl.textContent = item ? `Ảnh nhận ${isFanout ? 'Fanout' : 'cáp'}: ${item.cableCode}` : 'Ảnh Nhận Cáp / Fanout';
      if (subEl) subEl.textContent = item ? `${Number(item.totalMeters || 0).toLocaleString()} m • ${formatStockDateVN(item.date)}${timeHM ? ' ' + timeHM : ''}${item.receiver ? ' • 👤 ' + item.receiver : ''}${item.note ? ' • ' + item.note : ''}` : '';
      if (loadingEl) { loadingEl.textContent = '⏳ Đang tải ảnh...'; loadingEl.classList.remove('hidden'); }
      if (imgEl) { imgEl.src = ''; imgEl.classList.add('hidden'); }
      if (dlEl) dlEl.classList.add('hidden');

      openModal('modalStockPhotoViewer');
      const dataUrl = await loadStockPhoto(stockId);
      if (dataUrl) {
        if (imgEl) { imgEl.src = dataUrl; imgEl.classList.remove('hidden'); }
        if (loadingEl) loadingEl.classList.add('hidden');
        if (dlEl) {
          const cleanPart = (s) => String(s || '').trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
          const dateCompact = (item?.date || getLocalTodayISO()).replace(/[^0-9]/g, '');
          const fileName = `${dateCompact}_${cleanPart(item?.lotId) || 'nhan-cap'}_${cleanPart(item?.cableCode) || 'cap'}.jpg`;
          dlEl.href = dataUrl;
          dlEl.target = dataUrl.startsWith('http') ? '_blank' : '_self';
          dlEl.rel = 'noopener noreferrer';
          dlEl.download = fileName;
          dlEl.classList.remove('hidden');
        }
      } else if (loadingEl) {
        loadingEl.textContent = '⚠️ Không tìm thấy ảnh (có thể chưa đồng bộ hoặc đã bị xóa).';
      }
    }

    function updateCableDescPreview(inputId, descElId) {
      const code = (document.getElementById(inputId)?.value || '').trim();
      const descEl = document.getElementById(descElId);
      if (!descEl) return;
      if (!code) {
        descEl.textContent = '—';
        descEl.title = '';
        return;
      }
      const type = inputId === 'inputStockCableCodeSelect'
        ? (document.getElementById('inputStockMaterialType')?.value === 'fanout' ? 'fanout' : 'cable')
        : getCurrentStockMaterial();
      if (type === 'fanout') {
        const lower = code.toLowerCase();
        const recCount = (AppState.stock || []).filter(s => getStockItemType(s) === 'fanout' && String(s.cableCode || '').trim().toLowerCase() === lower).length;
        const bomCount = (AppState.stockWoBomList || []).filter(b => getStockItemType(b) === 'fanout' && String(b.cableCode || '').trim().toLowerCase() === lower).length;
        const text = (recCount > 0 || bomCount > 0)
          ? `Mã Fanout đã có (${recCount} đợt nhận · ${bomCount} WO BOM)`
          : 'Mã Fanout mới (sẽ tự lưu vào gợi ý)';
        descEl.textContent = text;
        descEl.title = text;
        return;
      }
      const match = (AppState.cableCatalog || []).find(c => String(c.code || '').toLowerCase() === code.toLowerCase());
      const text = match ? (match.name || 'Không có mô tả') : 'Mã cáp mới (chưa có trong danh mục)';
      descEl.textContent = text;
      descEl.title = text;
    }

    function rotateDataUrl90(dataUrl) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Không xoay được ảnh'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalHeight || img.height;
          canvas.height = img.naturalWidth || img.width;
          const ctx = canvas.getContext('2d');
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate(Math.PI / 2);
          ctx.drawImage(img, -(img.naturalWidth || img.width) / 2, -(img.naturalHeight || img.height) / 2);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = dataUrl;
      });
    }

    async function callAiOcrOnce(dataUrl, prompt, catalogCodes, proxyUrl, geminiKey) {
      const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!mimeMatch) throw new Error('Định dạng ảnh không hợp lệ');
      const imageMimeType = mimeMatch[1];
      const imageBase64 = mimeMatch[2];

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 22000);
      let rawReply = '';
      try {
        if (proxyUrl) {
          const headers = { 'Content-Type': 'application/json' };
          const token = (AppState.settings?.gptProxyToken || '').trim();
          if (token) headers['x-proxy-token'] = token;
          const resp = await fetch(proxyUrl, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              prompt,
              model: AppState.settings?.gptModel || 'gemini-3.8-flash',
              imageBase64,
              imageMimeType
            })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) throw new Error(data?.error || `Proxy HTTP ${resp.status}`);
          rawReply = String(data?.reply || '').trim();
        } else {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
          const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{
                role: 'user',
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: imageMimeType, data: imageBase64 } }
                ]
              }],
              generationConfig: { temperature: 0.1, maxOutputTokens: 256 }
            })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) throw new Error(data?.error?.message || `Gemini HTTP ${resp.status}`);
          rawReply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim() || '';
        }
      } finally {
        clearTimeout(timer);
      }

      console.log('[AI OCR rawReply]', rawReply);
      let parsed = null;
      const jsonMatch = rawReply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]); } catch (e) { parsed = null; }
      }
      if (!parsed) {
        parsed = { cableCode: null, meters: null };
        const lowerReply = rawReply.toLowerCase();
        if (catalogCodes.length) {
          const matchedCode = catalogCodes.find(c => lowerReply.includes(String(c).toLowerCase()));
          if (matchedCode) parsed.cableCode = matchedCode;
        }
        if (!parsed.cableCode) {
          const codeMatch = rawReply.match(/\b(?:33|941|942|943|957|964)-[A-Za-z0-9]+-[A-Za-z0-9-]+/);
          if (codeMatch) parsed.cableCode = codeMatch[0];
        }
        const mMatch = rawReply.match(/(\d[\d,\.]*)\s*(km|mt|meters?|mét|m|ft|feet)\b/i);
        if (mMatch) {
          let num = Number(mMatch[1].replace(/,/g, ''));
          const unit = mMatch[2].toLowerCase();
          if (Number.isFinite(num) && num > 0) {
            if (unit === 'km') num *= 1000;
            else if (unit === 'ft' || unit === 'feet') num = Math.round(num * 0.3048 * 10) / 10;
            parsed.meters = num;
          }
        }
      }

      let detectedCode = typeof parsed.cableCode === 'string' ? parsed.cableCode.trim() : '';
      if (detectedCode && /^(null|none|n\/a|-)$/i.test(detectedCode)) detectedCode = '';
      if (detectedCode && catalogCodes.length) {
        const exact = catalogCodes.find(c => c.toLowerCase() === detectedCode.toLowerCase());
        if (exact) detectedCode = exact;
      }
      let detectedMeters = Number(parsed.meters);
      if (!Number.isFinite(detectedMeters) && typeof parsed.meters === 'string') {
        const mNum = parsed.meters.replace(/,/g, '').match(/[\d.]+/);
        if (mNum) detectedMeters = Number(mNum[0]);
      }
      const validMeters = Number.isFinite(detectedMeters) && detectedMeters > 0 ? Math.round(detectedMeters * 10) / 10 : null;
      return { detectedCode, validMeters };
    }

    async function scanStockPhotoWithAI(target = 'quick', isAuto = false) {
      const isModal = target === 'modal';
      const dataUrl = isModal ? _modalStockPhotoDataUrl : _quickReceivePhotoDataUrl;
      if (!dataUrl || !dataUrl.startsWith('data:image/')) {
        if (!isAuto) showToast('Vui lòng chọn hoặc chụp ảnh trước khi đọc tem!', '⚠️');
        return;
      }

      const proxyUrl = (AppState.settings?.gptProxyUrl || '').trim();
      const geminiKey = (AppState.settings?.geminiApiKey || '').trim();
      if (!proxyUrl && !geminiKey) {
        if (!isAuto) showToast('Chưa cấu hình URL AI Proxy hoặc Gemini API Key trong Cài Đặt.', '⚠️');
        return;
      }

      const btn = document.getElementById(isModal ? 'btnScanModalPhoto' : 'btnScanQuickPhoto');
      const metaEl = document.getElementById(isModal ? 'modalStockPhotoMeta' : 'quickReceivePhotoMeta');
      const prevBtnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang đọc...'; }
      if (metaEl) metaEl.textContent = '✨ AI đang đọc tem...';

      try {
        const matType = isModal
          ? (document.getElementById('inputStockMaterialType')?.value === 'fanout' ? 'fanout' : 'cable')
          : getCurrentStockMaterial();
        const isFanout = matType === 'fanout';
        const catalogCodes = getKnownMaterialCodes(matType).map(c => c.code).filter(Boolean).slice(0, 150);
        const prompt = [
          `Read this optical ${isFanout ? 'fanout / cable' : 'cable'} drum label (the text may be rotated 90/180/270 degrees). Extract EXACTLY 2 fields (do NOT guess if unreadable):`,
          `1) cableCode: The ${isFanout ? 'fanout/cable' : 'cable'} part code usually next to "(PN)", "PN", "Part No", "Item", or "Code" (e.g., 33-2130-288-46, 33-2126-16, 941-1048-1-45). Prefer an exact match from the workshop catalog below if present. Return null if not visible.`,
          '2) meters: The length of THIS SINGLE DRUM/COIL in meters (positive number, no commas). Prefer the line labeled "Length" (e.g., "Length 2230 m") and IGNORE "total length" of the whole order if both appear. If unit is FT/FEET multiply by 0.3048 (round to 1 decimal); if KM multiply by 1000. Return null if not visible.',
          `Workshop ${isFanout ? 'fanout' : 'cable'} codes: ` + (catalogCodes.length ? catalogCodes.join(', ') : '(none)'),
          'Reply with ONLY a single valid JSON object: {"cableCode": string|null, "meters": number|null}'
        ].join('\n');

        let { detectedCode, validMeters } = await callAiOcrOnce(dataUrl, prompt, catalogCodes, proxyUrl, geminiKey);

        // Nếu lần 1 không đọc ra (thường do tem bị chụp xoay dọc 90°), tự xoay ảnh 90° rồi đọc lại 1 lần
        if (!detectedCode && !validMeters) {
          if (metaEl) metaEl.textContent = '✨ Đang xoay ảnh 90° đọc lại...';
          try {
            const rotatedUrl = await rotateDataUrl90(dataUrl);
            const retryRes = await callAiOcrOnce(rotatedUrl, prompt, catalogCodes, proxyUrl, geminiKey);
            if (retryRes.detectedCode || retryRes.validMeters) {
              detectedCode = retryRes.detectedCode;
              validMeters = retryRes.validMeters;
            }
          } catch (rotErr) {
            console.warn('Lỗi xoay ảnh đọc lại:', rotErr);
          }
        }

        const cableInputId = isModal ? 'inputStockCableCodeSelect' : 'quickReceiveCable';
        const descElId = isModal ? 'modalStockCableDesc' : 'quickReceiveCableDesc';
        const metersInputId = isModal ? 'inputStockMeters' : 'quickReceiveMeters';

        const filled = [];
        if (detectedCode) {
          const cEl = document.getElementById(cableInputId);
          if (cEl && (!isAuto || !cEl.value.trim())) {
            cEl.value = detectedCode;
            updateCableDescPreview(cableInputId, descElId);
            syncCableClearBtn(isModal ? 'modal' : 'quick');
            filled.push(`Mã ${detectedCode}`);
          }
        }
        if (validMeters) {
          const mEl = document.getElementById(metersInputId);
          if (mEl && (!isAuto || !mEl.value.trim())) {
            if (typeof setStockReceiveUnit === 'function') setStockReceiveUnit(isModal ? 'modal' : 'quick', 'm');
            mEl.value = validMeters;
            filled.push(`${validMeters.toLocaleString()}m`);
          }
        }

        if (filled.length > 0) {
          if (metaEl) metaEl.textContent = `✨ Đọc được: ${filled.join(' · ')}`;
          showToast(`✨ AI đọc tem: ${filled.join(' · ')} (kiểm tra lại trước khi lưu)`, '🤖');
        } else {
          if (metaEl) metaEl.textContent = 'Không đọc rõ tem — nhập tay nhé';
          if (!isAuto) showToast('Không đọc rõ mã cáp/số mét từ ảnh — bạn nhập tay giúp nhé.', 'ℹ️');
        }
      } catch (err) {
        console.warn('Lỗi AI đọc tem ảnh nhận cáp:', err);
        const shortErr = err?.name === 'AbortError' ? 'Quá thời gian chờ (22s)' : String(err?.message || '').slice(0, 60);
        if (metaEl) metaEl.textContent = shortErr ? `Lỗi đọc tem: ${shortErr}` : 'Không đọc được tem — nhập tay nhé';
        showToast(`Chưa đọc được ảnh (${shortErr || 'lỗi kết nối'}). Bạn nhập tay bình thường nhé.`, 'ℹ️');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = prevBtnText || '✨ Đọc tem AI'; }
      }
    }

    // ==========================================
    // CUSTOM SEARCHABLE CABLE COMBOBOX (CHỈ HIỆN MÃ CÁP, ĐẸP TRÊN PC & MOBILE)
    // ==========================================
    function getCableComboRefs(target) {
      if (target === 'modal') {
        return {
          input: document.getElementById('inputStockCableCodeSelect'),
          menu: document.getElementById('modalStockCableMenu'),
          descId: 'modalStockCableDesc',
          clearBtn: document.getElementById('btnClearModalCable')
        };
      }
      return {
        input: document.getElementById('quickReceiveCable'),
        menu: document.getElementById('quickReceiveCableMenu'),
        descId: 'quickReceiveCableDesc',
        clearBtn: document.getElementById('btnClearQuickCable')
      };
    }

    function syncCableClearBtn(target) {
      const { input, clearBtn } = getCableComboRefs(target);
      if (clearBtn) clearBtn.classList.toggle('hidden', !(input && input.value.trim()));
    }

    function renderCableComboMenu(target, query = '') {
      const { input, menu } = getCableComboRefs(target);
      if (!menu) return;
      const type = target === 'modal'
        ? (document.getElementById('inputStockMaterialType')?.value === 'fanout' ? 'fanout' : 'cable')
        : getCurrentStockMaterial();
      const q = String(query || '').trim().toLowerCase();
      const currentVal = String(input?.value || '').trim().toLowerCase();
      const list = getKnownMaterialCodes(type).filter(c => {
        if (!q) return true;
        return String(c.code || '').toLowerCase().includes(q) || String(c.name || '').toLowerCase().includes(q);
      });

      if (list.length === 0) {
        menu.innerHTML = `<div class="px-3 py-2.5 text-xs text-slate-400 text-center">${type === 'fanout' ? 'Chưa có mã Fanout gợi ý — gõ mã mới để lưu' : 'Không thấy mã khớp — có thể giữ nguyên mã bạn vừa gõ'}</div>`;
        return;
      }

      menu.innerHTML = list.slice(0, 120).map(c => {
        const code = String(c.code || '');
        const isSel = code.toLowerCase() === currentVal;
        return `
          <button type="button" onmousedown="event.preventDefault()" onclick="selectCableCombo('${target}', '${escapeHtml(code).replace(/'/g, '&#39;')}')"
            class="cable-combo-item ${isSel ? 'is-selected' : ''} w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 cursor-pointer font-mono text-xs font-bold">
            <span class="truncate">${escapeHtml(code)}</span>
            ${isSel ? '<span class="text-xs shrink-0">✓</span>' : ''}
          </button>
        `;
      }).join('');
    }

    function openCableCombo(target) {
      closeAllCableCombos(target);
      const { input, menu } = getCableComboRefs(target);
      if (!menu) return;
      renderCableComboMenu(target, input?.value || '');
      menu.classList.remove('hidden');
      syncCableClearBtn(target);
    }

    function toggleCableCombo(target) {
      const { menu } = getCableComboRefs(target);
      if (!menu) return;
      if (menu.classList.contains('hidden')) openCableCombo(target);
      else menu.classList.add('hidden');
    }

    function filterCableCombo(target) {
      const { input, menu, descId } = getCableComboRefs(target);
      updateCableDescPreview(input?.id, descId);
      syncCableClearBtn(target);
      if (menu) {
        renderCableComboMenu(target, input?.value || '');
        menu.classList.remove('hidden');
      }
    }

    function selectCableCombo(target, code) {
      const { input, menu, descId } = getCableComboRefs(target);
      if (input) input.value = code;
      updateCableDescPreview(input?.id, descId);
      syncCableClearBtn(target);
      if (menu) menu.classList.add('hidden');
    }

    function clearCableCombo(target) {
      const { input, descId } = getCableComboRefs(target);
      if (input) {
        input.value = '';
        input.focus();
      }
      updateCableDescPreview(input?.id, descId);
      syncCableClearBtn(target);
      openCableCombo(target);
    }

    function closeAllCableCombos(exceptTarget = null) {
      ['quick', 'modal'].forEach(t => {
        if (t === exceptTarget) return;
        const { menu } = getCableComboRefs(t);
        if (menu) menu.classList.add('hidden');
      });
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-cable-combo]')) {
        closeAllCableCombos();
      }
    });

    window.getStockItemType = getStockItemType;
    window.getCurrentStockMaterial = getCurrentStockMaterial;
    window.getKnownMaterialCodes = getKnownMaterialCodes;
    window.setStockMaterialMode = setStockMaterialMode;
    window.syncStockMaterialLabels = syncStockMaterialLabels;
    window.onModalStockMaterialChange = onModalStockMaterialChange;
    window.getDefaultReceiverName = getDefaultReceiverName;
    window.openCableCombo = openCableCombo;
    window.toggleCableCombo = toggleCableCombo;
    window.filterCableCombo = filterCableCombo;
    window.selectCableCombo = selectCableCombo;
    window.clearCableCombo = clearCableCombo;
    window.syncCableClearBtn = syncCableClearBtn;
    window.scanStockPhotoWithAI = scanStockPhotoWithAI;
    window.updateCableDescPreview = updateCableDescPreview;
    window.onQuickReceivePhotoSelect = onQuickReceivePhotoSelect;
    window.clearQuickReceivePhoto = clearQuickReceivePhoto;
    window.onModalStockPhotoSelect = onModalStockPhotoSelect;
    window.clearModalStockPhoto = clearModalStockPhoto;
    window.openStockPhotoViewer = openStockPhotoViewer;

