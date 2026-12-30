// ==========================================
// GOOGLE SHEETS SYNC, WO CUTTING PROGRESS & DIALOGS
// ==========================================
    // ĐỒNG BỘ TIẾN ĐỘ CẮT CÁP THỰC TẾ (GOOGLE SHEETS)
    // ==========================================
    window.currentWoStatusFilter = 'ALL';

    function setWoStatusFilter(status) {
      window.currentWoStatusFilter = status;
      document.querySelectorAll('.btn-wo-filter').forEach(btn => {
        const f = btn.getAttribute('data-filter');
        if (f === status) {
          btn.className = (status === 'small')
            ? 'btn-wo-filter px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-600 text-white shadow-xs cursor-pointer transition-all flex items-center gap-1'
            : 'btn-wo-filter px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-xs cursor-pointer transition-all';
        } else {
          btn.className = (f === 'small')
            ? 'btn-wo-filter px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 cursor-pointer transition-all flex items-center gap-1'
            : 'btn-wo-filter px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all';
        }
      });
      renderWOTable();
    }

    function parseCutProgressRows(rows) {
      const map = {};
      if (!rows || rows.length < 2) return map;
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length < 6) continue;
        const rawWo = (row[0] || '').trim();
        if (!rawWo) continue;
        // Bỏ qua WO có chứa 'f' hoặc 'f-'
        if (/f/i.test(rawWo)) continue;

        // Chuẩn hóa WO: loại bỏ đuôi phân lô -1, -2 nếu có
        const baseWo = rawWo.replace(/-\d+$/, '').trim();
        if (!baseWo) continue;

        const qty = parseInt(String(row[4] || '').replace(/[^\d.-]/g, ''), 10) || 0;
        const meters = parseFloat(String(row[5] || '').replace(/[^\d.-]/g, '')) || 0;
        const scrap = parseFloat(String(row[14] || '').replace(/[^\d.-]/g, '')) || 0;
        const dateStr = (row[2] || '').trim();
        const worker = (row[13] || '').trim();
        const shift = (row[7] || row[8] || '').trim();

        if (!map[baseWo]) {
          map[baseWo] = { q: 0, m: 0, s: 0, r: 0, d: dateStr, w: worker, sh: shift };
        }
        map[baseWo].q += qty;
        map[baseWo].m += meters;
        map[baseWo].s += scrap;
        map[baseWo].r += 1;
        if (dateStr) map[baseWo].d = dateStr;
        if (worker) map[baseWo].w = worker;
        if (shift) map[baseWo].sh = shift;
      }
      return map;
    }

    function applyCutProgressToWos(progressMap) {
      if (!progressMap || !AppState.wos) return;
      AppState.wos.forEach(wo => {
        const baseWo = String(wo.woNumber).trim().replace(/-\d+$/, '');
        const prog = progressMap[baseWo];
        if (prog) {
          wo.cutQty = Number(prog.q) || 0;
          wo.cutMeters = Number(prog.m) || 0;
          wo.cutScrap = Number(prog.s) || 0;
          wo.lastCutDate = prog.d || '';
          wo.lastCutWorker = prog.w || '';
          wo.lastCutShift = prog.sh || '';
          wo.cutRecordsCount = prog.r || 1;

          if (wo.cutMeters === 0 && wo.cutQty > 0) {
            wo.cutMeters = Math.round(wo.cutQty * (Number(wo.length) || 10));
          }

          let pct = 0;
          if (wo.qty > 0) {
            pct = Math.round((wo.cutQty / wo.qty) * 100);
          } else if (wo.totalMeters > 0) {
            pct = Math.round((wo.cutMeters / wo.totalMeters) * 100);
          }
          wo.cutPercent = pct;

          if (wo.cutQty >= wo.qty || pct >= 98 || (wo.totalMeters > 0 && wo.cutMeters >= wo.totalMeters * 0.98)) {
            wo.status = 'done';
          } else if (wo.cutQty > 0 || wo.cutMeters > 0) {
            wo.status = 'partial';
          } else {
            wo.status = 'pending';
          }
        } else {
          if (wo.cutQty === undefined) wo.cutQty = 0;
          if (wo.cutMeters === undefined) wo.cutMeters = 0;
          if (wo.cutPercent === undefined) wo.cutPercent = 0;
          if (!wo.status) wo.status = 'pending';
        }
      });

      // Đồng bộ luôn tiến độ cắt lên từng thẻ lịch (giữ đúng trạng thái kể cả khi WO đã bị xóa khỏi Plan Sheet)
      if (Array.isArray(AppState.schedule) && AppState.schedule.length > 0) {
        const woByBase = new Map();
        AppState.wos.forEach(w => {
          if (!w || !w.woNumber) return;
          const b = String(w.woNumber).trim().replace(/-\d+$/, '');
          if (b && !woByBase.has(b)) woByBase.set(b, w);
        });

        const schedTotals = new Map();
        AppState.schedule.forEach(s => {
          if (!s || !s.woNumber) return;
          const b = String(s.woNumber).trim().replace(/-\d+$/, '');
          if (!b) return;
          const sMeters = Number(s.meters) || 0;
          const sPcs = Number(s.pcs) > 0 ? Number(s.pcs) : (Math.max(1, Math.round(sMeters / 10)) || 1);
          const prev = schedTotals.get(b) || { pcs: 0, meters: 0 };
          prev.pcs += sPcs;
          prev.meters += sMeters;
          schedTotals.set(b, prev);
        });

        AppState.schedule.forEach(item => {
          if (!item || !item.woNumber) return;
          const baseWo = String(item.woNumber).trim().replace(/-\d+$/, '');
          if (!baseWo) return;
          const refWo = woByBase.get(baseWo);
          const prog = progressMap[baseWo];

          if (refWo) {
            item.syncedCutQty = Number(refWo.cutQty) || 0;
            item.syncedTotalQty = Number(refWo.qty) || 0;
            item.syncedCutMeters = Number(refWo.cutMeters) || 0;
            item.syncedCutPercent = Number(refWo.cutPercent) || 0;
            item.syncedStatus = refWo.status || 'pending';
            item.syncedLastCutDate = refWo.lastCutDate || '';
            item.syncedLastCutWorker = refWo.lastCutWorker || '';
            item.syncedLastCutShift = refWo.lastCutShift || '';
          } else if (prog) {
            const cutQty = Number(prog.q) || 0;
            const cutMeters = Number(prog.m) || 0;
            const totals = schedTotals.get(baseWo);
            const totalQty = (totals && totals.pcs > 0) ? totals.pcs : cutQty;
            const totalMeters = totals ? totals.meters : 0;
            const pct = totalQty > 0
              ? Math.round((cutQty / totalQty) * 100)
              : (totalMeters > 0 ? Math.round((cutMeters / totalMeters) * 100) : 0);
            const isDone = (totalQty > 0 && cutQty >= totalQty) || pct >= 98 || (totalMeters > 0 && cutMeters >= totalMeters * 0.98);
            const status = isDone ? 'done' : ((cutQty > 0 || cutMeters > 0) ? 'partial' : 'pending');

            item.syncedCutQty = cutQty;
            item.syncedTotalQty = totalQty;
            item.syncedCutMeters = cutMeters;
            item.syncedCutPercent = pct;
            item.syncedStatus = status;
            item.syncedLastCutDate = prog.d || '';
            item.syncedLastCutWorker = prog.w || '';
            item.syncedLastCutShift = prog.sh || '';
          }
        });
      }
    }

    async function syncCutProgressSheet(showAlert = true) {
      return await syncGoogleSheet(showAlert);
    }

    function updateAutoSyncIndicatorUI() {
      const lbl = document.getElementById('lblLastSheetSyncTime');
      const dot = document.getElementById('dotAutoSyncPulse');

      const enabled = !!(AppState.settings?.autoSyncEnabled);
      const sec = parseInt(AppState.settings?.autoSyncIntervalSec || '0', 10);

      if (dot) {
        if (enabled && sec > 0) {
          dot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse';
        } else {
          dot.className = 'w-2 h-2 rounded-full bg-amber-500';
        }
      }

      if (lbl) {
        if (enabled && sec > 0) {
          const minText = sec >= 60 ? `${Math.round(sec / 60)} phút` : `${sec}s`;
          lbl.textContent = `Tự động (${minText})`;
        } else {
          lbl.textContent = `Thủ công`;
        }
      }
    }
    window.updateAutoSyncIndicatorUI = updateAutoSyncIndicatorUI;

    function setupAutoSyncTimer() {
      if (window._cutProgressSyncInterval) {
        clearInterval(window._cutProgressSyncInterval);
        window._cutProgressSyncInterval = null;
      }

      const enabled = !!(AppState.settings?.autoSyncEnabled);
      const intervalSec = parseInt(AppState.settings?.autoSyncIntervalSec || '0', 10);

      updateAutoSyncIndicatorUI();

      if (!enabled || intervalSec <= 0) {
        console.log('[AutoSync] Tự động đồng bộ ngầm: ĐÃ TẮT (Chế độ thủ công, chống lag 100%)');
        return;
      }

      const intervalMs = Math.max(15, intervalSec) * 1000;
      console.log(`[AutoSync] Tự động đồng bộ ngầm: ĐANG BẬT (Chu kỳ mỗi ${intervalSec}s)`);

      window._cutProgressSyncInterval = setInterval(() => {
        if (document.hidden) return;
        // Không đồng bộ ngầm nếu người dùng đang kéo thả thẻ lịch hoặc đang gõ phím nhập liệu để tránh lag
        if (document.body.classList.contains('is-dragging') || document.querySelector('.sortable-chosen')) return;
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) return;

        syncGoogleSheet(false);
      }, intervalMs);
    }
    window.setupAutoSyncTimer = setupAutoSyncTimer;

    function toggleAutoSyncSettingsFields(enabled) {
      const box = document.getElementById('autoSyncConfigBox');
      if (box) {
        if (enabled) {
          box.classList.remove('opacity-40', 'pointer-events-none');
        } else {
          box.classList.add('opacity-40', 'pointer-events-none');
        }
      }
    }
    window.toggleAutoSyncSettingsFields = toggleAutoSyncSettingsFields;

    // ==========================================
    // DIALOG XÁC NHẬN CHUYÊN NGHIỆP (THAY THẾ WINDOW.CONFIRM NATIVE)
    // ==========================================
    let _confirmModalResolver = null;
    let _confirmModalKeyDownHandler = null;

    function openConfirmDialog({
      title = 'Xác nhận xóa',
      subtitle = 'Thao tác này sẽ cập nhật dữ liệu của hệ thống.',
      itemHtml = '',
      confirmText = 'Xác nhận xóa',
      confirmIcon = '🗑️',
      confirmType = 'danger', // 'danger' | 'warning' | 'info' | 'primary'
      cancelText = 'Hủy bỏ'
    }) {
      return new Promise((resolve) => {
        _confirmModalResolver = resolve;

        const modal = document.getElementById('modalConfirmDialog');
        const card = document.getElementById('modalConfirmCard');
        const titleEl = document.getElementById('confirmModalTitle');
        const subtitleEl = document.getElementById('confirmModalSubtitle');
        const iconEl = document.getElementById('confirmModalIcon');
        const iconBox = document.getElementById('confirmModalIconBox');
        const detailBox = document.getElementById('confirmModalDetailBox');
        const btnConfirm = document.getElementById('confirmModalBtnConfirm');
        const btnConfirmText = document.getElementById('confirmModalBtnConfirmText');
        const btnCancel = document.getElementById('confirmModalBtnCancel');

        if (!modal || !card) {
          resolve(window.confirm(subtitle || title));
          return;
        }

        if (titleEl) titleEl.textContent = title;
        if (subtitleEl) subtitleEl.textContent = subtitle;
        if (iconEl) iconEl.textContent = confirmIcon;
        if (btnConfirmText) btnConfirmText.textContent = confirmText;
        if (btnCancel) {
          if (cancelText) {
            btnCancel.textContent = cancelText;
            btnCancel.classList.remove('hidden');
          } else {
            btnCancel.classList.add('hidden');
          }
        }

        if (detailBox) {
          if (itemHtml) {
            detailBox.innerHTML = itemHtml;
            detailBox.classList.remove('hidden');
          } else {
            detailBox.innerHTML = '';
            detailBox.classList.add('hidden');
          }
        }

        if (confirmType === 'danger') {
          if (iconBox) iconBox.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-xl font-bold border transition-colors bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/80 shadow-xs';
          if (btnConfirm) btnConfirm.className = 'px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5';
        } else if (confirmType === 'warning') {
          if (iconBox) iconBox.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-xl font-bold border transition-colors bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/80 shadow-xs';
          if (btnConfirm) btnConfirm.className = 'px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 shadow-md shadow-amber-600/20 transition-all cursor-pointer flex items-center gap-1.5';
        } else {
          if (iconBox) iconBox.className = 'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-xl font-bold border transition-colors bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/80 shadow-xs';
          if (btnConfirm) btnConfirm.className = 'px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-md shadow-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5';
        }

        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        requestAnimationFrame(() => {
          card.classList.remove('scale-95', 'opacity-0');
          card.classList.add('scale-100', 'opacity-100');
          if (btnConfirm) btnConfirm.focus();
        });

        if (_confirmModalKeyDownHandler) {
          window.removeEventListener('keydown', _confirmModalKeyDownHandler);
        }
        _confirmModalKeyDownHandler = (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            closeConfirmModal(false);
          } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey) {
            e.preventDefault();
            closeConfirmModal(true);
          }
        };
        window.addEventListener('keydown', _confirmModalKeyDownHandler);
      });
    }

    function closeConfirmModal(result = false) {
      const modal = document.getElementById('modalConfirmDialog');
      const card = document.getElementById('modalConfirmCard');
      if (card) {
        card.classList.add('scale-95', 'opacity-0');
        card.classList.remove('scale-100', 'opacity-100');
      }
      setTimeout(() => {
        if (modal) {
          modal.classList.add('hidden');
          modal.style.display = 'none';
        }
      }, 150);

      if (_confirmModalKeyDownHandler) {
        window.removeEventListener('keydown', _confirmModalKeyDownHandler);
        _confirmModalKeyDownHandler = null;
      }

      if (_confirmModalResolver) {
        const resolve = _confirmModalResolver;
        _confirmModalResolver = null;
        resolve(result);
      }
    }
    function showAlertModal(title, message, icon = 'ℹ️') {
      return openConfirmDialog({
        title: title,
        subtitle: message,
        confirmText: 'Đã Hiểu',
        confirmIcon: icon,
        confirmType: 'primary',
        cancelText: ''
      });
    }
    window.openConfirmDialog = openConfirmDialog;
    window.closeConfirmModal = closeConfirmModal;
    window.showAlertModal = showAlertModal;

    function parseCsvToRows(csv) {
      const rows = []; let curRow = [], curVal = '', inQuote = false;
      for (let i = 0; i < csv.length; i++) {
        const ch = csv[i];
        if (ch === '"') {
          if (inQuote && i + 1 < csv.length && csv[i + 1] === '"') { curVal += '"'; i++; }
          else { inQuote = !inQuote; }
        } else if (ch === ',' && !inQuote) {
          curRow.push(curVal.trim()); curVal = '';
        } else if ((ch === '\r' || ch === '\n') && !inQuote) {
          if (ch === '\r' && i + 1 < csv.length && csv[i + 1] === '\n') { i++; }
          curRow.push(curVal.trim()); curVal = '';
          if (curRow.length > 1) rows.push(curRow);
          curRow = [];
        } else {
          curVal += ch;
        }
      }
      if (curVal.length > 0 || curRow.length > 0) { curRow.push(curVal.trim()); if (curRow.length > 1) rows.push(curRow); }
      return rows;
    }

    function mergePlanWosIntoAppState(parsedWos) {
      if (!parsedWos || !Array.isArray(parsedWos) || parsedWos.length === 0) return { newCount: 0, updatedCount: 0 };
      if (!AppState.wos) AppState.wos = [];

      let newCount = 0;
      let updatedCount = 0;

      parsedWos.forEach((item, idx) => {
        const rawWo = String(item.wo || '').trim();
        if (!rawWo) return;
        if (/f/i.test(rawWo)) return; // Bỏ qua WO có chứa f hoặc f-

        const cleanWo = rawWo.replace(/-\d+$/, '').trim();
        if (!cleanWo) return;

        let existing = AppState.wos.find(w => String(w.woNumber).trim() === cleanWo);
        if (!existing) {
          const bomInfo = (typeof getBomLookup === 'function')
            ? getBomLookup(item.pn, item.desc)
            : { length: 10, cableCode: 'CABLE-UNKNOWN', cableName: '' };

          if (typeof ensureCableInCatalog === 'function' && bomInfo && bomInfo.cableCode) {
            ensureCableInCatalog(bomInfo.cableCode, bomInfo.cableName);
          }

          const singleLen = Number(bomInfo?.length) || 10;
          const qty = parseInt(item.qty, 10) || 1;
          const cableCode = bomInfo?.cableCode || 'CABLE-UNKNOWN';
          const totalM = Math.round(singleLen * qty * 10) / 10;

          AppState.wos.push({
            id: 'wo_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 5),
            woNumber: cleanWo,
            pn: item.pn || '',
            cableCode: cableCode,
            length: singleLen,
            qty: qty,
            totalMeters: totalM,
            cutMeters: 0,
            cutQty: 0,
            cutPercent: 0,
            status: 'pending',
            dueDate: item.ngayXuat || new Date().toISOString().split('T')[0],
            customer: item.customer || '',
            desc: item.desc || '',
            line: item.line || '',
            capDaCat: item.capDaCat || 0
          });
          newCount++;
        } else {
          // WO đã có trong AppState.wos: cập nhật metadata nếu có
          if (item.customer && (!existing.customer || existing.customer === 'Khách hàng' || existing.customer === 'Amphenol')) existing.customer = item.customer;
          if (item.desc && (!existing.desc || existing.desc.length < item.desc.length)) existing.desc = item.desc;
          if (item.line && existing.line !== item.line) existing.line = item.line;
          if (item.ngayXuat && (!existing.dueDate || existing.dueDate.includes('2026-10-'))) existing.dueDate = item.ngayXuat;
          if (item.pn && (!existing.pn || existing.pn === '---')) existing.pn = item.pn;

          // Tra cứu BOM nếu chưa có mã cáp chuẩn hoặc chiều dài chuẩn
          if ((!existing.cableCode || existing.cableCode === 'CABLE-UNKNOWN' || !existing.length || existing.length === 10) && item.pn && typeof getBomLookup === 'function') {
            const bomInfo = getBomLookup(item.pn, item.desc);
            if (bomInfo && bomInfo.cableCode) existing.cableCode = bomInfo.cableCode;
            if (bomInfo && bomInfo.length && (!existing.length || existing.length === 10)) {
              existing.length = bomInfo.length;
              existing.totalMeters = Math.round((Number(existing.length) || 10) * (existing.qty || 1) * 10) / 10;
            }
          }

          // Cập nhật số lượng nếu WO chưa hoàn thành và số lượng thay đổi
          if (existing.status !== 'done' && item.qty && Number(existing.qty) !== Number(item.qty)) {
            existing.qty = Number(item.qty);
            existing.totalMeters = Math.round((Number(existing.length) || 10) * existing.qty * 10) / 10;
          }
          updatedCount++;
        }
      });

      return { newCount, updatedCount };
    }
    window.mergePlanWosIntoAppState = mergePlanWosIntoAppState;

    function parsePlanWos(rows) {
      const wos = [];
      for (const row of rows.slice(1)) {
        const wo = (row[5] || '').trim();
        if (!/^\d+$/.test(wo)) continue;

        wos.push({
          wo,
          pn: (row[6] || '').trim(),
          customer: (row[4] || '').trim(),
          desc: (row[7] || '').trim(),
          qty: parseInt((row[8] || '0').replace(/,/g, ''), 10) || 0,
          ngayXuat: (row[9] || '').trim(),
          line: (row[0] || '').trim(),
          capDaCat: parseInt((row[13] || '0').replace(/,/g, ''), 10) || 0
        });
      }
      return wos;
    }

    function hasWoHeader(value) {
      return /\b(?:W\.?O\.?|WORK\s*ORDER)(?:\s*(?:NO|NUMBER))?\b/i.test((value || '').replace(/_/g, ' '));
    }

    function parsePlanSheetRows(rows) {
      if (!hasWoHeader(rows[0]?.[5])) {
        throw new Error('Không tìm thấy cột WO ở cột F của bảng kế hoạch.');
      }
      return parsePlanWos(rows);
    }

    function parseProgressSheetRows(rows) {
      if (!hasWoHeader(rows[0]?.[0]) || rows[0].length < 6) {
        throw new Error('Không nhận ra các cột của bảng tiến độ cắt.');
      }
      return parseCutProgressRows(rows);
    }

    async function readCsvSheet(url, parseRows) {
      if (!url) throw new Error('Chưa có đường dẫn CSV trong Cài đặt.');

      const separator = url.includes('?') ? '&' : '?';
      const csvUrl = url + separator + '_t=' + Date.now();
      const encodedUrl = encodeURIComponent(csvUrl);
      const sources = [
        csvUrl,
        `https://api.allorigins.win/raw?url=${encodedUrl}`,
        `https://corsproxy.io/?${encodedUrl}`
      ];

      let invalidSheet;
      for (const source of sources) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
          const response = await fetch(source, { signal: controller.signal, cache: 'no-store' });
          if (!response.ok) continue;

          const rows = parseCsvToRows(await response.text());
          try {
            return parseRows(rows);
          } catch (error) {
            invalidSheet = error;
          }
        } catch {
          // Try the next CSV route after a network error or timeout.
        } finally {
          clearTimeout(timer);
        }
      }

      throw invalidSheet || new Error('Không tải được CSV từ Google Sheets.');
    }

    async function readSyncSheet(url, parseRows, endColumnIndex, accessToken) {
      if (!accessToken) return readCsvSheet(url, parseRows);

      const api = window.GoogleSheetsApi;
      const source = api.parseSource(url);
      const rows = await api.readRows(source, accessToken, endColumnIndex);
      return parseRows(rows);
    }

    function isPublishedSheetCsv(value) {
      try {
        const url = new URL(value);
        return url.origin === 'https://docs.google.com' &&
          url.pathname.startsWith('/spreadsheets/d/e/') &&
          url.searchParams.get('output') === 'csv';
      } catch {
        return false;
      }
    }

    function storePlanWos(wos) {
      AppState.f1SheetData = wos;
      try {
        const serialized = JSON.stringify(wos);
        localStorage.setItem('cached_plan_cable_data', serialized);
        localStorage.setItem('cached_f1_data', serialized);
      } catch (error) {
        console.warn('Không lưu được bộ nhớ đệm WO:', error);
      }
      if (typeof initF1Datalist === 'function') initF1Datalist();
      mergePlanWosIntoAppState(wos);
    }

    let isGoogleSheetSyncRunning = false;

    async function syncGoogleSheet(showAlert = true) {
      if (isGoogleSheetSyncRunning) return;
      isGoogleSheetSyncRunning = true;

      const buttons = ['btnSyncSheet', 'btnSyncCutProgress']
        .map(id => document.getElementById(id))
        .filter(Boolean);
      const status = document.getElementById('syncStatusText');
      const settings = AppState.settings || {};
      const username = AppState.currentUser?.username;
      const planUrl = settings.sheetWO;
      const clientId = settings.sheetsOAuthClientId;
      const progressApiUrl = settings.sheetCutProgressApi;
      const useApi = Boolean(clientId || progressApiUrl);
      const readPlanFromApi = useApi && !isPublishedSheetCsv(planUrl);
      const progressUrl = useApi ? progressApiUrl : settings.sheetCutProgress || DEFAULT_CUT_PROGRESS_URL;

      for (const button of buttons) {
        button.disabled = true;
        button.classList.add('opacity-70');
      }
      if (status) {
        status.textContent = 'Đang tải WO và tiến độ…';
        status.removeAttribute('title');
      }

      try {
        let token;
        if (useApi) {
          if (!clientId || !progressApiUrl) {
            throw new Error('Nhập mã OAuth và link gốc của bảng tiến độ trong Cài đặt.');
          }
          if (!window.GoogleSheetsApi) {
            throw new Error('Chưa nạp được kết nối Google Sheets API. Hãy tải lại trang.');
          }
          token = await window.GoogleSheetsApi.getAccessToken(clientId, { interactive: showAlert });
        }

        const [plan, progress] = await Promise.allSettled([
          readSyncSheet(planUrl, parsePlanSheetRows, 14, readPlanFromApi ? token : undefined),
          readSyncSheet(progressUrl, parseProgressSheetRows, 15, token)
        ]);
        if (username !== AppState.currentUser?.username) {
          if (status) status.textContent = 'Google Sheets: Sẵn sàng';
          return;
        }
        const activeSettings = AppState.settings || {};
        if (planUrl !== activeSettings.sheetWO || clientId !== activeSettings.sheetsOAuthClientId ||
            progressApiUrl !== activeSettings.sheetCutProgressApi ||
            (!useApi && progressUrl !== (activeSettings.sheetCutProgress || DEFAULT_CUT_PROGRESS_URL))) {
          const message = 'Nguồn Google Sheets đã thay đổi. Hãy đồng bộ lại.';
          if (status) status.textContent = message;
          if (showAlert) showToast(message, '⚠️');
          return;
        }

        const planLoaded = plan.status === 'fulfilled';
        const progressLoaded = progress.status === 'fulfilled';
        const progressCount = progressLoaded ? Object.keys(progress.value).length : 0;
        const checkedAt = new Date().toLocaleString('vi-VN', {
          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
        });

        if (planLoaded) {
          storePlanWos(plan.value);
          AppState.lastSheetSyncTime = checkedAt;
        }
        if (progressLoaded) {
          applyCutProgressToWos(progress.value);
          if (progressCount > 0 && typeof healScheduleCardsForPartialWOs === 'function') {
            healScheduleCardsForPartialWOs();
          }
          AppState.lastCutProgressSyncTime = checkedAt;
        }
        if (planLoaded || progressLoaded) saveState();

        const planStatus = planLoaded ? `WO: ${plan.value.length} lệnh` : 'WO: Chưa cập nhật';
        const progressStatus = progressLoaded ? `Tiến độ: ${progressCount} WO` : 'Tiến độ: Chưa cập nhật';
        const summary = `${planStatus} · ${progressStatus}`;
        const errors = [];
        if (!planLoaded) errors.push(`WO: ${plan.reason.message}`);
        if (!progressLoaded) errors.push(`Tiến độ: ${progress.reason.message}`);

        if (status) {
          status.textContent = summary;
          const planSource = readPlanFromApi ? 'API' : 'CSV';
          const progressSource = useApi ? 'API' : 'CSV';
          status.title = errors.join(' · ') || `WO qua ${planSource} · Tiến độ qua ${progressSource}`;
        }
        if (showAlert) {
          showToast(errors.length ? errors.join(' · ') : summary, errors.length ? '⚠️' : '✓');
        }
      } catch (error) {
        if (status) {
          status.textContent = 'Google Sheets: Chưa cập nhật';
          status.title = error.message;
        }
        if (showAlert) showToast(error.message, '⚠️');
      } finally {
        isGoogleSheetSyncRunning = false;
        for (const button of buttons) {
          button.disabled = false;
          button.classList.remove('opacity-70');
        }
      }
    }
    window.syncGoogleSheet = syncGoogleSheet;

    function importLocalCSV(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(evt) {
        const wos = parsePlanWos(parseCsvToRows(evt.target.result || ''));
        if (wos.length === 0) {
          alert('Không tìm thấy dữ liệu WO hợp lệ trong file CSV!');
          return;
        }
        storePlanWos(wos);
        saveState();
        syncCutProgressSheet(false);
        renderF1ImportTable();
        showToast(`Đã nạp ${wos.length} WO từ file CSV.`, '✓');
      };
      reader.readAsText(file);
    }

    let settingsFormBaseline = null;

    function getSettingsFormBaseline() {
      const settings = AppState.settings;
      return {
        shared: pickSharedSettings(settings),
        firebase: JSON.stringify([Boolean(settings.firebaseEnabled), settings.firebaseConfig || null])
      };
    }

    function openSettingsModal() {
      try {
        if (!AppState.settings) AppState.settings = {};
        settingsFormBaseline = getSettingsFormBaseline();
        const sheetWoInput = document.getElementById('inputSettingSheetWO');
        if (sheetWoInput) sheetWoInput.value = AppState.settings.sheetWO || '';
        
        const cutInput = document.getElementById('inputSettingSheetCutProgress');
        if (cutInput) cutInput.value = AppState.settings.sheetCutProgress || DEFAULT_CUT_PROGRESS_URL;

        const sheetsClientInput = document.getElementById('inputSettingSheetsOAuthClientId');
        if (sheetsClientInput) sheetsClientInput.value = AppState.settings.sheetsOAuthClientId || '';

        const progressApiInput = document.getElementById('inputSettingSheetCutProgressApi');
        if (progressApiInput) progressApiInput.value = AppState.settings.sheetCutProgressApi || '';
        
        const aiEngineSel = document.getElementById('selectSettingAiEngine');
        if (aiEngineSel) aiEngineSel.value = AppState.settings.aiEngine || 'auto';

        const gptModelSel = document.getElementById('selectSettingGptModel');
        if (gptModelSel) gptModelSel.value = AppState.settings.gptModel || 'gemini-3.5-flash-lite';

        const gptUrlInput = document.getElementById('inputSettingGptProxyUrl');
        if (gptUrlInput) gptUrlInput.value = AppState.settings.gptProxyUrl || '';

        const gptTokenInput = document.getElementById('inputSettingGptProxyToken');
        if (gptTokenInput) gptTokenInput.value = AppState.settings.gptProxyToken || '';

        const gptStatusEl = document.getElementById('gptProxyTestStatus');
        if (gptStatusEl) {
          gptStatusEl.textContent = 'API key OpenAI nằm trên server Cloud Function, không lộ ở trình duyệt.';
          gptStatusEl.className = 'text-[10px] text-slate-500 dark:text-slate-400';
        }

        const geminiInput = document.getElementById('inputSettingGeminiKey');
        if (geminiInput) geminiInput.value = AppState.settings.geminiApiKey || '';
        
        const pinCheck = document.getElementById('checkPinEnabled');
        if (pinCheck) pinCheck.checked = !!AppState.settings.pinEnabled;
        
        const pinVal = document.getElementById('inputSettingPinVal');
        if (pinVal) pinVal.value = AppState.settings.pinValue || '123456';

        // Firebase
        const isFb = !!AppState.settings.firebaseEnabled;
        const fbCheck = document.getElementById('checkFirebaseEnabled');
        if (fbCheck) fbCheck.checked = isFb;
        
        const fbPid = document.getElementById('inputFbProjectId');
        if (fbPid) fbPid.value = AppState.settings.firebaseConfig?.projectId || '';
        
        const fbKey = document.getElementById('inputFbApiKey');
        if (fbKey) fbKey.value = AppState.settings.firebaseConfig?.apiKey || '';
        
        if (typeof toggleFirebaseConfigFields === 'function') toggleFirebaseConfigFields(isFb);

        // Auto-sync settings
        const autoSyncCheck = document.getElementById('checkAutoSyncEnabled');
        if (autoSyncCheck) autoSyncCheck.checked = !!(AppState.settings.autoSyncEnabled);

        const autoSyncInterval = document.getElementById('selectAutoSyncInterval');
        if (autoSyncInterval) autoSyncInterval.value = String(AppState.settings.autoSyncIntervalSec !== undefined ? AppState.settings.autoSyncIntervalSec : '0');

        const autoSyncStartup = document.getElementById('checkAutoSyncOnStartup');
        if (autoSyncStartup) autoSyncStartup.checked = !!(AppState.settings.autoSyncOnStartup);

        toggleAutoSyncSettingsFields(autoSyncCheck ? autoSyncCheck.checked : false);

        // Auto-backup settings
        const autoBackupCheck = document.getElementById('checkAutoBackupEnabled');
        if (autoBackupCheck) {
          autoBackupCheck.checked = !!(AppState.settings && AppState.settings.autoBackupEnabled);
          const cfgBox = document.getElementById('autoBackupConfigBox');
          if (cfgBox) {
            cfgBox.classList.toggle('opacity-40', !autoBackupCheck.checked);
            cfgBox.classList.toggle('pointer-events-none', !autoBackupCheck.checked);
          }
        }
        const autoBackupInterval = document.getElementById('selectAutoBackupInterval');
        if (autoBackupInterval) autoBackupInterval.value = String((AppState.settings && AppState.settings.autoBackupIntervalHours) || 12);

        // Cloudinary settings
        const cldName = document.getElementById('inputCloudinaryCloudName');
        const cldPreset = document.getElementById('inputCloudinaryUploadPreset');
        const cldFolder = document.getElementById('inputCloudinaryFolder');
        if (cldName) cldName.value = AppState.settings?.cloudinaryCloudName || '';
        if (cldPreset) cldPreset.value = AppState.settings?.cloudinaryUploadPreset || '';
        if (cldFolder) cldFolder.value = AppState.settings?.cloudinaryFolder || 'web-cat-cap/nhan-cap';

        openModal('modalSettings');
      } catch (err) {
        console.error('Loi khi mo modal cai dat:', err);
        openModal('modalSettings');
      }
    }
    function saveSettingsForm() {
      const baseline = settingsFormBaseline || getSettingsFormBaseline();
      const sheetWoInput = document.getElementById('inputSettingSheetWO');
      const clientInput = document.getElementById('inputSettingSheetsOAuthClientId');
      const progressApiInput = document.getElementById('inputSettingSheetCutProgressApi');
      const clientId = clientInput.value.trim();
      const progressApiUrl = progressApiInput.value.trim();

      if (clientId || progressApiUrl) {
        if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
          showToast('Nhập Client ID Google OAuth loại Web application.', '⚠️');
          clientInput.focus();
          return;
        }
        if (!window.GoogleSheetsApi) {
          showToast('Chưa nạp được kết nối Google Sheets API. Hãy tải lại trang.', '⚠️');
          return;
        }
        for (const input of [sheetWoInput, progressApiInput]) {
          const url = input.value.trim();
          if (input === sheetWoInput && isPublishedSheetCsv(url)) continue;
          try {
            window.GoogleSheetsApi.parseSource(url);
          } catch (error) {
            showToast(error.message, '⚠️');
            input.focus();
            return;
          }
        }
      }

      const gptProxyUrlVal = (document.getElementById('inputSettingGptProxyUrl')?.value || '').trim();
      if (gptProxyUrlVal && !/^https?:\/\//i.test(gptProxyUrlVal)) {
        showToast('URL GPT Proxy phải bắt đầu bằng https://', '⚠️');
        document.getElementById('inputSettingGptProxyUrl')?.focus();
        return;
      }

      const editedSharedSettings = {
        sheetsOAuthClientId: clientId,
        sheetCutProgressApi: progressApiUrl,
        sheetWO: sheetWoInput.value.trim(),
        sheetCutProgress: document.getElementById('inputSettingSheetCutProgress')?.value.trim() || DEFAULT_CUT_PROGRESS_URL,
        autoSyncEnabled: !!document.getElementById('checkAutoSyncEnabled')?.checked,
        autoSyncIntervalSec: Number.parseInt(document.getElementById('selectAutoSyncInterval')?.value || '0', 10),
        autoSyncOnStartup: !!document.getElementById('checkAutoSyncOnStartup')?.checked,
        autoBackupEnabled: !!document.getElementById('checkAutoBackupEnabled')?.checked,
        autoBackupIntervalHours: Number.parseFloat(document.getElementById('selectAutoBackupInterval')?.value || '12'),
        aiEngine: document.getElementById('selectSettingAiEngine')?.value || 'auto',
        gptProxyUrl: gptProxyUrlVal,
        gptModel: document.getElementById('selectSettingGptModel')?.value || 'gemini-3.5-flash-lite',
        cloudinaryCloudName: (document.getElementById('inputCloudinaryCloudName')?.value || '').trim(),
        cloudinaryUploadPreset: (document.getElementById('inputCloudinaryUploadPreset')?.value || '').trim(),
        cloudinaryFolder: (document.getElementById('inputCloudinaryFolder')?.value || '').trim() || 'web-cat-cap/nhan-cap'
      };

      AppState.settings.aiEngine = editedSharedSettings.aiEngine;
      AppState.settings.gptProxyUrl = editedSharedSettings.gptProxyUrl;
      AppState.settings.gptModel = editedSharedSettings.gptModel;
      AppState.settings.cloudinaryCloudName = editedSharedSettings.cloudinaryCloudName;
      AppState.settings.cloudinaryUploadPreset = editedSharedSettings.cloudinaryUploadPreset;
      AppState.settings.cloudinaryFolder = editedSharedSettings.cloudinaryFolder;
      AppState.settings.gptProxyToken = (document.getElementById('inputSettingGptProxyToken')?.value || '').trim();
      AppState.settings.geminiApiKey = (document.getElementById('inputSettingGeminiKey')?.value || '').trim();
      if (typeof updateAiEngineBadge === 'function') updateAiEngineBadge();
      AppState.settings.pinEnabled = document.getElementById('checkPinEnabled').checked;
      AppState.settings.pinValue = document.getElementById('inputSettingPinVal').value.trim() || '123456';

      // Firebase
      AppState.settings.firebaseEnabled = document.getElementById('checkFirebaseEnabled').checked;
      if (!AppState.settings.firebaseConfig) AppState.settings.firebaseConfig = {};
      const fbPid = document.getElementById('inputFbProjectId').value.trim();
      const fbKey = document.getElementById('inputFbApiKey').value.trim();
      if (fbPid) AppState.settings.firebaseConfig.projectId = fbPid;
      if (fbKey) AppState.settings.firebaseConfig.apiKey = fbKey;

      if (baseline.firebase !== getSettingsFormBaseline().firebase || (AppState.settings.firebaseEnabled && !firestoreDb)) {
        initFirebaseFirestore();
      }
      saveSharedWorkshopSettings(baseline.shared, editedSharedSettings);
      saveState();
      settingsFormBaseline = null;
      closeModal('modalSettings');
      showToast(AppState.settings.firebaseEnabled
        ? 'Đã lưu cấu hình. Cài đặt dùng chung sẽ đồng bộ qua Firestore.'
        : 'Đã lưu cấu hình trên thiết bị này.', '✓');
    }

function showToast(msg, icon = '✓') {
      const toast = document.getElementById('toast');
      document.getElementById('toastMessage').textContent = msg;
      document.getElementById('toastIcon').textContent = icon;
      toast.classList.remove('translate-y-20', 'opacity-0');
      setTimeout(() => toast.classList.add('translate-y-20', 'opacity-0'), 3500);
    }
