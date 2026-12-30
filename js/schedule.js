// ==========================================
// CUTTING SCHEDULE, MACHINES, CAPACITY & WORK ORDERS
// ==========================================

    // Dong modal bang phim Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openModals = document.querySelectorAll('[id^="modal"]:not(.hidden)');
        openModals.forEach(m => {
          if (m.id === 'modalLogin' && (typeof AppState === 'undefined' || !AppState.currentUser)) return;
          closeModal(m.id);
        });
      }
    });
    let draggedScheduleId = null;
    function handleDragStart(e, scheduleId) {
      draggedScheduleId = scheduleId;
      e.dataTransfer.setData('text/plain', scheduleId);
      e.dataTransfer.effectAllowed = 'move';
      e.target.classList.add('dragging');
      document.body.classList.add('is-dragging-card');
    }
    function handleDragEnd(e) {
      e.target.classList.remove('dragging');
      document.querySelectorAll('.drop-zone').forEach(el => el.classList.remove('drag-over'));
      document.body.classList.remove('is-dragging-card');
      draggedScheduleId = null;
    }
    function handleDragOver(e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      e.currentTarget.classList.add('drag-over');
    }
    function handleDragLeave(e) {
      e.currentTarget.classList.remove('drag-over');
    }
    async function handleDrop(e, targetMachineId, targetDayIndex, targetShift, targetDate = null) {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.classList.remove('drag-over');
      const scheduleId = draggedScheduleId || e.dataTransfer.getData('text/plain');
      if (!scheduleId) return;
      const item = AppState.schedule.find(s => s.id === scheduleId);
      if (item) {
        const destShift = targetShift || item.shift || 'Ca 1';
        const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
        const dayObj = weekInfo.days.find(x => x.index === Number(targetDayIndex));
        const assignedDate = targetDate || (dayObj ? dayObj.fullDateStr : item.date);

        if (item.machineId === targetMachineId && Number(item.dayIndex) === Number(targetDayIndex) && item.shift === destShift && item.date === assignedDate) return;

        // KIỂM TRA QUY TẮC MÁY CẮT
        const comp = checkMachineCompatibility(targetMachineId, item);
        if (!comp.allowed) {
          const proceed = await openConfirmDialog({
            title: 'Cảnh Báo Quy Tắc Máy Cắt',
            subtitle: comp.reason,
            itemHtml: `
              <div class="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Máy này được cấu hình ưu tiên hoặc chỉ nhận một số mã cáp nhất định. Bạn có muốn bỏ qua quy tắc để tiếp tục xếp WO này không?
              </div>
            `,
            confirmText: '⚡ Vẫn Tiếp Tục Xếp',
            confirmIcon: '⚠️',
            confirmType: 'warning',
            cancelText: 'Hủy Bỏ'
          });
          if (!proceed) return;
        }

        const targetM = AppState.machines.find(m => m.id === targetMachineId);
        pushUndoState(`Chuyển WO ${item.woNumber} sang ${targetM ? targetM.name : targetMachineId}`);
        item.machineId = targetMachineId;
        item.dayIndex = Number(targetDayIndex);
        item.date = assignedDate;
        item.weekOffset = AppState.weekOffset || 0;
        item.shift = destShift;
        saveState();
        renderAll();
        showToast(`Đã chuyển WO ${item.woNumber} sang ${targetM ? targetM.name : targetMachineId} (${dayObj ? dayObj.name + ' ' + dayObj.dateStr : 'ngày ' + targetDayIndex} - ${destShift})!`, '🚀');
      }
    }

    if (typeof closeConfirmModal !== 'undefined') window.closeConfirmModal = closeConfirmModal;
    if (typeof showAlertModal !== 'undefined') window.showAlertModal = showAlertModal;

    async function removeScheduleItem(scheduleId) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền xóa lệnh cắt khỏi lịch!', '⚠️');
        return;
      }
      const item = AppState.schedule.find(s => s.id === scheduleId);
      if (!item) return;

      const refWo = (AppState.wos || []).find(w => String(w.woNumber) === String(item.woNumber).replace(/-\d+$/, ''));
      const machine = (AppState.machines || []).find(m => m.id === item.machineId);
      const machineName = machine ? machine.name : (item.machineId || 'Máy cắt');
      const shiftName = item.shift || 'Ca làm việc';
      const dateText = item.date ? item.date : (item.dayIndex !== undefined ? `Thứ ${Number(item.dayIndex) + 1}` : '');

      const itemHtml = `
        <div class="bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-3.5 border border-slate-200/90 dark:border-slate-700/80 space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono font-black text-slate-900 dark:text-white text-sm">WO ${escapeHtml(item.woNumber)}</span>
            <span class="font-bold text-blue-700 dark:text-sky-300 font-mono">${Number(item.meters).toLocaleString('vi-VN')}m</span>
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center justify-between gap-2 border-t border-slate-200/60 dark:border-slate-700/60 pt-1.5">
            <span>P/N: <b class="text-slate-800 dark:text-slate-200">${item.pn ? escapeHtml(item.pn) : (refWo?.pn || '---')}</b></span>
            <span>Mã cáp: <b class="text-blue-700 dark:text-sky-400">${escapeHtml(item.cableCode)}</b></span>
          </div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-0.5">
            <span>📍</span>
            <span><b>${escapeHtml(machineName)}</b> • ${escapeHtml(shiftName)} ${dateText ? `(${dateText})` : ''}</span>
          </div>
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          💡 Lệnh này sẽ được đưa trở lại danh sách chờ. Bạn có thể nhấn <kbd class="px-1.5 py-0.5 bg-slate-200/70 dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-600 font-mono text-[10px]">Ctrl + Z</kbd> để hoàn tác bất cứ lúc nào.
        </p>
      `;

      const ok = await openConfirmDialog({
        title: 'Gỡ Lệnh Cắt Khỏi Lịch',
        subtitle: `Bạn có chắc chắn muốn gỡ lệnh WO ${item.woNumber} khỏi ca sản xuất này?`,
        itemHtml: itemHtml,
        confirmText: '🗑️ Gỡ Khỏi Lịch',
        confirmIcon: '🗑️',
        confirmType: 'danger',
        cancelText: 'Giữ Lại'
      });

      if (!ok) return;

      pushUndoState("Xóa WO khỏi lịch");
      AppState.schedule = AppState.schedule.filter(s => s.id !== scheduleId);
      saveState();
      renderAll();
      showToast(`Đã gỡ WO ${item.woNumber} khỏi lịch cắt (Ctrl+Z để hoàn tác)`, '🗑️');
    }

    async function clearEntireSchedule() {
      if (!AppState.schedule || AppState.schedule.length === 0) {
        showToast('Hiện tại lịch cắt đang trống!', 'ℹ️');
        return;
      }
      const count = AppState.schedule.length;
      const ok = await openConfirmDialog({
        title: 'Xóa Toàn Bộ Lịch Cắt',
        subtitle: `Bạn có chắc chắn muốn xóa toàn bộ ${count} lệnh đang xếp trên tất cả máy và ca?`,
        itemHtml: `
          <div class="p-3 bg-rose-50/80 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
            ⚠️ Thao tác này sẽ gỡ sạch toàn bộ lịch cắt của tất cả các máy. Tất cả WO sẽ trở về trạng thái chưa xếp để bạn có thể phân bổ lại.
          </div>
        `,
        confirmText: `🗑️ Xóa Sạch ${count} Lệnh`,
        confirmIcon: '⚠️',
        confirmType: 'danger',
        cancelText: 'Hủy Bỏ'
      });
      if (!ok) return;

      pushUndoState("Xóa toàn bộ lịch");
      AppState.schedule = [];
      saveState();
      renderAll();
      showToast(`Đã xóa toàn bộ ${count} lệnh khỏi lịch cắt (Ctrl+Z để hoàn tác)`, '🗑️');
    }
    // Chuẩn hóa Remark/Line từ cột NOTE trên Sheet (VD: "F3.1, F1 => F3.1" => "F3.1", "F3.2" => "F3.2")
    function getWoLineRemark(wOrRaw) {
      const raw = typeof wOrRaw === 'string' ? wOrRaw : String(wOrRaw?.line || '');
      let target = raw.trim();
      if (!target) return '';

      // Nếu có mũi tên chuyển chuyền (=>, ->, →, ➡), lấy chuyền đích ở sau mũi tên cuối cùng
      const arrowParts = target.split(/\s*(?:=>|->|→|➡)\s*/);
      if (arrowParts.length > 1) {
        const lastPart = arrowParts[arrowParts.length - 1].trim();
        if (lastPart) target = lastPart;
      }

      const upper = target.toUpperCase();
      if (/\bF3[\.\-_]1\b/.test(upper)) return 'F3.1';
      if (/\bF3[\.\-_]2\b/.test(upper)) return 'F3.2';
      if (/\bF1\b/.test(upper)) return 'F1';
      if (/\bF2\b/.test(upper)) return 'F2';
      if (/\bF3\b/.test(upper) || upper.includes('RW') || upper.includes('BOOT')) return 'F3';
      return upper;
    }
    window.getWoLineRemark = getWoLineRemark;

    function getWoLineBadgeClass(remark) {
      const r = String(remark || '').toUpperCase();
      if (r === 'F1') return 'bg-blue-100 text-blue-800 dark:bg-blue-950/85 dark:text-blue-300 border-blue-300 dark:border-blue-700';
      if (r === 'F2') return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/85 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700';
      if (r === 'F3.1') return 'bg-purple-100 text-purple-800 dark:bg-purple-950/85 dark:text-purple-300 border-purple-300 dark:border-purple-700';
      if (r === 'F3.2') return 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/85 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-700';
      if (r.startsWith('F3')) return 'bg-purple-100 text-purple-800 dark:bg-purple-950/85 dark:text-purple-300 border-purple-300 dark:border-purple-700';
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
    window.getWoLineBadgeClass = getWoLineBadgeClass;

    function getWoLineCategory(w) {
      const remark = getWoLineRemark(w);
      if (remark === 'F1') return 'F1';
      if (remark === 'F2') return 'F2';
      if (remark === 'F3.2') return 'F3.2';
      return 'F3.1';
    }

    let currentSchLineTab = 'ALL';

    function setSchLineTab(tab) {
      currentSchLineTab = tab;
      document.querySelectorAll('.tab-sch-line').forEach(btn => {
        btn.classList.remove('bg-blue-600', 'text-white', 'shadow-xs');
        btn.classList.add('bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300');
      });
      const domSuffix = String(tab).replace('.', '_');
      const activeBtn = document.getElementById('tabSchLine' + domSuffix);
      if (activeBtn) {
        activeBtn.classList.remove('bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300');
        activeBtn.classList.add('bg-blue-600', 'text-white', 'shadow-xs');
      }

      const cols = {
        'F1': document.getElementById('colSchContainerF1'),
        'F2': document.getElementById('colSchContainerF2'),
        'F3.1': document.getElementById('colSchContainerF3_1'),
        'F3.2': document.getElementById('colSchContainerF3_2')
      };
      const board = document.getElementById('boxSch3Columns');

      if (tab === 'ALL') {
        if (board) {
          board.classList.remove('grid-cols-1');
          board.classList.add('md:grid-cols-2', 'lg:grid-cols-4');
        }
        Object.values(cols).forEach(el => { if (el) el.classList.remove('hidden'); });
      } else {
        if (board) {
          board.classList.remove('md:grid-cols-2', 'lg:grid-cols-4');
          board.classList.add('grid-cols-1');
        }
        Object.entries(cols).forEach(([key, el]) => {
          if (!el) return;
          if (key === tab) el.classList.remove('hidden');
          else el.classList.add('hidden');
        });
      }
    }

    function getWoScheduleInfo(woNumber) {
      if (!AppState.schedule || !AppState.schedule.length || !woNumber) {
        return { isScheduled: false, scheduledPcs: 0, scheduledMeters: 0, machines: [], details: [] };
      }
      const cleanWo = String(woNumber).replace(/-\d+$/, '').trim().toLowerCase();
      const items = AppState.schedule.filter(s => {
        const sWo = String(s.woNumber || '').replace(/-\d+$/, '').trim().toLowerCase();
        return sWo === cleanWo;
      });
      if (!items.length) {
        return { isScheduled: false, scheduledPcs: 0, scheduledMeters: 0, machines: [], details: [] };
      }

      let scheduledPcs = 0;
      let scheduledMeters = 0;
      const machineMap = new Map();
      const details = [];

      items.forEach(it => {
        const p = Number(it.pcs) || 0;
        const mtr = Number(it.meters) || 0;
        scheduledPcs += p;
        scheduledMeters += mtr;
        const m = (AppState.machines || []).find(x => x.id === it.machineId);
        const rawName = m ? m.name : it.machineId;
        const mName = rawName.replace(/Máy Cắt Cáp Tự Động /i, 'Máy ').replace(/Máy Cắt Cáp /i, 'Máy ');
        machineMap.set(it.machineId, mName);
        details.push({
          machineId: it.machineId,
          machineName: mName,
          shift: it.shift || 'Ca 1',
          pcs: p,
          meters: mtr,
          date: it.date || ''
        });
      });

      return {
        isScheduled: true,
        scheduledPcs,
        scheduledMeters,
        machines: Array.from(machineMap.values()),
        details,
        items
      };
    }
    window.getWoScheduleInfo = getWoScheduleInfo;

    // TÍNH TOÁN CHÍNH XÁC SỐ LƯỢNG THỰC TẾ CÒN LẠI CẦN CẮT (TRỪ ĐÃ CẮT DỞ DANG VÀ ĐÃ XẾP TRÊN CA)
    function getWoScheduleRemaining(wo) {
      if (!wo) {
        return {
          singleLen: 10,
          totalQty: 0,
          totalMeters: 0,
          cutQty: 0,
          cutMeters: 0,
          cutPercent: 0,
          uncutQty: 0,
          uncutMeters: 0,
          scheduledPcs: 0,
          scheduledMeters: 0,
          remainPcs: 0,
          remainMeters: 0,
          isFullyScheduled: false,
          isFullyScheduledOrDone: false,
          isDone: false,
          schDetails: []
        };
      }
      const singleLen = Number(wo.length) || 10;
      const totalQty = Math.max(1, Number(wo.qty) || 1);
      const totalMeters = Number(wo.totalMeters) || Math.round(totalQty * singleLen * 10) / 10;

      // Số lượng đã cắt thực tế (từ Sheet hoặc trạng thái hoàn thành)
      const isDone = (wo.status === 'done');
      const cutQty = isDone ? totalQty : Math.min(totalQty, Number(wo.cutQty) || 0);
      const cutMeters = isDone ? totalMeters : Math.min(totalMeters, Number(wo.cutMeters) || Math.round(cutQty * singleLen * 10) / 10);
      const cutPercent = isDone ? 100 : (wo.cutPercent !== undefined ? Number(wo.cutPercent) : (totalQty > 0 ? Math.min(100, Math.round((cutQty / totalQty) * 100)) : 0));

      // Số lượng còn thiếu cần cắt (sau khi đã trừ phần cắt dở dang)
      const uncutQty = isDone ? 0 : Math.max(0, totalQty - cutQty);
      const uncutMeters = isDone ? 0 : Math.max(0, Math.round((totalMeters - cutMeters) * 10) / 10);

      // Số lượng đã được xếp trên các ca của lịch máy cắt
      const schInfo = getWoScheduleInfo(wo.woNumber);
      const scheduledPcs = Number(schInfo.scheduledPcs) || 0;
      const scheduledMeters = Number(schInfo.scheduledMeters) || Math.round(scheduledPcs * singleLen * 10) / 10;

      // Số lượng CÒN LẠI THỰC SỰ CHƯA XẾP VÀO CA NÀO:
      // = Tổng đơn - Đã cắt dở dang - Đã xếp trên máy
      const remainPcs = isDone ? 0 : Math.max(0, uncutQty - scheduledPcs);
      const remainMeters = isDone ? 0 : Math.max(0, Math.round(remainPcs * singleLen * 10) / 10);

      const isFullyScheduled = (scheduledPcs >= uncutQty && uncutQty > 0);
      const isFullyScheduledOrDone = (isDone || uncutQty === 0 || isFullyScheduled);

      return {
        singleLen,
        totalQty,
        totalMeters,
        cutQty,
        cutMeters,
        cutPercent,
        uncutQty,
        uncutMeters,
        scheduledPcs,
        scheduledMeters,
        remainPcs,
        remainMeters,
        isFullyScheduled,
        isFullyScheduledOrDone,
        isDone,
        schDetails: schInfo.details || []
      };
    }
    window.getWoScheduleRemaining = getWoScheduleRemaining;

    function onToggleSchHideScheduled(checked) {
      const searchVal = document.getElementById('inputSearchSchWo')?.value || '';
      renderSch3Columns(searchVal);
    }

    function onSearchSchWoInput(val) {
      const clearBtn = document.getElementById('btnClearSearchSchWo');
      if (clearBtn) {
        if (val && val.trim()) clearBtn.classList.remove('hidden');
        else clearBtn.classList.add('hidden');
      }
      renderSch3Columns(val);
    }

    function clearSchWoSearch() {
      const input = document.getElementById('inputSearchSchWo');
      if (input) input.value = '';
      const clearBtn = document.getElementById('btnClearSearchSchWo');
      if (clearBtn) clearBtn.classList.add('hidden');
      renderSch3Columns('');
    }

    function renderSch3Columns(searchQuery = '') {
      const q = (searchQuery || '').trim().toLowerCase();
      const machineId = document.getElementById('inputSchMachineId')?.value || '';
      const selectedWoId = document.getElementById('selectSchWo')?.value || '';
      const hideScheduled = document.getElementById('chkSchHideScheduled')?.checked || false;

      const f1List = [];
      const f2List = [];
      const f3_1List = [];
      const f3_2List = [];

      (AppState.wos || []).forEach(w => {
        if (q) {
          const matchWo = String(w.woNumber || '').toLowerCase().includes(q);
          const matchCable = String(w.cableCode || '').toLowerCase().includes(q);
          const matchPn = String(w.pn || '').toLowerCase().includes(q);
          const matchDesc = String(w.desc || '').toLowerCase().includes(q);
          const matchCust = String(w.customer || '').toLowerCase().includes(q);
          const matchLine = getWoLineRemark(w).toLowerCase().includes(q) || String(w.line || '').toLowerCase().includes(q);
          if (!matchWo && !matchCable && !matchPn && !matchDesc && !matchCust && !matchLine) return;
        }

        const rem = getWoScheduleRemaining(w);
        if (hideScheduled && rem.isFullyScheduledOrDone) {
          return;
        }

        const cat = getWoLineCategory(w);
        if (cat === 'F1') f1List.push(w);
        else if (cat === 'F2') f2List.push(w);
        else if (cat === 'F3.2') f3_2List.push(w);
        else f3_1List.push(w);
      });

      // Sort: unscheduled first, then scheduled/done
      const statusOrder = { 'pending': 1, 'partial': 2, 'done': 3 };
      const sortFn = (a, b) => {
        const remA = getWoScheduleRemaining(a);
        const remB = getWoScheduleRemaining(b);
        const fullA = remA.isFullyScheduledOrDone ? 1 : 0;
        const fullB = remB.isFullyScheduledOrDone ? 1 : 0;
        if (fullA !== fullB) return fullA - fullB;
        const oA = statusOrder[a.status] || 1;
        const oB = statusOrder[b.status] || 1;
        if (oA !== oB) return oA - oB;
        return String(a.woNumber || '').localeCompare(String(b.woNumber || ''));
      };
      f1List.sort(sortFn);
      f2List.sort(sortFn);
      f3_1List.sort(sortFn);
      f3_2List.sort(sortFn);

      const badgeF1 = document.getElementById('badgeCountSchF1'); if (badgeF1) badgeF1.textContent = f1List.length;
      const badgeF2 = document.getElementById('badgeCountSchF2'); if (badgeF2) badgeF2.textContent = f2List.length;
      const badgeF3_1 = document.getElementById('badgeCountSchF3_1'); if (badgeF3_1) badgeF3_1.textContent = f3_1List.length;
      const badgeF3_2 = document.getElementById('badgeCountSchF3_2'); if (badgeF3_2) badgeF3_2.textContent = f3_2List.length;

      const headerF1 = document.getElementById('colSchHeaderCountF1'); if (headerF1) headerF1.textContent = `${f1List.length} lệnh`;
      const headerF2 = document.getElementById('colSchHeaderCountF2'); if (headerF2) headerF2.textContent = `${f2List.length} lệnh`;
      const headerF3_1 = document.getElementById('colSchHeaderCountF3_1'); if (headerF3_1) headerF3_1.textContent = `${f3_1List.length} lệnh`;
      const headerF3_2 = document.getElementById('colSchHeaderCountF3_2'); if (headerF3_2) headerF3_2.textContent = `${f3_2List.length} lệnh`;

      renderColCards('colSchListF1', f1List, machineId, selectedWoId, 'F1');
      renderColCards('colSchListF2', f2List, machineId, selectedWoId, 'F2');
      renderColCards('colSchListF3_1', f3_1List, machineId, selectedWoId, 'F3.1');
      renderColCards('colSchListF3_2', f3_2List, machineId, selectedWoId, 'F3.2');
    }

    function renderColCards(containerId, list, machineId, selectedWoId, defaultCat) {
      const container = document.getElementById(containerId);
      if (!container) return;
      if (!list || list.length === 0) {
        container.innerHTML = `
          <div class="py-8 px-3 text-center text-slate-400 dark:text-slate-500 text-xs italic">
            Không có lệnh WO nào
          </div>
        `;
        return;
      }

      let html = '';
      list.forEach(w => {
        const isSelected = schSelectedWoIds.has(w.id);
        const comp = checkMachineCompatibility(machineId, w);
        const rem = getWoScheduleRemaining(w);
        const singleLen = rem.singleLen;

        let statusBadge = '';
        if (rem.isDone) {
          statusBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">✓ Đã đủ</span>`;
        } else if (rem.isFullyScheduled) {
          const machShort = rem.schDetails.length === 1 
            ? `${rem.schDetails[0].machineName} (${rem.schDetails[0].shift})` 
            : `${rem.schDetails.map(d => d.machineName).join(', ')}`;
          statusBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-100 text-cyan-900 dark:bg-cyan-950/80 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800 flex items-center gap-1" title="Đã xếp đủ trên: ${escapeHtml(machShort)}"><span class="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>⚙️ Đã xếp: ${escapeHtml(machShort)}</span>`;
        } else if (rem.scheduledPcs > 0) {
          statusBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-100 text-cyan-900 dark:bg-cyan-950/80 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800" title="Đã xếp ${rem.scheduledPcs}/${rem.uncutQty} sợi">📅 Đã xếp ${rem.scheduledPcs}/${rem.uncutQty}s</span>`;
        } else if (rem.cutQty > 0) {
          statusBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">⏳ Dở ${rem.cutPercent}% (${rem.cutQty}/${rem.totalQty}s)</span>`;
        } else {
          statusBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">⚪ Chưa cắt</span>`;
        }

        const remarkLabel = getWoLineRemark(w) || defaultCat;
        const lineBadgeColor = getWoLineBadgeClass(remarkLabel);

        let cardClasses = '';
        if (isSelected) {
          cardClasses = 'border-blue-500 ring-2 ring-blue-500 bg-blue-50/90 dark:bg-blue-900/40 dark:border-blue-500 shadow-sm';
        } else if (rem.isFullyScheduledOrDone) {
          cardClasses = 'border-cyan-200/90 dark:border-cyan-900/50 bg-cyan-50/25 dark:bg-cyan-950/20 hover:border-cyan-400 dark:hover:border-cyan-700 opacity-80 shadow-2xs';
        } else {
          cardClasses = 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 shadow-2xs';
        }

        let remainPill = '';
        if (rem.isDone) {
          remainPill = `<span class="text-amber-600 dark:text-amber-400 font-semibold">+Cắt bù</span>`;
        } else if (rem.isFullyScheduled) {
          remainPill = `<span class="text-cyan-700 dark:text-cyan-400 font-semibold text-[10px] flex items-center gap-0.5">🔒 Đã đủ lịch (${rem.scheduledPcs}s)</span>`;
        } else if (rem.cutQty > 0) {
          remainPill = `<span class="font-medium text-slate-600 dark:text-slate-400">Còn cần cắt: <strong class="text-amber-600 dark:text-amber-400 font-bold">${rem.remainPcs}s (${rem.remainMeters}m)</strong></span>`;
        } else if (rem.scheduledPcs > 0) {
          remainPill = `<span class="font-medium text-slate-600 dark:text-slate-400">Còn chưa xếp: <strong class="text-blue-600 dark:text-blue-400 font-bold">${rem.remainPcs}s (${rem.remainMeters}m)</strong></span>`;
        } else {
          remainPill = `<span class="font-medium text-slate-600 dark:text-slate-400">Cần cắt: <strong class="text-blue-600 dark:text-blue-400 font-bold">${rem.remainPcs}s (${rem.remainMeters}m)</strong></span>`;
        }

        const qtyDisplay = (rem.cutQty > 0)
          ? `<span>${singleLen}m/sợi • Đã cắt <strong class="text-amber-600 dark:text-amber-400">${rem.cutQty}s</strong>/Tổng ${rem.totalQty}s</span>`
          : `<span>${singleLen}m/sợi • <strong class="text-slate-700 dark:text-slate-200">Tổng ${rem.totalQty}s</strong></span>`;

        html += `
          <div class="sch-wo-card group relative p-2.5 rounded-xl border transition-all cursor-pointer ${cardClasses}"
               data-wo-id="${w.id}"
               data-fully-scheduled="${rem.isFullyScheduledOrDone}"
               onclick="toggleSchWoSelection('${w.id}', event)">
            <div class="flex items-center justify-between gap-1 mb-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <input type="checkbox" class="sch-card-checkbox rounded text-blue-600 cursor-pointer pointer-events-none" ${isSelected ? 'checked' : ''} />
                <span class="font-bold text-xs text-slate-800 dark:text-slate-100 font-mono tracking-tight">WO ${w.woNumber}</span>
                <span class="px-1.5 py-0.2 rounded text-[9px] font-bold border ${lineBadgeColor}" title="${escapeHtml(w.line || remarkLabel)}">${escapeHtml(remarkLabel)}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${statusBadge}
                <span class="sch-card-check ${isSelected ? '' : 'hidden'} text-blue-600 dark:text-blue-400 font-bold text-xs ml-0.5">✓</span>
              </div>
            </div>
            <div class="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate" title="${w.cableCode}">
              ${w.cableCode}
            </div>
            ${w.pn ? `<div class="text-[10px] text-slate-400 dark:text-slate-500 truncate" title="${w.pn}">P/N: ${w.pn}</div>` : ''}
            <div class="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
              ${qtyDisplay}
              ${remainPill}
            </div>
            ${!comp.allowed ? `<div class="mt-1 text-[9px] text-amber-600 dark:text-amber-400 flex items-center gap-1">⚠️ <span class="truncate">${comp.reason}</span></div>` : ''}
          </div>
        `;
      });

      container.innerHTML = html;
    }

    let schSelectedWoIds = new Set();
    window.schSelectedWoIds = schSelectedWoIds;

    function toggleSchWoSelection(woId, event) {
      if (event) event.stopPropagation();
      if (schSelectedWoIds.has(woId)) {
        schSelectedWoIds.delete(woId);
      } else {
        schSelectedWoIds.add(woId);
      }
      updateSchSelectionUI();
    }
    window.toggleSchWoSelection = toggleSchWoSelection;
    window.selectSchWoCard = toggleSchWoSelection;

    function updateSchSelectionUI() {
      const hiddenInput = document.getElementById('selectSchWo');
      if (hiddenInput) {
        hiddenInput.value = Array.from(schSelectedWoIds).join(',');
      }

      const countBadge = document.getElementById('schSelectedCountBadge');
      if (countBadge) countBadge.textContent = schSelectedWoIds.size;

      document.querySelectorAll('.sch-wo-card').forEach(card => {
        const id = card.dataset.woId;
        const isSelected = schSelectedWoIds.has(id);
        const check = card.querySelector('.sch-card-check');
        const chkBox = card.querySelector('.sch-card-checkbox');
        const isFully = (card.dataset.fullyScheduled === 'true');

        if (chkBox) chkBox.checked = isSelected;

        if (isSelected) {
          card.classList.add('border-blue-500', 'ring-2', 'ring-blue-500', 'bg-blue-50/90', 'dark:bg-blue-900/40', 'dark:border-blue-500', 'shadow-sm');
          card.classList.remove('border-slate-200', 'dark:border-slate-800', 'bg-white', 'dark:bg-slate-900', 'border-cyan-200/90', 'dark:border-cyan-900/50', 'bg-cyan-50/25', 'dark:bg-cyan-950/20', 'opacity-80', 'shadow-2xs');
          if (check) check.classList.remove('hidden');
        } else {
          card.classList.remove('border-blue-500', 'ring-2', 'ring-blue-500', 'bg-blue-50/90', 'dark:bg-blue-900/40', 'dark:border-blue-500', 'shadow-sm');
          if (isFully) {
            card.classList.add('border-cyan-200/90', 'dark:border-cyan-900/50', 'bg-cyan-50/25', 'dark:bg-cyan-950/20', 'opacity-80', 'shadow-2xs');
          } else {
            card.classList.add('border-slate-200', 'dark:border-slate-800', 'bg-white', 'dark:bg-slate-900', 'shadow-2xs');
          }
          if (check) check.classList.add('hidden');
        }
      });

      const infoBox = document.getElementById('boxSchWoInfo');
      const btnConfirm = document.getElementById('btnConfirmAddSchedule');

      if (schSelectedWoIds.size === 0) {
        if (infoBox) infoBox.classList.add('hidden');
        if (btnConfirm) {
          btnConfirm.innerHTML = `<span>➕ Xếp Vào Lịch Ca</span>`;
        }
        const pcsInput = document.getElementById('inputSchPcs'); if (pcsInput) pcsInput.value = '';
        const mtrsInput = document.getElementById('inputSchMeters'); if (mtrsInput) mtrsInput.value = '';
        return;
      }

      if (schSelectedWoIds.size === 1) {
        const singleWoId = Array.from(schSelectedWoIds)[0];
        const w = AppState.wos.find(x => x.id === singleWoId);
        if (w) {
          const rem = getWoScheduleRemaining(w);
          const hiddenInput = document.getElementById('selectSchWo');
          if (hiddenInput) hiddenInput.value = w.id;

          if (infoBox) {
            infoBox.classList.remove('hidden');
            let progressNoteHtml = '';
            if (rem.cutQty > 0) {
              progressNoteHtml = `
                <div class="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between flex-wrap gap-2">
                  <span>⏳ <b>Lệnh đang cắt dở dang:</b> Đã cắt <b>${rem.cutQty}/${rem.totalQty} sợi</b> (${rem.cutMeters.toLocaleString()}m • ${rem.cutPercent}%)</span>
                  <span>🎯 <b>Số lượng thực tế còn cần cắt:</b> <b class="text-blue-700 dark:text-sky-300 font-mono font-bold">${rem.remainPcs} sợi • ${rem.remainMeters.toLocaleString()}m</b></span>
                </div>
              `;
            } else if (rem.scheduledPcs > 0) {
              progressNoteHtml = `
                <div class="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-900 dark:text-cyan-200 flex items-center justify-between flex-wrap gap-2">
                  <span>📅 Đã xếp trên máy khác: <b>${rem.scheduledPcs}/${rem.totalQty} sợi</b></span>
                  <span>⚡ Còn lại chưa xếp: <b class="text-blue-700 dark:text-sky-300 font-mono font-bold">${rem.remainPcs} sợi • ${rem.remainMeters.toLocaleString()}m</b></span>
                </div>
              `;
            }

            infoBox.innerHTML = `
              <div class="space-y-2">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-slate-800 dark:text-white">WO ${escapeHtml(w.woNumber)} • ${escapeHtml(w.cableCode)}</span>
                    <span class="px-2 py-0.5 rounded-full font-bold text-[10px] border ${getWoLineBadgeClass(getWoLineRemark(w) || getWoLineCategory(w))}" title="${escapeHtml(w.line || '')}">${escapeHtml(getWoLineRemark(w) || getWoLineCategory(w))}</span>
                    ${rem.isDone ? '<span class="text-xs font-bold text-emerald-600">✓ Đã hoàn thành (Chế độ cắt bù)</span>' : ''}
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-slate-600 dark:text-slate-300 text-xs font-semibold">Quy cách: ${rem.singleLen} m/sợi</span>
                    <span class="text-[11px] text-slate-500 dark:text-slate-400">Tổng đơn: ${rem.totalMeters.toLocaleString()}m (${rem.totalQty} sợi)</span>
                  </div>
                </div>
                ${progressNoteHtml}
                <div class="flex items-center gap-2 flex-wrap pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <span class="text-slate-500 dark:text-slate-400 text-xs font-medium">⚡ Chọn nhanh số sợi cắt:</span>
                  <button type="button" onclick="setSchQuickPcs(1)" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold text-xs border border-amber-300 transition-colors cursor-pointer">+1 sợi</button>
                  <button type="button" onclick="setSchQuickPcs(2)" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold text-xs border border-amber-300 transition-colors cursor-pointer">+2 sợi</button>
                  <button type="button" onclick="setSchQuickPcs(5)" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-bold text-xs border border-amber-300 transition-colors cursor-pointer">+5 sợi</button>
                  <button type="button" onclick="setSchQuickPcs('full')" class="px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-bold text-xs border border-blue-300 transition-colors cursor-pointer">🎯 Toàn bộ còn lại (${rem.remainPcs > 0 ? rem.remainPcs : (rem.isFullyScheduledOrDone ? 1 : rem.uncutQty)} sợi)</button>
                </div>
              </div>
            `;
          }

          const defaultPcs = rem.remainPcs > 0 ? rem.remainPcs : (rem.isFullyScheduledOrDone ? 1 : rem.uncutQty);
          setSchQuickPcs(defaultPcs);

          if (btnConfirm) {
            const mtrs = Number(document.getElementById('inputSchMeters')?.value || Math.round(defaultPcs * rem.singleLen * 10) / 10);
            btnConfirm.innerHTML = `<span>➕ Xếp Vào Lịch Ca (1 Lệnh • ${defaultPcs} sợi • ${mtrs.toLocaleString()}m)</span>`;
          }
        }
      } else {
        let totalPcs = 0;
        let totalMeters = 0;
        const chipsHtml = [];

        schSelectedWoIds.forEach(id => {
          const w = AppState.wos.find(x => x.id === id);
          if (w) {
            const rem = getWoScheduleRemaining(w);
            const targetPcs = rem.remainPcs > 0 ? rem.remainPcs : (rem.isFullyScheduledOrDone ? 1 : rem.uncutQty);
            const mtrs = Math.round(targetPcs * rem.singleLen * 10) / 10;
            totalPcs += targetPcs;
            totalMeters += mtrs;
            const extraTag = rem.cutQty > 0 ? ` • dở ${rem.cutPercent}%` : (rem.scheduledPcs > 0 ? ` • đã xếp ${rem.scheduledPcs}s` : '');
            chipsHtml.push(`
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-100 dark:bg-blue-900/80 text-blue-900 dark:text-blue-200 text-[11px] font-mono border border-blue-300 dark:border-blue-700">
                <b>WO ${escapeHtml(w.woNumber)}</b> (${targetPcs}s • ${mtrs}m${extraTag})
                <button type="button" onclick="toggleSchWoSelection('${w.id}', event)" class="hover:text-rose-600 font-bold ml-0.5 cursor-pointer">&times;</button>
              </span>
            `);
          }
        });

        if (infoBox) {
          infoBox.classList.remove('hidden');
          infoBox.innerHTML = `
            <div class="flex items-center justify-between flex-wrap gap-2 pb-1.5 border-b border-slate-200/60 dark:border-slate-700/60">
              <div class="flex items-center gap-2">
                <span class="font-extrabold text-blue-800 dark:text-blue-300 text-sm">Đã chọn ${schSelectedWoIds.size} lệnh WO</span>
                <span class="text-xs text-slate-500 dark:text-slate-400">| Tổng số lượng còn lại: <b class="text-amber-800 dark:text-amber-300 font-mono font-bold">${totalPcs}</b> sợi • <b class="text-blue-700 dark:text-blue-400 font-mono font-bold">${totalMeters.toLocaleString()}m</b></span>
              </div>
              <button type="button" onclick="clearSchSelection()" class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer">Bỏ chọn tất cả</button>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap max-h-24 overflow-y-auto custom-scroll pt-1">
              ${chipsHtml.join('')}
            </div>
          `;
        }

        const pcsInput = document.getElementById('inputSchPcs');
        if (pcsInput) pcsInput.value = totalPcs;
        const mtrsInput = document.getElementById('inputSchMeters');
        if (mtrsInput) mtrsInput.value = totalMeters;

        if (btnConfirm) {
          btnConfirm.innerHTML = `<span>➕ Xếp Tất Cả ${schSelectedWoIds.size} Lệnh Vào Ca (${totalPcs} sợi • ${totalMeters.toLocaleString()}m)</span>`;
        }
      }
    }
    window.updateSchSelectionUI = updateSchSelectionUI;

    function selectSchSmallWos(maxLen = 100) {
      const activeLineTab = currentSchLineTab || 'ALL';
      const q = (document.getElementById('inputSearchSchWo')?.value || '').trim().toLowerCase();
      const hideScheduled = document.getElementById('chkSchHideScheduled')?.checked || false;
      let countAdded = 0;

      (AppState.wos || []).forEach(w => {
        const cat = getWoLineCategory(w);
        if (activeLineTab !== 'ALL' && cat !== activeLineTab) return;
        if (q) {
          const matchWo = String(w.woNumber || '').toLowerCase().includes(q);
          const matchCable = String(w.cableCode || '').toLowerCase().includes(q);
          const matchPn = String(w.pn || '').toLowerCase().includes(q);
          if (!matchWo && !matchCable && !matchPn) return;
        }
        const rem = getWoScheduleRemaining(w);
        if (hideScheduled && rem.isFullyScheduledOrDone) return;
        if (rem.uncutQty === 0) return; // Đã hoàn thành 100%

        const singleLen = rem.singleLen;
        const remainMeters = rem.remainMeters > 0 ? rem.remainMeters : rem.uncutMeters;

        if (singleLen <= maxLen || (maxLen === 100 && remainMeters <= 500)) {
          if (!rem.isFullyScheduledOrDone && rem.remainPcs > 0) {
            schSelectedWoIds.add(w.id);
            countAdded++;
          }
        }
      });

      updateSchSelectionUI();
      showToast(`Đã chọn ${schSelectedWoIds.size} lệnh WO nhỏ (≤ ${maxLen}m)!`, '⚡');
    }
    window.selectSchSmallWos = selectSchSmallWos;

    function selectSchSameCableWos() {
      if (schSelectedWoIds.size === 0) {
        showToast('Vui lòng click chọn 1 WO mẫu trước để biết mã cáp cần gom!', 'ℹ️');
        return;
      }
      const chosenCodes = new Set();
      schSelectedWoIds.forEach(id => {
        const w = AppState.wos.find(x => x.id === id);
        if (w && w.cableCode) chosenCodes.add(w.cableCode);
      });

      const activeLineTab = currentSchLineTab || 'ALL';
      const q = (document.getElementById('inputSearchSchWo')?.value || '').trim().toLowerCase();
      const hideScheduled = document.getElementById('chkSchHideScheduled')?.checked || false;

      (AppState.wos || []).forEach(w => {
        if (!chosenCodes.has(w.cableCode)) return;
        const cat = getWoLineCategory(w);
        if (activeLineTab !== 'ALL' && cat !== activeLineTab) return;
        if (q) {
          const matchWo = String(w.woNumber || '').toLowerCase().includes(q);
          const matchCable = String(w.cableCode || '').toLowerCase().includes(q);
          const matchPn = String(w.pn || '').toLowerCase().includes(q);
          if (!matchWo && !matchCable && !matchPn) return;
        }
        const rem = getWoScheduleRemaining(w);
        if (hideScheduled && rem.isFullyScheduledOrDone) return;
        if (rem.uncutQty === 0) return;

        if (!rem.isFullyScheduledOrDone && rem.remainPcs > 0) {
          schSelectedWoIds.add(w.id);
        }
      });

      updateSchSelectionUI();
      showToast(`Đã chọn ${schSelectedWoIds.size} lệnh WO có cùng mã cáp!`, '🔗');
    }
    window.selectSchSameCableWos = selectSchSameCableWos;

    function selectSchAllVisible() {
      const activeLineTab = currentSchLineTab || 'ALL';
      const q = (document.getElementById('inputSearchSchWo')?.value || '').trim().toLowerCase();
      const hideScheduled = document.getElementById('chkSchHideScheduled')?.checked || false;

      (AppState.wos || []).forEach(w => {
        const cat = getWoLineCategory(w);
        if (activeLineTab !== 'ALL' && cat !== activeLineTab) return;
        if (q) {
          const matchWo = String(w.woNumber || '').toLowerCase().includes(q);
          const matchCable = String(w.cableCode || '').toLowerCase().includes(q);
          const matchPn = String(w.pn || '').toLowerCase().includes(q);
          if (!matchWo && !matchCable && !matchPn) return;
        }
        const rem = getWoScheduleRemaining(w);
        if (hideScheduled && rem.isFullyScheduledOrDone) return;
        if (rem.uncutQty === 0) return;

        if (!rem.isFullyScheduledOrDone && rem.remainPcs > 0) {
          schSelectedWoIds.add(w.id);
        }
      });

      updateSchSelectionUI();
      showToast(`Đã chọn ${schSelectedWoIds.size} lệnh WO đang hiển thị!`, '☑️');
    }
    window.selectSchAllVisible = selectSchAllVisible;

    function clearSchSelection() {
      schSelectedWoIds.clear();
      updateSchSelectionUI();
    }
    window.clearSchSelection = clearSchSelection;

    function openAddScheduleModal(machineId, dayIndex, shift, targetDate = null) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền xếp thêm lệnh cắt vào ca!', '⚠️');
        return;
      }
      try {
        const mIdInput = document.getElementById('inputSchMachineId'); if (mIdInput) mIdInput.value = machineId;
        const dayInput = document.getElementById('inputSchDayIndex'); if (dayInput) dayInput.value = dayIndex;
        const dateInput = document.getElementById('inputSchDate'); if (dateInput) dateInput.value = targetDate || '';
        const shiftVal = shift || 'Ca 1';
        const shiftSelect = document.getElementById('selectSchShift');
        if (shiftSelect) shiftSelect.value = shiftVal;
        const m = (AppState.machines || []).find(x => x.id === machineId);
        
        const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
        const dayObj = weekInfo.days.find(x => x.index === Number(dayIndex)) || { name: 'Thứ ' + (Number(dayIndex) + 1), dateStr: '' };
        const lblTarget = document.getElementById('labelSchTarget');
        if (lblTarget) {
          const dateNotice = dayObj.dateStr ? ` (${dayObj.dateStr})` : '';
          const todayBadge = dayObj.isToday ? ' [🟢 HÔM NAY]' : '';
          lblTarget.textContent = `${m ? m.name : machineId} - ${dayObj.name}${dateNotice}${todayBadge} - ${shiftVal}`;
        }

        schSelectedWoIds.clear();
        const hiddenInput = document.getElementById('selectSchWo');
        if (hiddenInput) hiddenInput.value = '';
        const searchInput = document.getElementById('inputSearchSchWo');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('btnClearSearchSchWo');
        if (clearBtn) clearBtn.classList.add('hidden');
        const hideChk = document.getElementById('chkSchHideScheduled');
        if (hideChk) hideChk.checked = false;

        setSchLineTab('ALL');
        renderSch3Columns('');
        if (window.innerWidth < 768) {
          const firstNonEmpty = ['F1', 'F2', 'F3.1', 'F3.2'].find(tab => {
            const cnt = Number(document.getElementById('badgeCountSch' + tab.replace('.', '_'))?.textContent || 0);
            return cnt > 0;
          });
          setSchLineTab(firstNonEmpty || 'F1');
        }
        updateSchSelectionUI();

        const pcsInput = document.getElementById('inputSchPcs'); if (pcsInput) pcsInput.value = '';
        const mtrsInput = document.getElementById('inputSchMeters'); if (mtrsInput) mtrsInput.value = '';
        const noteInput = document.getElementById('inputSchNote'); if (noteInput) noteInput.value = `Cắt theo ${shiftVal}`;
        const infoBox = document.getElementById('boxSchWoInfo');
        if (infoBox) infoBox.classList.add('hidden');
        openModal('modalAddSchedule');
      } catch (err) {
        console.error('Lỗi khi mở modal xếp lịch:', err);
        openModal('modalAddSchedule');
      }
    }

    function onSelectSchWoChange() {
      const hiddenVal = document.getElementById('selectSchWo')?.value || '';
      const woId = Array.from(schSelectedWoIds)[0] || hiddenVal.split(',')[0];
      const w = AppState.wos.find(x => x.id === woId);
      const infoBox = document.getElementById('boxSchWoInfo');
      const chosenLbl = document.getElementById('labelSchWoChosen');
      const lineLbl = document.getElementById('labelSchWoLine');
      const statusLbl = document.getElementById('labelSchWoStatus');
      const lenLbl = document.getElementById('labelSchWoLength');
      const totalLbl = document.getElementById('labelSchWoTotal');

      if (!w) {
        if (infoBox) infoBox.classList.add('hidden');
        document.getElementById('inputSchPcs').value = '';
        document.getElementById('inputSchMeters').value = '';
        return;
      }
      if (infoBox) infoBox.classList.remove('hidden');

      const rem = getWoScheduleRemaining(w);
      if (chosenLbl) chosenLbl.textContent = `WO ${w.woNumber} • ${w.cableCode}`;
      if (lenLbl) lenLbl.textContent = `Quy cách: ${rem.singleLen} m/sợi`;
      if (totalLbl) totalLbl.textContent = `Tổng đơn: ${rem.totalMeters.toLocaleString()}m (${rem.totalQty} sợi)`;

      const remark = getWoLineRemark(w) || getWoLineCategory(w);
      if (lineLbl) {
        lineLbl.textContent = remark;
        lineLbl.title = w.line || remark;
        lineLbl.className = `px-2 py-0.5 rounded-full font-bold text-[10px] border ${getWoLineBadgeClass(remark)}`;
      }

      if (rem.isDone) {
        if (statusLbl) statusLbl.innerHTML = `<span class="text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">✓ WO đã hoàn thành (${rem.totalQty}/${rem.totalQty} sợi)</span> <span class="text-amber-700 dark:text-amber-400 text-[10px] ml-1 font-semibold">→ Chế độ cắt bù thêm</span>`;
        setSchQuickPcs(1);
      } else if (rem.isFullyScheduled) {
        const machList = rem.schDetails.map(d => `${d.machineName} - ${d.shift} (${d.pcs}s)`).join(', ');
        if (statusLbl) statusLbl.innerHTML = `
          <span class="text-cyan-800 dark:text-cyan-300 font-bold bg-cyan-100 dark:bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-300 dark:border-cyan-800">
            🔒 Đang xếp: ${machList}
          </span>
          <span class="text-amber-600 dark:text-amber-400 text-[10px] ml-1 font-semibold">
            (Đã đủ ${rem.scheduledPcs}/${rem.uncutQty} sợi cần cắt • Xếp thêm là cắt bù)
          </span>
        `;
        setSchQuickPcs(1);
      } else if (rem.cutQty > 0) {
        if (statusLbl) statusLbl.innerHTML = `
          <span class="text-amber-700 dark:text-amber-300 font-bold bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
            ⏳ Đang cắt dở ${rem.cutPercent}% (Đã cắt: ${rem.cutQty}/${rem.totalQty}s)
          </span>
          <span class="text-blue-700 dark:text-blue-300 ml-1 font-bold">
            Thực tế còn thiếu: ${rem.remainPcs} sợi (${rem.remainMeters}m)
          </span>
        `;
        setSchQuickPcs(rem.remainPcs);
      } else if (rem.scheduledPcs > 0) {
        const machList = rem.schDetails.map(d => `${d.machineName} - ${d.shift} (${d.pcs}s)`).join(', ');
        if (statusLbl) statusLbl.innerHTML = `
          <span class="text-amber-800 dark:text-amber-300 font-bold bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800">
            ⏳ Đã xếp: ${machList}
          </span>
          <span class="text-blue-600 dark:text-blue-400 text-[10px] ml-1 font-semibold">
            (Còn thiếu ${rem.remainPcs} sợi chưa xếp)
          </span>
        `;
        setSchQuickPcs(rem.remainPcs);
      } else {
        if (statusLbl) statusLbl.innerHTML = `<span class="text-slate-600 dark:text-slate-300 font-semibold bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">⚪ Chưa cắt</span> <span class="text-slate-600 dark:text-slate-400 ml-1">Tổng: ${rem.totalQty} sợi</span>`;
        setSchQuickPcs(rem.remainPcs);
      }
    }

    function setSchQuickPcs(pcs) {
      const hiddenVal = document.getElementById('selectSchWo')?.value || '';
      const singleWoId = Array.from(schSelectedWoIds)[0] || hiddenVal.split(',')[0];
      const w = AppState.wos.find(x => x.id === singleWoId);
      if (!w) return;
      const rem = getWoScheduleRemaining(w);
      let targetPcs = 1;
      if (pcs === 'full') {
        targetPcs = rem.remainPcs > 0 ? rem.remainPcs : (rem.isFullyScheduledOrDone ? 1 : rem.uncutQty);
      } else {
        targetPcs = parseInt(pcs, 10) || 1;
      }
      document.getElementById('inputSchPcs').value = targetPcs;
      const totalMeters = Math.round(targetPcs * rem.singleLen * 100) / 100;
      document.getElementById('inputSchMeters').value = totalMeters;

      const shift = document.getElementById('selectSchShift')?.value || 'Ca 1';
      if (rem.isDone || rem.isFullyScheduled) {
        document.getElementById('inputSchNote').value = `Cắt bù thêm ${targetPcs} sợi (${w.cableCode})`;
      } else if (rem.cutQty > 0) {
        document.getElementById('inputSchNote').value = `Cắt tiếp ${targetPcs}s dở dang (${w.cableCode} - ${shift})`;
      } else {
        document.getElementById('inputSchNote').value = `Cắt WO ${w.woNumber} (${targetPcs}s - ${shift})`;
      }
    }

    function onSchPcsChange() {
      const hiddenVal = document.getElementById('selectSchWo')?.value || '';
      const singleWoId = Array.from(schSelectedWoIds)[0] || hiddenVal.split(',')[0];
      const w = AppState.wos.find(x => x.id === singleWoId);
      const pcs = parseInt(document.getElementById('inputSchPcs').value, 10) || 0;
      const singleLen = w ? (Number(w.length) || 10) : 10;
      document.getElementById('inputSchMeters').value = Math.round(pcs * singleLen * 100) / 100;
      if (w && w.status === 'done' && pcs > 0) {
        document.getElementById('inputSchNote').value = `Cắt bù thêm ${pcs} sợi (${w.cableCode})`;
      } else if (pcs > 0) {
        syncAutoNotePcs(document.getElementById('inputSchNote'), pcs);
      }
    }

    // Cập nhật số sợi trong ghi chú tự sinh ("Cắt WO ... (8s - Ca 1)", "Cắt tiếp 8s ...", "Cắt bù thêm 8 sợi")
    // để ghi chú khớp với số sợi thực tế đang đặt. Không động vào ghi chú người dùng tự gõ.
    function syncAutoNotePcs(noteEl, pcs) {
      if (!noteEl || !pcs) return;
      const v = noteEl.value || '';
      if (!/^(Cắt WO |Cắt tiếp |Cắt bù thêm )/.test(v)) return;
      noteEl.value = v.replace(/(\d+)(\s*)(sợi|s)(?![A-Za-z0-9])/, `${pcs}$2$3`);
    }
    window.syncAutoNotePcs = syncAutoNotePcs;

    function onSchMetersChange() {
      const hiddenVal = document.getElementById('selectSchWo')?.value || '';
      const singleWoId = Array.from(schSelectedWoIds)[0] || hiddenVal.split(',')[0];
      const w = AppState.wos.find(x => x.id === singleWoId);
      const meters = parseFloat(document.getElementById('inputSchMeters').value) || 0;
      const singleLen = w ? (Number(w.length) || 10) : 10;
      document.getElementById('inputSchPcs').value = Math.max(1, Math.round(meters / singleLen));
    }

    async function confirmAddScheduleItem() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền xếp lịch cắt!', '⚠️');
        return;
      }
      if (!schSelectedWoIds || schSelectedWoIds.size === 0) {
        showToast('Vui lòng click chọn ít nhất 1 lệnh WO trong các cột!', '⚠️');
        return;
      }
      const machineId = document.getElementById('inputSchMachineId').value;
      const dayIndex = parseInt(document.getElementById('inputSchDayIndex').value, 10);
      const dateVal = document.getElementById('inputSchDate')?.value;
      const shift = document.getElementById('selectSchShift')?.value || 'Ca 1';
      const noteInput = document.getElementById('inputSchNote')?.value.trim() || `Cắt theo ${shift}`;

      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const dayObj = weekInfo.days.find(x => x.index === dayIndex);
      const assignedDate = dateVal || (dayObj ? dayObj.fullDateStr : '');

      if (schSelectedWoIds.size === 1) {
        // Single item
        const woId = Array.from(schSelectedWoIds)[0];
        const meters = Number(document.getElementById('inputSchMeters').value);
        const pcs = parseInt(document.getElementById('inputSchPcs')?.value, 10) || 0;
        const w = AppState.wos.find(x => x.id === woId);
        if (!w || !meters || meters <= 0) { showToast('Vui lòng nhập số mét hợp lệ!', '⚠️'); return; }

        // KIỂM TRA QUY TẮC MÁY CẮT
        const comp = checkMachineCompatibility(machineId, w);
        if (!comp.allowed) {
          const proceed = await openConfirmDialog({
            title: 'Cảnh Báo Quy Tắc Máy Cắt',
            subtitle: comp.reason,
            itemHtml: `
              <div class="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Máy này được cấu hình ưu tiên hoặc chỉ nhận một số mã cáp nhất định. Bạn có muốn bỏ qua quy tắc để tiếp tục xếp WO này không?
              </div>
            `,
            confirmText: '⚡ Vẫn Tiếp Tục Xếp',
            confirmIcon: '⚠️',
            confirmType: 'warning',
            cancelText: 'Hủy Bỏ'
          });
          if (!proceed) return;
        }

        // KIỂM TRA TRÙNG LỆNH ĐÃ XẾP ĐỦ TRÊN MÁY
        const rem = getWoScheduleRemaining(w);
        if (rem.isFullyScheduled && !rem.isDone) {
          const machSummary = rem.schDetails.map(d => `<b>${escapeHtml(d.machineName)}</b> (${escapeHtml(d.shift)}: ${d.pcs} sợi)`).join(', ');
          const proceed = await openConfirmDialog({
            title: '⚠️ Lệnh WO Đã Được Xếp Đủ Lịch Cắt',
            subtitle: `Lệnh WO ${w.woNumber} hiện đã được xếp đủ ${rem.scheduledPcs}/${rem.uncutQty} sợi còn lại cần cắt.`,
            itemHtml: `
              <div class="p-3 bg-cyan-50 dark:bg-cyan-950/40 rounded-xl border border-cyan-200 dark:border-cyan-800 text-xs text-cyan-900 dark:text-cyan-200 leading-relaxed">
                📍 <b>Vị trí đang có trên lịch:</b> ${machSummary}<br/>
                ${rem.cutQty > 0 ? `Đã cắt dở dang: <b>${rem.cutQty}/${rem.totalQty} sợi</b> (${rem.cutPercent}%)<br/>` : ''}
                Bạn có chắc chắn muốn <b>xếp thêm ${pcs || 1} sợi (${meters.toLocaleString()}m)</b> vào ca này không (sẽ tính vào cắt bù / tăng sản lượng)?
              </div>
            `,
            confirmText: '⚡ Vẫn Xếp Thêm (Cắt Bù)',
            confirmIcon: '➕',
            confirmType: 'primary',
            cancelText: 'Hủy / Đổi Lệnh Khác'
          });
          if (!proceed) return;
        }

        pushUndoState(`Xếp WO ${w.woNumber} vào ${shift}`);
        AppState.schedule.push({
          id: 'sch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
          machineId: machineId,
          dayIndex: dayIndex,
          date: assignedDate,
          weekOffset: AppState.weekOffset || 0,
          shift: shift,
          woNumber: w.woNumber,
          pn: w.pn,
          cableCode: w.cableCode,
          meters: meters,
          pcs: pcs || Math.max(1, Math.round(meters / (rem.singleLen || 10))),
          actualPcs: 0,
          actualMeters: 0,
          note: (rem.cutQty > 0 && !noteInput.includes('dở')) ? `${noteInput} (Cắt tiếp dở dang)` : noteInput
        });

        saveState();
        closeModal('modalAddSchedule');
        renderAll();
        const actionText = rem.isDone ? `Cắt bù WO ${w.woNumber} (+${pcs || 1} sợi, ${meters.toLocaleString()}m)` : (rem.cutQty > 0 ? `Cắt tiếp WO ${w.woNumber} (${pcs || 1} sợi dở dang, ${meters.toLocaleString()}m)` : `Thêm WO ${w.woNumber} (${meters.toLocaleString()}m)`);
        showToast(`Đã xếp: ${actionText} vào ${shift} (${dayObj ? dayObj.name + ' ' + dayObj.dateStr : ''})!`, '✓');
        return;
      }

      // Multi-Item Batch Mode
      const wosToSchedule = [];
      let totalMetersBatch = 0;
      let totalPcsBatch = 0;

      schSelectedWoIds.forEach(id => {
        const w = AppState.wos.find(x => x.id === id);
        if (w) {
          const rem = getWoScheduleRemaining(w);
          const remainPcs = rem.remainPcs > 0 ? rem.remainPcs : (rem.isFullyScheduledOrDone ? 1 : rem.uncutQty);
          const meters = Math.round(remainPcs * rem.singleLen * 10) / 10;
          totalPcsBatch += remainPcs;
          totalMetersBatch += meters;
          wosToSchedule.push({ w, remainPcs, meters, isPartial: rem.cutQty > 0 });
        }
      });

      if (wosToSchedule.length === 0) {
        showToast('Không tìm thấy thông tin các WO đã chọn!', '⚠️');
        return;
      }

      pushUndoState(`Xếp hàng loạt ${wosToSchedule.length} WO vào ${shift}`);

      wosToSchedule.forEach(({ w, remainPcs, meters, isPartial }, idx) => {
        AppState.schedule.push({
          id: 'sch_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 4),
          machineId: machineId,
          dayIndex: dayIndex,
          date: assignedDate,
          weekOffset: AppState.weekOffset || 0,
          shift: shift,
          woNumber: w.woNumber,
          pn: w.pn,
          cableCode: w.cableCode,
          meters: meters,
          pcs: remainPcs,
          actualPcs: 0,
          actualMeters: 0,
          note: isPartial ? `${noteInput} (Cắt tiếp ${remainPcs}s dở dang)` : noteInput
        });
      });

      saveState();
      closeModal('modalAddSchedule');
      renderAll();
      showToast(`🎉 Đã xếp thành công ${wosToSchedule.length} lệnh WO (${totalPcsBatch} sợi • ${totalMetersBatch.toLocaleString()}m) vào ${shift}!`, '🚀');
    }

        // ==========================================
    // GHI NHẬN & THEO DÕI SẢN LƯỢNG THỰC TẾ (ACTUAL PCS)
    // ==========================================
    function openQuickLogCutModal(scheduleId) {
      try {
        const item = (AppState.schedule || []).find(s => s.id === scheduleId);
        if (!item) {
          showToast('Không tìm thấy thẻ lệnh trên lịch cắt!', '⚠️');
          return;
        }

        const refWo = resolveScheduleRefWo(item, AppState.wos || []);
        const machine = (AppState.machines || []).find(m => m.id === item.machineId);
        const woExec = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, item.machineId);
        const planPcs = item.pcs || woExec.qty || Math.max(1, Math.round(Number(item.meters) / (Number(refWo?.length) || 10))) || 1;

        let actualPcs = 0;
        if (item.actualPcs !== undefined && item.actualPcs !== null) {
          actualPcs = Number(item.actualPcs) || 0;
        } else if (refWo && refWo.status === 'done') {
          actualPcs = planPcs;
        }

        const inputId = document.getElementById('quickLogScheduleId');
        if (inputId) inputId.value = scheduleId;

        const lblWo = document.getElementById('lblQuickLogWo');
        if (lblWo) lblWo.textContent = `WO ${item.woNumber}`;

        const lblShift = document.getElementById('lblQuickLogShift');
        if (lblShift) {
          const dateNotice = item.date ? ` • ${item.date}` : '';
          lblShift.textContent = `${item.shift || 'Ca 1'}${dateNotice}`;
        }

        const lblMachine = document.getElementById('lblQuickLogMachine');
        if (lblMachine) lblMachine.textContent = machine ? machine.name : item.machineId;

        const lblPnCable = document.getElementById('lblQuickLogPnCable');
        if (lblPnCable) lblPnCable.textContent = `P/N: ${item.pn || '---'} | ${item.cableCode || ''}`;

        const lblPlanPcs = document.getElementById('lblQuickLogPlanPcs');
        if (lblPlanPcs) lblPlanPcs.textContent = `${planPcs} sợi`;

        const lblPlanMeters = document.getElementById('lblQuickLogPlanMeters');
        if (lblPlanMeters) lblPlanMeters.textContent = `${Number(item.meters).toLocaleString('vi-VN')}m`;

        const totalWoPcs = refWo ? (Number(refWo.qty) || planPcs) : planPcs;
        const lblTotalWo = document.getElementById('lblQuickLogTotalWo');
        if (lblTotalWo) lblTotalWo.textContent = `${totalWoPcs} sợi`;

        const lblTarget = document.getElementById('lblQuickLogTargetPcs');
        if (lblTarget) lblTarget.textContent = planPcs;

        const inputPcs = document.getElementById('inputQuickLogActualPcs');
        if (inputPcs) {
          inputPcs.value = actualPcs;
          inputPcs.max = planPcs * 3;
        }

        const inputNote = document.getElementById('inputQuickLogNote');
        if (inputNote) inputNote.value = item.cutNote || item.note || '';

        onQuickLogPcsChange();
        openModal('modalQuickLogCut');
      } catch (err) {
        console.error('Lỗi khi mở modal ghi nhận sản lượng:', err);
        openModal('modalQuickLogCut');
      }
    }

    function onQuickLogPcsChange() {
      const scheduleId = document.getElementById('quickLogScheduleId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      const refWo = item ? (AppState.wos || []).find(w => String(w.woNumber) === String(item.woNumber).replace(/-\d+$/, '')) : null;

      const planPcs = item ? (item.pcs || calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, item.machineId).qty || 1) : 1;
      const val = parseInt(document.getElementById('inputQuickLogActualPcs')?.value, 10) || 0;
      const singleLen = Number(refWo?.length) || 10;
      const actualMeters = Math.round(val * singleLen * 10) / 10;

      const percent = planPcs > 0 ? Math.min(100, Math.round((val / planPcs) * 100)) : 0;

      const lblPercent = document.getElementById('lblQuickLogPercent');
      if (lblPercent) lblPercent.textContent = `${percent}%`;

      const lblMtrs = document.getElementById('lblQuickLogActualMeters');
      if (lblMtrs) lblMtrs.textContent = `${actualMeters.toLocaleString('vi-VN')}m`;

      const bar = document.getElementById('barQuickLogProgress');
      if (bar) {
        bar.style.width = `${Math.min(percent, 100)}%`;
        if (val >= planPcs) {
          bar.className = 'bg-emerald-500 h-2 rounded-full transition-all duration-300';
        } else if (val > 0) {
          bar.className = 'bg-amber-500 h-2 rounded-full transition-all duration-300';
        } else {
          bar.className = 'bg-slate-300 h-2 rounded-full transition-all duration-300';
        }
      }

      const selStatus = document.getElementById('selectQuickLogStatus');
      if (selStatus) {
        if (val >= planPcs) selStatus.value = 'done';
        else if (val > 0) selStatus.value = 'partial';
        else selStatus.value = 'pending';
      }

      // Tính tổng WO dự kiến sau khi lưu
      if (item && refWo) {
        const baseWo = String(item.woNumber).replace(/-\d+$/, '');
        const otherCards = (AppState.schedule || []).filter(s => s.id !== scheduleId && String(s.woNumber).replace(/-\d+$/, '') === baseWo);
        const otherActualPcs = otherCards.reduce((sum, s) => sum + (Number(s.actualPcs) || 0), 0);
        const projectedTotalPcs = otherActualPcs + val;
        const totalWoPcs = Number(refWo.qty) || planPcs;
        const projectedPct = totalWoPcs > 0 ? Math.min(100, Math.round((projectedTotalPcs / totalWoPcs) * 100)) : 0;
        const lblTotalAfter = document.getElementById('lblQuickLogTotalAfter');
        if (lblTotalAfter) {
          lblTotalAfter.textContent = `${projectedTotalPcs} / ${totalWoPcs} pcs (${projectedPct}%)`;
        }
      }
    }

    function setQuickLogPcsCount(pcs) {
      const input = document.getElementById('inputQuickLogActualPcs');
      if (input) {
        input.value = pcs;
        onQuickLogPcsChange();
      }
    }

    function setQuickLogPcsPercent(pct) {
      const scheduleId = document.getElementById('quickLogScheduleId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      const planPcs = item ? (item.pcs || calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, item.machineId).qty || 1) : 1;
      const targetPcs = Math.round((planPcs * pct) / 100);
      setQuickLogPcsCount(targetPcs);
    }

    function saveQuickLogCut() {
      const scheduleId = document.getElementById('quickLogScheduleId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      if (!item) return;

      const actualPcs = Math.max(0, parseInt(document.getElementById('inputQuickLogActualPcs')?.value, 10) || 0);
      const status = document.getElementById('selectQuickLogStatus')?.value || 'pending';
      const note = document.getElementById('inputQuickLogNote')?.value.trim() || '';

      const refWo = (AppState.wos || []).find(w => String(w.woNumber) === String(item.woNumber).replace(/-\d+$/, ''));
      const singleLen = Number(refWo?.length) || 10;
      const actualMeters = Math.round(actualPcs * singleLen * 10) / 10;
      const planPcs = item.pcs || calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, item.machineId).qty || 1;

      pushUndoState(`Ghi nhận sản lượng WO ${item.woNumber} (${actualPcs}/${planPcs} pcs)`);

      item.actualPcs = actualPcs;
      item.actualMeters = actualMeters;
      item.cutStatus = status;
      if (note) item.cutNote = note;

      // Đồng bộ vào toàn bộ WO
      if (refWo) {
        const baseWo = String(item.woNumber).replace(/-\d+$/, '');
        const allWoCards = (AppState.schedule || []).filter(s => String(s.woNumber).replace(/-\d+$/, '') === baseWo);
        const totalPcsAcrossCards = allWoCards.reduce((sum, s) => sum + (Number(s.actualPcs) || 0), 0);
        const totalMetersAcrossCards = allWoCards.reduce((sum, s) => sum + (Number(s.actualMeters) || 0), 0);

        refWo.cutQty = totalPcsAcrossCards;
        refWo.cutMeters = totalMetersAcrossCards;
        refWo.cutPercent = refWo.qty > 0 ? Math.min(100, Math.round((refWo.cutQty / refWo.qty) * 100)) : 0;

        if (refWo.cutQty >= refWo.qty || refWo.cutPercent >= 98) {
          refWo.status = 'done';
        } else if (refWo.cutQty > 0) {
          refWo.status = 'partial';
        } else {
          refWo.status = 'pending';
        }
      }

      saveState();
      closeModal('modalQuickLogCut');
      renderAll();
      showToast(`✓ Đã ghi nhận WO ${item.woNumber}: Đã chạy ${actualPcs}/${planPcs} pcs (${item.shift || 'Ca'})!`, '✂️');
    }

    function getScheduleWeekInfo(offsetWeeks = 0) {
      const now = new Date();
      // 1 = Thứ 2, 2 = Thứ 3, ..., 7 = Chủ Nhật
      const currentDow = now.getDay() === 0 ? 7 : now.getDay();
      
      // Tính ngày Thứ 2 của tuần mục tiêu
      const monday = new Date(now);
      monday.setDate(now.getDate() - (currentDow - 1) + (offsetWeeks * 7));
      monday.setHours(0, 0, 0, 0);

      const dayLabels = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      const days = [];
      const totalDays = 6; // Tiêu chuẩn 6 ngày: Thứ 2 -> Thứ 7

      for (let i = 1; i <= totalDays; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + (i - 1));

        const isToday = (offsetWeeks === 0 && i === currentDow);
        const isPast = (offsetWeeks < 0) || (offsetWeeks === 0 && i < currentDow);
        const isFuture = (offsetWeeks > 0) || (offsetWeeks === 0 && i > currentDow);

        const dayNum = String(d.getDate()).padStart(2, '0');
        const monthNum = String(d.getMonth() + 1).padStart(2, '0');
        const dateStr = `${dayNum}/${monthNum}`;
        const fullDateStr = `${d.getFullYear()}-${monthNum}-${dayNum}`;

        let relLabel = '';
        if (isToday) relLabel = 'Hôm Nay';
        else if (offsetWeeks === 0 && i === currentDow + 1) relLabel = 'Ngày Mai';
        else if (offsetWeeks === 0 && i === currentDow + 2) relLabel = 'Ngày Mốt';
        else if (offsetWeeks === 0 && i === currentDow - 1) relLabel = 'Hôm Qua';

        days.push({
          index: i,
          name: dayLabels[i],
          dateStr: dateStr,
          fullDateStr: fullDateStr,
          isToday: isToday,
          isPast: isPast,
          isFuture: isFuture,
          relLabel: relLabel,
          headerTitle: `${dayLabels[i]} (${dateStr})`
        });
      }

      const firstDay = days[0];
      const lastDay = days[days.length - 1];
      const weekRangeStr = `${firstDay.dateStr} - ${lastDay.dateStr}/${monday.getFullYear()}`;

      const todayDayNum = String(now.getDate()).padStart(2, '0');
      const todayMonthNum = String(now.getMonth() + 1).padStart(2, '0');
      const todayDateStr = `${todayDayNum}/${todayMonthNum}/${now.getFullYear()}`;
      // Nếu là Chủ Nhật (currentDow = 7), tiêu chuẩn 6 ngày làm việc là Thứ 2 (1) hoặc Thứ 7 (6)
      const todayIndex = (currentDow >= 1 && currentDow <= 6) ? currentDow : 1;

      return {
        monday,
        currentDow,
        todayIndex,
        offsetWeeks,
        days,
        totalDays,
        weekRangeStr,
        todayName: dayLabels[currentDow] || (currentDow === 7 ? 'Chủ Nhật' : 'Thứ 2'),
        todayDateStr
      };
    }

    function ensureScheduleDates() {
      const currentWeek = getScheduleWeekInfo(0);
      (AppState.schedule || []).forEach(item => {
        if (!item.date) {
          const dObj = currentWeek.days.find(d => d.index === Number(item.dayIndex));
          if (dObj) {
            item.date = dObj.fullDateStr; // e.g. 2026-11-03
            item.weekOffset = 0;
          }
        }
      });
    }

    function changeScheduleWeek(delta) {
      AppState.weekOffset = (AppState.weekOffset || 0) + delta;
      renderAll();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset);
      const notice = weekInfo.offsetWeeks === 0 ? 'Tuần Hiện Tại' : (weekInfo.offsetWeeks > 0 ? `Tuần Tới (+${weekInfo.offsetWeeks})` : `Quá Khứ (${weekInfo.offsetWeeks})`);
      showToast(`Đã chuyển sang tuần: ${weekInfo.weekRangeStr} (${notice})`, '📅');
    }

    function resetScheduleToToday() {
      AppState.weekOffset = 0;
      const weekInfo = getScheduleWeekInfo(0);
      AppState.selectedDayIndex = weekInfo.todayIndex;
      renderAll();
      showToast(`Đã trở về Hôm Nay (${weekInfo.todayName}, ${weekInfo.todayDateStr})!`, '🟢');
    }

    function shiftScheduleToToday() {
      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(0);
      const currentDow = weekInfo.todayIndex;
      const todayDateObj = weekInfo.days.find(d => d.index === currentDow);
      const todayDateStr = todayDateObj ? todayDateObj.fullDateStr : '';
      
      const pastItems = (AppState.schedule || []).filter(s => {
        return (s.weekOffset === 0 || !s.weekOffset) && Number(s.dayIndex) < currentDow;
      });

      if (pastItems.length === 0) {
        showToast(`Tất cả lịch cắt đã nằm từ Hôm Nay (${weekInfo.todayName}, ${weekInfo.todayDateStr}) trở đi!`, 'ℹ️');
        return;
      }

      pushUndoState('Dời lịch cắt sang Hôm Nay');
      const dayNames = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      pastItems.forEach(item => {
        const oldDayName = dayNames[item.dayIndex] || ('Ngày ' + item.dayIndex);
        item.dayIndex = currentDow;
        item.date = todayDateStr;
        item.weekOffset = 0;
        item.note = (item.note ? item.note + ' • ' : '') + `Dời từ ${oldDayName} sang Hôm Nay`;
      });

      AppState.weekOffset = 0; // Đưa view về tuần hiện tại
      AppState.selectedDayIndex = currentDow; // Đồng thời chọn Hôm Nay
      saveState();
      renderAll();
      showToast(`⏩ Đã dời ${pastItems.length} thẻ WO sang Hôm Nay (${weekInfo.todayName}, ${weekInfo.todayDateStr})!`, '✓');
    }

    window.getScheduleWeekInfo = getScheduleWeekInfo;
    window.ensureScheduleDates = ensureScheduleDates;
    window.changeScheduleWeek = changeScheduleWeek;
    window.resetScheduleToToday = resetScheduleToToday;
    window.shiftScheduleToToday = shiftScheduleToToday;

    function autoAllocateCapacity(fromDayIndex = null) {
      if (AppState.wos.length === 0) { showToast('Chưa có lệnh cắt nào trong danh sách!', 'ℹ️'); return; }
      const machines = AppState.machines.filter(m => m.status !== 'maintenance');
      if (machines.length === 0) {
        showToast('Không có máy cắt nào đang ở trạng thái hoạt động!', '⚠️');
        return;
      }

      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const totalDays = weekInfo.totalDays; // 6 ngày

      // Xác định ngày bắt đầu: Nếu ở tuần hiện tại (offset === 0), bắt đầu từ HÔM NAY!
      let startDay = 1;
      if (fromDayIndex !== null) {
        startDay = Math.max(1, parseInt(fromDayIndex, 10));
      } else if ((AppState.weekOffset || 0) === 0) {
        startDay = weekInfo.todayIndex;
      }

      // Chỉ xóa lịch của tuần hiện tại từ startDay trở đi, GIỮ NGUYÊN các tuần khác và ngày quá khứ
      const currentWeekDates = weekInfo.days.map(d => d.fullDateStr);
      AppState.schedule = (AppState.schedule || []).filter(s => {
        if (!currentWeekDates.includes(s.date)) return true; // Giữ lại lịch của các tuần khác!
        return Number(s.dayIndex) < startDay; // Giữ lại lịch quá khứ của tuần này!
      });

      pushUndoState('Tự động phân bổ công suất');

      // Gom lô thông minh theo loại cáp và hạn giao
      const sortedWos = [...AppState.wos].sort((a, b) => {
        const c1 = (a.cableCode || '').localeCompare(b.cableCode || '');
        if (c1 !== 0) return c1;
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      });

      // Theo dõi số giờ đã xếp trên mỗi máy, mỗi ngày, mỗi ca
      const machineShiftHours = {};
      machines.forEach(m => {
        machineShiftHours[m.id] = {};
        for (let d = 1; d <= totalDays; d++) {
          machineShiftHours[m.id][d] = {
            'Ca 1': 0,
            'Ca 2': 0,
            'Ca 3': 0
          };
        }
      });

      // Nạp lại số giờ của các thẻ quá khứ đã được giữ lại
      AppState.schedule.forEach(it => {
        if (it.date && currentWeekDates.includes(it.date)) {
          const d = Number(it.dayIndex);
          if (machineShiftHours[it.machineId] && machineShiftHours[it.machineId][d]) {
            const res = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, it.machineId);
            machineShiftHours[it.machineId][d][it.shift] = (machineShiftHours[it.machineId][d][it.shift] || 0) + res.totalHours;
          }
        }
      });

      const unassignedWos = [];

      sortedWos.forEach(wo => {
        if (wo.status === 'done') return;
        let woRemainingMeters = Math.max(0, wo.totalMeters - (wo.cutMeters || 0));
        if (woRemainingMeters <= 0) return;
        const totalWoExec = calculateWOExecutionTime(wo.woNumber, woRemainingMeters, wo.cableCode);
        const hoursPerMeter = woRemainingMeters > 0 ? (totalWoExec.totalHours / woRemainingMeters) : 0;

        // ƯU TIÊN MÁY PHÙ HỢP QUY TẮC MẶT HÀNG
        const eligibleMachines = machines.filter(m => checkMachineCompatibility(m.id, wo).allowed);
        const targetMachines = eligibleMachines.length > 0 ? eligibleMachines : machines;

        // BẮT ĐẦU PHÂN BỔ TỪ HÔM NAY (startDay) ĐẾN CUỐI TUẦN (totalDays)
        for (let d = startDay; d <= totalDays && woRemainingMeters > 0; d++) {
          const targetDayObj = weekInfo.days.find(x => x.index === d);
          for (let mIdx = 0; mIdx < targetMachines.length && woRemainingMeters > 0; mIdx++) {
            const m = targetMachines[mIdx];
            const s1Cap = (m.shifts && m.shifts.shift1 !== undefined) ? parseFloat(m.shifts.shift1) : 8.0;
            const s2Cap = (m.shifts && m.shifts.shift2 !== undefined) ? parseFloat(m.shifts.shift2) : 8.0;
            const s3Cap = (m.shifts && m.shifts.shift3 !== undefined) ? parseFloat(m.shifts.shift3) : 8.0;

            const shiftList = [
              { name: 'Ca 1', cap: s1Cap },
              { name: 'Ca 2', cap: s2Cap },
              { name: 'Ca 3', cap: s3Cap }
            ];

            const mEff = Math.max(0.2, (parseFloat(m.efficiency) || 100) / 100);
            const mHoursPerMeter = hoursPerMeter / mEff;

            for (let shIdx = 0; shIdx < shiftList.length && woRemainingMeters > 0; shIdx++) {
              const sh = shiftList[shIdx];
              const currentShiftH = machineShiftHours[m.id][d][sh.name] || 0;
              const remainShiftH = Math.max(0, sh.cap - currentShiftH);

              if (remainShiftH > 0.05) { // Còn trống ít nhất 3 phút trong ca
                let metersCanCut = woRemainingMeters;
                if (mHoursPerMeter > 0) {
                  const maxMetersInShift = remainShiftH / mHoursPerMeter;
                  metersCanCut = Math.min(woRemainingMeters, Math.max(1, Math.round(maxMetersInShift)));
                }

                if (metersCanCut < woRemainingMeters * 0.1 && remainShiftH < 0.4 && currentShiftH >= sh.cap - 0.4) {
                  continue;
                }

                const isRollover = metersCanCut < wo.totalMeters;
                const slotExec = calculateWOExecutionTime(wo.woNumber, metersCanCut, wo.cableCode, m.id);

                AppState.schedule.push({
                  id: 'sch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                  machineId: m.id,
                  dayIndex: d,
                  date: targetDayObj ? targetDayObj.fullDateStr : '',
                  weekOffset: AppState.weekOffset || 0,
                  shift: sh.name,
                  woNumber: wo.woNumber,
                  pn: wo.pn,
                  cableCode: wo.cableCode,
                  meters: metersCanCut,
                  pcs: slotExec.qty || Math.max(1, Math.round(metersCanCut / (Number(wo.length) || 10))),
                  actualPcs: 0,
                  actualMeters: 0,
                  note: isRollover ? 'Gối đầu ca (Quy tắc máy)' : 'Đã xếp theo SWH'
                });

                machineShiftHours[m.id][d][sh.name] += slotExec.totalHours;
                woRemainingMeters -= metersCanCut;
              }
            }
          }
        }

        if (woRemainingMeters > 0) {
          unassignedWos.push({ wo: wo.woNumber, remain: woRemainingMeters });
        }
      });

      saveState();
      renderAll();

      const startDayObj = weekInfo.days.find(x => x.index === startDay) || { name: 'Thứ 3', dateStr: '03/11' };
      if (unassignedWos.length > 0) {
        showToast(`Đã phân bổ từ ${startDayObj.name} (${startDayObj.dateStr})! Còn ${unassignedWos.length} WO vượt quá capacity tuần.`, '⚠️');
      } else {
        showToast(`⚡ Đã phân bổ chuẩn thực tế bắt đầu từ ${startDayObj.name} (${startDayObj.dateStr})!`, '✓');
      }
    }

    function spillOverShift(machineId, dayIndex, shiftName, sourceDate = null) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền thực hiện tràn ca!', '⚠️');
        return;
      }
      const machine = (AppState.machines || []).find(m => m.id === machineId);
      if (!machine) return;

      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const totalDays = weekInfo.totalDays; // 6 ngày

      const s1Cap = (machine.shifts && machine.shifts.shift1 !== undefined) ? parseFloat(machine.shifts.shift1) : 8.0;
      const s2Cap = (machine.shifts && machine.shifts.shift2 !== undefined) ? parseFloat(machine.shifts.shift2) : 8.0;
      const s3Cap = (machine.shifts && machine.shifts.shift3 !== undefined) ? parseFloat(machine.shifts.shift3) : 8.0;

      let currentCap = s1Cap;
      let targetShift = 'Ca 2';
      let targetDay = Number(dayIndex);

      if (shiftName === 'Ca 1') {
        currentCap = s1Cap;
        targetShift = 'Ca 2';
        targetDay = Number(dayIndex);
      } else if (shiftName === 'Ca 2') {
        currentCap = s2Cap;
        targetShift = 'Ca 3';
        targetDay = Number(dayIndex);
      } else if (shiftName === 'Ca 3') {
        currentCap = s3Cap;
        targetShift = 'Ca 1';
        targetDay = Number(dayIndex) + 1;
      }

      // Xác định ngày và tuần đích
      let targetDate = sourceDate;
      let targetWeekOffset = AppState.weekOffset || 0;

      if (targetDay > totalDays) {
        // Tràn sang Thứ 2 của tuần kế tiếp!
        targetDay = 1;
        targetWeekOffset += 1;
        const nextWeekInfo = getScheduleWeekInfo(targetWeekOffset);
        targetDate = nextWeekInfo.days[0].fullDateStr;
      } else {
        const tDayObj = weekInfo.days.find(x => x.index === targetDay);
        if (tDayObj) targetDate = tDayObj.fullDateStr;
      }

      // Lấy danh sách thẻ trong ca hiện tại (khớp chuẩn ngày)
      const items = (AppState.schedule || []).filter(s => {
        if (s.machineId !== machineId || s.shift !== shiftName) return false;
        if (sourceDate && s.date) return s.date === sourceDate;
        return Number(s.dayIndex) === Number(dayIndex) && (s.weekOffset || 0) === (AppState.weekOffset || 0);
      });
      if (items.length === 0) return;

      const evaluatedItems = items.map(item => {
        const res = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, machine.id);
        return { item, hours: res.totalHours, minutes: res.totalMinutes, qty: res.qty };
      });

      const totalShiftHours = evaluatedItems.reduce((sum, x) => sum + x.hours, 0);
      if (totalShiftHours <= currentCap + 0.05) {
        showToast(`${shiftName} hiện đang trong ngưỡng tải an toàn (${totalShiftHours.toFixed(1)}h/${currentCap}h)!`, '✓');
        return;
      }

      pushUndoState(`Tràn ${shiftName} sang ${targetShift}`);

      let accumulatedHours = 0;
      const keepItems = [];
      const spillItems = [];

      for (let i = 0; i < evaluatedItems.length; i++) {
        const ev = evaluatedItems[i];
        if (accumulatedHours + ev.hours <= currentCap + 0.1) {
          accumulatedHours += ev.hours;
          keepItems.push(ev);
        } else {
          if (keepItems.length === 0) {
            const wo = AppState.wos.find(w => String(w.woNumber) === String(ev.item.woNumber).replace(/-\d+$/, ''));
            const len = Number(wo?.length) || 10;
            const totalPcs = ev.qty || Math.max(1, Math.round(ev.item.meters / len));
            
            const hoursPerPiece = ev.hours / totalPcs;
            const pcsCanFit = Math.max(1, Math.floor(currentCap / hoursPerPiece));
            const pcsSpill = Math.max(1, totalPcs - pcsCanFit);
            
            const metersFit = Math.round(pcsCanFit * len * 10) / 10;
            const metersSpill = Math.round(pcsSpill * len * 10) / 10;

            ev.item.meters = metersFit;
            ev.item.pcs = pcsCanFit;
            ev.item.note = (ev.item.note || '') + ` (Phần 1: ${pcsCanFit}s - ${metersFit}m)`;

            const newSpillItem = {
              id: 'sch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
              machineId: machineId,
              dayIndex: targetDay,
              date: targetDate,
              weekOffset: targetWeekOffset,
              shift: targetShift,
              woNumber: ev.item.woNumber,
              pn: ev.item.pn,
              cableCode: ev.item.cableCode,
              meters: metersSpill,
              pcs: pcsSpill,
              note: `Gối đầu từ ${shiftName} (${pcsSpill}s - Tràn ca)`
            };
            AppState.schedule.push(newSpillItem);
            spillItems.push({ item: newSpillItem, hours: hoursPerPiece * pcsSpill });
          } else {
            ev.item.shift = targetShift;
            ev.item.dayIndex = targetDay;
            ev.item.date = targetDate;
            ev.item.weekOffset = targetWeekOffset;
            ev.item.note = (ev.item.note ? ev.item.note + ' • ' : '') + `Tràn từ ${shiftName}`;
            spillItems.push(ev);
          }
        }
      }

      saveState();
      renderAll();

      const targetDayObj = weekInfo.days.find(x => x.index === targetDay);
      const targetDayLabel = targetDay !== Number(dayIndex) ? (targetDayObj ? `${targetDayObj.name} (${targetDayObj.dateStr}) ` : `Ngày ${targetDay} `) : '';
      const spilledWos = spillItems.map(x => `WO ${x.item.woNumber}`).join(', ');
      showToast(`⚡ Đã tràn ${spillItems.length} thẻ (${spilledWos}) xuống ${targetDayLabel}${targetShift}!`, '✓');
    }

    function moveCardToNextShift(scheduleId) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền chuyển ca!', '⚠️');
        return;
      }
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      if (!item) return;

      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const totalDays = weekInfo.totalDays; // 6 ngày

      const currentShift = item.shift || 'Ca 1';
      let targetShift = 'Ca 2';
      let targetDay = Number(item.dayIndex);

      if (currentShift === 'Ca 1') {
        targetShift = 'Ca 2';
      } else if (currentShift === 'Ca 2') {
        targetShift = 'Ca 3';
      } else if (currentShift === 'Ca 3') {
        targetShift = 'Ca 1';
        targetDay = Number(item.dayIndex) + 1;
      }

      let targetDate = item.date;
      let targetWeekOffset = item.weekOffset || 0;

      if (targetDay > totalDays) {
        targetDay = 1;
        targetWeekOffset += 1;
        const nwInfo = getScheduleWeekInfo(targetWeekOffset);
        targetDate = nwInfo.days[0].fullDateStr;
      } else {
        const tDayObj = weekInfo.days.find(x => x.index === targetDay);
        if (tDayObj) targetDate = tDayObj.fullDateStr;
      }

      pushUndoState(`Chuyển WO ${item.woNumber} sang ${targetShift}`);
      item.shift = targetShift;
      item.dayIndex = targetDay;
      item.date = targetDate;
      item.weekOffset = targetWeekOffset;
      saveState();
      renderAll();

      const targetDayObj = weekInfo.days.find(x => x.index === targetDay);
      const dayText = targetDay !== Number(item.dayIndex) ? (targetDayObj ? `${targetDayObj.name} (${targetDayObj.dateStr}) ` : `Ngày ${targetDay} `) : '';
      showToast(`↪ Đã chuyển WO ${item.woNumber} sang ${dayText}${targetShift}!`, '✓');
    }

    // =========================================================================
    // MODAL: ĐIỀU CHỈNH LỆNH CẮT TRÊN MÁY (EDIT SCHEDULE ITEM)
    // Cho phép sửa: Số sợi (pcs), Số mét (meters), Máy cắt, Ngày cắt, Ca, Ghi chú
    // =========================================================================
    function openEditScheduleItemModal(scheduleId) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền điều chỉnh lệnh cắt trên máy!', '⚠️');
        return;
      }
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      if (!item) {
        showToast('Không tìm thấy thông tin lệnh cắt trên máy!', '⚠️');
        return;
      }
      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const refWo = (AppState.wos || []).find(w => String(w.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, ''));
      const singleLen = Number(refWo?.length) || (item.meters && item.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);
      const totalWoQty = refWo ? (Number(refWo.qty) || item.pcs || 1) : (item.pcs || 1);
      const cutQty = refWo ? (Number(refWo.cutQty) || 0) : 0;
      const cutPercent = refWo ? (Number(refWo.cutPercent) || 0) : 0;

      // Gán id ẩn
      const hiddenId = document.getElementById('editSchItemId');
      if (hiddenId) hiddenId.value = item.id;

      // Tiêu đề phụ
      const subtitle = document.getElementById('editSchSubtitle');
      if (subtitle) {
        subtitle.textContent = `WO ${item.woNumber} • Mã cáp: ${item.cableCode || refWo?.cableCode || '---'}`;
      }

      // Thông tin ngữ cảnh lệnh WO (editSchContextBox)
      const contextBox = document.getElementById('editSchContextBox');
      if (contextBox) {
        const curMachine = (AppState.machines || []).find(m => m.id === item.machineId);
        const curMachName = curMachine ? curMachine.name : (item.machineId || 'Máy');
        const curShift = item.shift || 'Ca 1';
        const curDateStr = item.date || (weekInfo.days.find(d => d.index === Number(item.dayIndex))?.dateStr || '');
        
        contextBox.innerHTML = `
          <div class="flex items-center justify-between pb-1.5 border-b border-slate-200/80 dark:border-slate-700/80">
            <div class="flex items-center gap-2">
              <span class="font-mono font-black text-slate-900 dark:text-white text-sm">WO ${escapeHtml(item.woNumber)}</span>
              <span class="px-2 py-0.5 rounded-full font-mono text-[11px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800">${escapeHtml(item.cableCode)}</span>
            </div>
            <span class="text-[11px] font-mono text-slate-500 dark:text-slate-400">P/N: <b>${escapeHtml(item.pn || refWo?.pn || '---')}</b></span>
          </div>
          <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <div>• Quy cách 1 sợi: <b class="font-mono text-slate-800 dark:text-slate-100">${singleLen} m/sợi</b></div>
            <div>• Kế hoạch đơn: <b class="font-mono text-blue-700 dark:text-sky-300">${totalWoQty} sợi (${(Math.round(totalWoQty * singleLen * 10) / 10).toLocaleString('vi-VN')}m)</b></div>
            <div>• Đã cắt Sheet: <b class="font-mono ${cutQty >= totalWoQty ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}">${cutQty}/${totalWoQty} sợi (${cutPercent}%)</b></div>
            <div>• Vị trí hiện tại: <b class="text-slate-800 dark:text-slate-200">${escapeHtml(curMachName)} - ${curShift} ${curDateStr ? `(${curDateStr})` : ''}</b></div>
          </div>
        `;
      }

      // Input số sợi & số mét
      const curPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : Math.max(1, Math.round(Number(item.meters) / singleLen));
      const curMeters = Number(item.meters) || Math.round(curPcs * singleLen * 10) / 10;
      
      const pcsInput = document.getElementById('inputEditSchPcs');
      if (pcsInput) pcsInput.value = curPcs;
      const metersInput = document.getElementById('inputEditSchMeters');
      if (metersInput) metersInput.value = curMeters;

      // Nút quick full
      const btnFull = document.getElementById('btnEditSchQuickFull');
      if (btnFull) {
        btnFull.textContent = `🎯 Toàn bộ đơn (${totalWoQty}s)`;
      }

      // Dropdown Máy cắt
      const machSelect = document.getElementById('selectEditSchMachine');
      if (machSelect) {
        machSelect.innerHTML = (AppState.machines || []).map(m => {
          const isSelected = m.id === item.machineId ? 'selected' : '';
          return `<option value="${m.id}" ${isSelected}>${escapeHtml(m.name)}</option>`;
        }).join('');
      }

      // Dropdown Ngày cắt (danh sách các ngày trong tuần đang xem)
      const daySelect = document.getElementById('selectEditSchDay');
      if (daySelect) {
        daySelect.innerHTML = weekInfo.days.map(d => {
          const isSelected = (item.date && item.date === d.fullDateStr) || (Number(item.dayIndex) === d.index) ? 'selected' : '';
          const todayBadge = d.isToday ? ' [🟢 Hôm nay]' : '';
          return `<option value="${d.index}" data-date="${d.fullDateStr}" ${isSelected}>${d.name} (${d.dateStr})${todayBadge}</option>`;
        }).join('');
      }

      // Dropdown Ca
      const shiftSelect = document.getElementById('selectEditSchShift');
      if (shiftSelect) {
        shiftSelect.value = item.shift || 'Ca 1';
      }

      // Ghi chú
      const noteInput = document.getElementById('inputEditSchNote');
      if (noteInput) {
        noteInput.value = item.note || '';
      }

      updateEditSchTimePreview();
      openModal('modalEditScheduleItem');
    }
    window.openEditScheduleItemModal = openEditScheduleItemModal;

    function closeEditScheduleItemModal() {
      closeModal('modalEditScheduleItem');
    }
    window.closeEditScheduleItemModal = closeEditScheduleItemModal;

    function onEditSchPcsChange() {
      const itemId = document.getElementById('editSchItemId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === itemId);
      const refWo = item ? (AppState.wos || []).find(w => String(w.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, '')) : null;
      const singleLen = Number(refWo?.length) || (item?.meters && item?.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);

      const pcs = parseInt(document.getElementById('inputEditSchPcs')?.value, 10) || 1;
      const metersInput = document.getElementById('inputEditSchMeters');
      if (metersInput && singleLen > 0) {
        metersInput.value = Math.round(pcs * singleLen * 10) / 10;
      }
      syncAutoNotePcs(document.getElementById('inputEditSchNote'), pcs);
      updateEditSchTimePreview();
    }
    window.onEditSchPcsChange = onEditSchPcsChange;

    function onEditSchMetersChange() {
      const itemId = document.getElementById('editSchItemId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === itemId);
      const refWo = item ? (AppState.wos || []).find(w => String(w.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, '')) : null;
      const singleLen = Number(refWo?.length) || (item?.meters && item?.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);

      const meters = parseFloat(document.getElementById('inputEditSchMeters')?.value) || 0;
      const pcsInput = document.getElementById('inputEditSchPcs');
      if (pcsInput && singleLen > 0) {
        pcsInput.value = Math.max(1, Math.round(meters / singleLen));
      }
      updateEditSchTimePreview();
    }
    window.onEditSchMetersChange = onEditSchMetersChange;

    function setEditSchQuickPcs(pcs) {
      const itemId = document.getElementById('editSchItemId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === itemId);
      const refWo = item ? (AppState.wos || []).find(w => String(w.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, '')) : null;
      const totalWoQty = refWo ? (Number(refWo.qty) || item?.pcs || 1) : (item?.pcs || 1);

      let targetPcs = 1;
      if (pcs === 'full') {
        targetPcs = totalWoQty;
      } else {
        targetPcs = parseInt(pcs, 10) || 1;
      }
      const pcsInput = document.getElementById('inputEditSchPcs');
      if (pcsInput) pcsInput.value = targetPcs;
      onEditSchPcsChange();
    }
    window.setEditSchQuickPcs = setEditSchQuickPcs;

    function updateEditSchTimePreview() {
      const itemId = document.getElementById('editSchItemId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === itemId);
      const previewBox = document.getElementById('editSchTimePreview');
      if (!previewBox) return;

      const pcs = parseInt(document.getElementById('inputEditSchPcs')?.value, 10) || 1;
      const meters = parseFloat(document.getElementById('inputEditSchMeters')?.value) || 0;
      const machineId = document.getElementById('selectEditSchMachine')?.value || item?.machineId;
      const woNumber = item ? item.woNumber : '';
      const cableCode = item ? item.cableCode : '';

      const res = calculateWOExecutionTime(woNumber, meters, cableCode, machineId, pcs);
      const durText = res.totalMinutes >= 60 ? (res.totalMinutes / 60).toFixed(1) + ' giờ' : Math.round(res.totalMinutes) + ' phút';

      previewBox.innerHTML = `
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="font-bold text-slate-800 dark:text-slate-100">⏱️ Thời gian cắt ước tính:</span>
          <span class="font-mono font-black text-blue-700 dark:text-sky-300 text-sm">${durText}</span>
          <span class="text-slate-500 dark:text-slate-400">(${pcs} sợi • ${meters.toLocaleString('vi-VN')}m)</span>
        </div>
        <span class="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]" title="${escapeHtml(res.swhSource)}">${escapeHtml(res.swhSource)}</span>
      `;
    }
    window.updateEditSchTimePreview = updateEditSchTimePreview;

    async function confirmSaveEditScheduleItem() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền lưu điều chỉnh lịch cắt!', '⚠️');
        return;
      }
      const itemId = document.getElementById('editSchItemId')?.value;
      const item = (AppState.schedule || []).find(s => s.id === itemId);
      if (!item) {
        showToast('Không tìm thấy thông tin lệnh cắt cần sửa!', '⚠️');
        return;
      }

      const pcs = parseInt(document.getElementById('inputEditSchPcs')?.value, 10);
      const meters = parseFloat(document.getElementById('inputEditSchMeters')?.value);
      if (!pcs || pcs < 1 || isNaN(pcs)) {
        showToast('Vui lòng nhập số sợi hợp lệ (tối thiểu 1 sợi)!', '⚠️');
        return;
      }
      if (!meters || meters <= 0 || isNaN(meters)) {
        showToast('Vui lòng nhập số mét hợp lệ!', '⚠️');
        return;
      }

      const machineId = document.getElementById('selectEditSchMachine')?.value || item.machineId;
      const daySelect = document.getElementById('selectEditSchDay');
      const dayIndex = daySelect ? parseInt(daySelect.value, 10) : item.dayIndex;
      const selectedOption = daySelect ? daySelect.options[daySelect.selectedIndex] : null;
      const dateVal = selectedOption ? selectedOption.getAttribute('data-date') : (item.date || '');
      const shiftVal = document.getElementById('selectEditSchShift')?.value || item.shift || 'Ca 1';
      const noteVal = (document.getElementById('inputEditSchNote')?.value || '').trim();

      // Kiểm tra quy tắc máy cắt
      const refWo = (AppState.wos || []).find(w => String(w.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, ''));
      if (refWo && machineId !== item.machineId) {
        const comp = checkMachineCompatibility(machineId, refWo);
        if (!comp.allowed) {
          const proceed = await openConfirmDialog({
            title: 'Cảnh Báo Chuyển Máy Cắt',
            subtitle: comp.reason,
            itemHtml: `
              <div class="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Máy mới được chọn có quy tắc giới hạn mã cáp. Bạn có chắc muốn tiếp tục chuyển WO ${escapeHtml(item.woNumber)} sang máy này không?
              </div>
            `,
            confirmText: '⚡ Vẫn Chuyển Sang Máy Này',
            confirmIcon: '⚠️',
            confirmType: 'warning',
            cancelText: 'Hủy Bỏ'
          });
          if (!proceed) return;
        }
      }

      pushUndoState(`Điều chỉnh WO ${item.woNumber} trên máy`);
      item.pcs = pcs;
      item.meters = Math.round(meters * 10) / 10;
      item.machineId = machineId;
      item.dayIndex = dayIndex;
      item.date = dateVal;
      item.shift = shiftVal;
      item.note = noteVal;

      saveState();
      closeEditScheduleItemModal();
      renderAll();

      const machObj = (AppState.machines || []).find(m => m.id === machineId);
      const machName = machObj ? machObj.name : machineId;
      showToast(`✓ Đã cập nhật WO ${item.woNumber}: ${pcs} sợi (${meters.toLocaleString('vi-VN')}m) tại ${machName} - ${shiftVal}!`, '✓');
    }
    window.confirmSaveEditScheduleItem = confirmSaveEditScheduleItem;

    async function deleteCurrentEditScheduleItem() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền xóa lệnh cắt!', '⚠️');
        return;
      }
      const itemId = document.getElementById('editSchItemId')?.value;
      if (!itemId) return;
      closeEditScheduleItemModal();
      if (typeof removeFromSchedule === 'function') {
        removeFromSchedule(itemId);
      } else if (typeof removeScheduleItem === 'function') {
        removeScheduleItem(itemId);
      }
    }
    window.deleteCurrentEditScheduleItem = deleteCurrentEditScheduleItem;

    function autoSpilloverAllShifts() {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ tài khoản Quản Lý (Admin) mới có quyền san tải tràn ca toàn xưởng!', '⚠️');
        return;
      }
      const machines = (AppState.machines || []).filter(m => m.status !== 'maintenance');
      if (machines.length === 0 || !AppState.schedule || AppState.schedule.length === 0) {
        showToast('Chưa có lịch cắt để san tải!', 'ℹ️');
        return;
      }

      ensureScheduleDates();
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const totalDays = weekInfo.totalDays;

      pushUndoState('San tải tràn ca toàn xưởng');
      let totalSpilledCount = 0;

      for (let pass = 0; pass < 3; pass++) {
        weekInfo.days.forEach(dayObj => {
          const d = dayObj.index;
          machines.forEach(m => {
            const s1Cap = (m.shifts && m.shifts.shift1 !== undefined) ? parseFloat(m.shifts.shift1) : 8.0;
            const s2Cap = (m.shifts && m.shifts.shift2 !== undefined) ? parseFloat(m.shifts.shift2) : 8.0;
            const s3Cap = (m.shifts && m.shifts.shift3 !== undefined) ? parseFloat(m.shifts.shift3) : 8.0;

            const shifts = [
              { name: 'Ca 1', cap: s1Cap, next: 'Ca 2', nextDay: d },
              { name: 'Ca 2', cap: s2Cap, next: 'Ca 3', nextDay: d },
              { name: 'Ca 3', cap: s3Cap, next: 'Ca 1', nextDay: d + 1 }
            ];

            shifts.forEach(sh => {
              let targetDate = dayObj.fullDateStr;
              let targetWeekOffset = AppState.weekOffset || 0;
              let nextDay = sh.nextDay;

              if (nextDay > totalDays) {
                nextDay = 1;
                targetWeekOffset += 1;
                const nwInfo = getScheduleWeekInfo(targetWeekOffset);
                targetDate = nwInfo.days[0].fullDateStr;
              } else if (nextDay !== d) {
                const nextDayObj = weekInfo.days.find(x => x.index === nextDay);
                if (nextDayObj) targetDate = nextDayObj.fullDateStr;
              }

              const items = AppState.schedule.filter(s => {
                if (s.machineId !== m.id || s.shift !== sh.name) return false;
                if (s.date) return s.date === dayObj.fullDateStr;
                return Number(s.dayIndex) === d && (s.weekOffset || 0) === (AppState.weekOffset || 0);
              });

              let currentH = 0;
              items.forEach(it => {
                const res = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, m.id);
                if (currentH + res.totalHours > sh.cap + 0.1 && currentH > 0) {
                  it.shift = sh.next;
                  it.dayIndex = nextDay;
                  it.date = targetDate;
                  it.weekOffset = targetWeekOffset;
                  it.note = (it.note ? it.note + ' • ' : '') + `Tràn từ ${sh.name}`;
                  totalSpilledCount++;
                } else {
                  currentH += res.totalHours;
                }
              });
            });
          });
        });
      }

      saveState();
      renderAll();

      if (totalSpilledCount > 0) {
        showToast(`⚡ Đã tự động san tải tràn ${totalSpilledCount} lượt thẻ WO để cân bằng 3 ca!`, '✓');
      } else {
        showToast('Tất cả các ca hiện tại đều đạt chuẩn công suất (Không bị quá tải)!', '✓');
      }
    }

    window.spillOverShift = spillOverShift;
    window.moveCardToNextShift = moveCardToNextShift;
    window.autoSpilloverAllShifts = autoSpilloverAllShifts;

    function renderCableDropdowns() {
      const filterSelect = document.getElementById('filterStockCableType');
      const stockSelect = document.getElementById('inputStockCableCodeSelect');
      const woSelect = document.getElementById('inputWoCableSelect');
      const matType = typeof getCurrentStockMaterial === 'function' ? getCurrentStockMaterial() : 'cable';
      const isFanout = matType === 'fanout';
      const matItems = typeof getKnownMaterialCodes === 'function'
        ? getKnownMaterialCodes(matType)
        : (AppState.cableCatalog || []);
      const currentFilter = filterSelect ? filterSelect.value : 'ALL';
      if (filterSelect) {
        filterSelect.innerHTML = `<option value="ALL">${isFanout ? '-- Tất Cả Mã Fanout --' : '-- Tất Cả Các Loại Cáp --'}</option>`;
        matItems.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = c.name ? `${c.code} (${c.name})` : c.code;
          filterSelect.appendChild(opt);
        });
        if (Array.from(filterSelect.options).some(o => o.value === currentFilter)) {
          filterSelect.value = currentFilter;
        } else {
          filterSelect.value = 'ALL';
        }
      }
      const stockMatDatalist = document.getElementById('stockMaterialCodeDatalist');
      if (stockMatDatalist) {
        stockMatDatalist.innerHTML = '';
        matItems.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          stockMatDatalist.appendChild(opt);
        });
      }
      const cableCodeDatalist = document.getElementById('cableCodeOnlyDatalist');
      if (cableCodeDatalist) {
        cableCodeDatalist.innerHTML = '';
        AppState.cableCatalog.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          cableCodeDatalist.appendChild(opt);
        });
      }
      if (stockSelect && stockSelect.tagName === 'SELECT') {
        const prevStock = stockSelect.value;
        stockSelect.innerHTML = '';
        matItems.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = c.code;
          stockSelect.appendChild(opt);
        });
        if (prevStock && Array.from(stockSelect.options).some(o => o.value === prevStock)) {
          stockSelect.value = prevStock;
        }
      }
      ['bomSelectCable', 'bomManualCable'].forEach(selId => {
        const el = document.getElementById(selId);
        if (!el || el.tagName !== 'SELECT') return;
        const prev = el.value;
        el.innerHTML = '';
        matItems.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = c.code;
          el.appendChild(opt);
        });
        if (prev && Array.from(el.options).some(o => o.value === prev)) {
          el.value = prev;
        } else if (currentFilter && currentFilter !== 'ALL' && Array.from(el.options).some(o => o.value === currentFilter)) {
          el.value = currentFilter;
        }
      });
      if (woSelect) {
        woSelect.innerHTML = '';
        AppState.cableCatalog.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = `${c.code} (${c.fibers}F - ${c.jacket || 'LSZH'})`;
          woSelect.appendChild(opt);
        });
      }
    }

    function ensureCableRates() {
      if (!AppState.cableRates || typeof AppState.cableRates !== 'object') {
        AppState.cableRates = { ...DEFAULT_CABLE_RATES };
      }
      // Ensure all catalog cables exist in cableRates
      if (AppState.cableCatalog) {
        AppState.cableCatalog.forEach(c => {
          if (!AppState.cableRates[c.code]) {
            AppState.cableRates[c.code] = {
              name: c.name || c.code,
              cutCycleSec: (c.fibers > 72) ? 14 : 8,
              feedSpeedMpm: (c.fibers > 72) ? 25 : 45,
              setupMinutes: 5
            };
          }
        });
      }
    }

    // ==========================================
    // QUY TẮC MÁY CẮT & TÍNH TOÁN HIỆU SUẤT SWH
    // ==========================================

    // Kiểm tra máy cắt có được phép cắt WO này theo quy tắc người dùng đặt không
    function checkMachineCompatibility(machineId, wo) {
      const machine = AppState.machines.find(m => m.id === machineId);
      if (!machine) return { allowed: true };

      const allowedCables = machine.allowedCables || ['ALL'];
      const cableCode = wo.cableCode || '';

      // 1. Kiểm tra loại cáp cho phép
      if (!allowedCables.includes('ALL') && allowedCables.length > 0) {
        if (!allowedCables.includes(cableCode)) {
          return {
            allowed: false,
            reason: `Máy [${machine.name}] không được cấp quyền cắt loại cáp [${cableCode}]. Các mã cho phép: ${allowedCables.join(', ')}`
          };
        }
      }

      // 2. Kiểm tra quy tắc P/N đặc biệt (nếu có cấu hình)
      if (machine.customRule && machine.customRule.trim()) {
        const rules = machine.customRule.split(',').map(r => r.trim().toUpperCase()).filter(Boolean);
        const woPn = (wo.pn || '').toUpperCase();
        const woDesc = (wo.desc || '').toUpperCase();

        // Quy tắc cấm (tiền tố !)
        const denyRules = rules.filter(r => r.startsWith('!'));
        for (const dr of denyRules) {
          const kw = dr.substring(1).trim();
          if (kw && (woPn.includes(kw) || woDesc.includes(kw) || cableCode.toUpperCase().includes(kw))) {
            return {
              allowed: false,
              reason: `Máy [${machine.name}] có quy tắc cấm cắt mã [${kw}] (Khớp với WO: ${wo.woNumber} - P/N: ${wo.pn})`
            };
          }
        }

        // Quy tắc yêu cầu bắt buộc (không có !)
        const allowRules = rules.filter(r => !r.startsWith('!'));
        if (allowRules.length > 0) {
          const matched = allowRules.some(ar => woPn.includes(ar) || woDesc.includes(ar) || cableCode.toUpperCase().includes(ar));
          if (!matched) {
            return {
              allowed: false,
              reason: `Máy [${machine.name}] chỉ ưu tiên cắt các mã: [${allowRules.join(', ')}] (Khác với P/N: ${wo.pn})`
            };
          }
        }
      }

      return { allowed: true };
    }

    // Tính thời gian cắt thực tế (phút & giờ) dựa trên SWH CUTTING (Sheet Product) và Hiệu suất máy (%)
    function calculateWOExecutionTime(woNumber, cutMeters, cableCodeOverride, machineId, itemPcs) {
      const wo = AppState.wos.find(w => w.woNumber === woNumber);
      const code = cableCodeOverride || wo?.cableCode || 'CABLE-12F-SM';
      const length = parseFloat(wo?.length) || 10;
      const meters = parseFloat(cutMeters) || parseFloat(wo?.totalMeters) || 1000;
      const qty = (itemPcs !== undefined && itemPcs !== null && Number(itemPcs) > 0)
        ? Number(itemPcs)
        : ((length > 0) ? Math.max(1, Math.round(meters / length)) : (parseFloat(wo?.qty) || 100));

      // 1. Tra cứu định mức SWH CUTTING chuẩn từ Sheet Product
      let swhPerPiece = 0;
      let swhSource = '';
      const pnKey = (wo?.pn || '').trim().toUpperCase();

      if (typeof SWH_CUTTING_DATA !== 'undefined' && SWH_CUTTING_DATA.pnSwh && SWH_CUTTING_DATA.pnSwh[pnKey]) {
        swhPerPiece = SWH_CUTTING_DATA.pnSwh[pnKey];
        swhSource = `P/N ${wo.pn} (${swhPerPiece} SWH)`;
      } else if (typeof SWH_CUTTING_DATA !== 'undefined' && SWH_CUTTING_DATA.ranges) {
        for (const r of SWH_CUTTING_DATA.ranges) {
          if (length > r.min && length <= r.max) {
            swhPerPiece = r.swh;
            swhSource = `${r.code} (${swhPerPiece} SWH)`;
            break;
          }
        }
      }

      if (!swhPerPiece || swhPerPiece <= 0) {
        swhPerPiece = 0.016; // Mặc định 5-15m
        swhSource = 'Dải 5-15m (0.016 SWH)';
      }

      // 2. Hệ số hiệu suất của máy (Efficiency %)
      let machineEfficiency = 100;
      if (machineId) {
        const m = AppState.machines.find(x => x.id === machineId);
        if (m && m.efficiency) machineEfficiency = parseFloat(m.efficiency) || 100;
      }
      const effFactor = Math.max(0.2, machineEfficiency / 100);

      // 3. Thời gian tính toán: SWH là giờ/sợi -> Tổng giờ chuẩn = qty * swhPerPiece
      const stdHours = qty * swhPerPiece;
      const totalHours = stdHours / effFactor;
      const totalMinutes = totalHours * 60;

      return {
        totalMinutes,
        totalHours,
        stdHours,
        swhPerPiece,
        swhSource,
        machineEfficiency,
        qty,
        length,
        meters,
        code
      };
    }

    // RENDER SCHEDULE GRID (Hiển thị theo Giờ Ca Chuẩn & Hỗ trợ Thêm/Sửa/Xóa Máy Cắt & Quy Tắc)

    // ==========================================
    // TÍNH NĂNG 4 & 5: HOÀN TÁC (CTRL+Z) & CHẾ ĐỘ CA ĐÊM (DARK MODE)
    // ==========================================
    const UndoStack = [];
    const MAX_UNDO = 30;

    function pushUndoState(actionName) {
      try {
        UndoStack.push({
          name: actionName,
          snapshot: JSON.stringify({
            schedule: AppState.schedule,
            wos: AppState.wos,
            stock: AppState.stock
          }),
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        });
        if (UndoStack.length > MAX_UNDO) UndoStack.shift();
        updateUndoUI();
      } catch (err) {
        console.error('Lỗi lưu lịch sử hoàn tác:', err);
      }
    }

    function undoLastAction() {
      if (UndoStack.length === 0) {
        showToast('Không có thao tác nào để hoàn tác!', 'ℹ️');
        return;
      }
      const last = UndoStack.pop();
      try {
        const data = JSON.parse(last.snapshot);
        AppState.schedule = data.schedule || [];
        AppState.wos = data.wos || [];
        AppState.stock = data.stock || [];
        saveState();
        renderAll();
        updateUndoUI();
        showToast(`Đã hoàn tác: ${last.name} (Ctrl+Z)`, '↩️');
      } catch (err) {
        console.error('Lỗi khi khôi phục hoàn tác:', err);
        showToast('Không thể hoàn tác thao tác này!', '⚠️');
      }
    }

    function updateUndoUI() {
      const btn = document.getElementById('btnUndoAction');
      const badge = document.getElementById('badgeUndoCount');
      if (!btn) return;
      const count = UndoStack.length;
      if (count > 0) {
        btn.disabled = false;
        btn.classList.remove('opacity-40', 'cursor-not-allowed');
        btn.classList.add('hover:bg-slate-200', 'cursor-pointer');
        if (badge) {
          badge.textContent = count;
          badge.classList.remove('hidden');
        }
        const lastAction = UndoStack[UndoStack.length - 1];
        btn.title = `Hoàn tác: ${lastAction.name} [${lastAction.time}] (Ctrl + Z)`;
      } else {
        btn.disabled = true;
        btn.classList.add('opacity-40', 'cursor-not-allowed');
        btn.classList.remove('hover:bg-slate-200', 'cursor-pointer');
        if (badge) badge.classList.add('hidden');
        btn.title = 'Chưa có thao tác nào để hoàn tác (Ctrl + Z)';
      }
    }

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        e.preventDefault();
        undoLastAction();
      }
    });

    function toggleDarkMode(event, force) {
      // Hỗ trợ linh hoạt các tham số: toggleDarkMode(), toggleDarkMode(force), toggleDarkMode(event, force)
      let targetForce = force;
      let clickEvent = event;
      if (typeof event === 'boolean') {
        targetForce = event;
        clickEvent = null;
      }

      const isDark = (targetForce !== undefined) ? targetForce : !document.documentElement.classList.contains('dark');

      const applyTheme = () => {
        if (isDark) {
          document.documentElement.classList.add('dark');
          localStorage.setItem('cable_cutting_theme', 'dark');
          updateThemeUI(true);
          showToast('Đã bật giao diện Ca Đêm (Cyber SCADA)!', '🌙');
        } else {
          document.documentElement.classList.remove('dark');
          localStorage.setItem('cable_cutting_theme', 'light');
          updateThemeUI(false);
          showToast('Đã chuyển sang giao diện Ca Ngày (Swiss Light)!', '☀️');
        }
      };

      // Micro-interaction: Hiệu ứng xoay nảy biểu tượng mặt trăng / mặt trời
      const icon = document.getElementById('iconTheme');
      if (icon) {
        icon.classList.remove('theme-icon-spin');
        void icon.offsetWidth; // Force reflow để trigger lại animation
        icon.classList.add('theme-icon-spin');
      }

      // Kiểm tra tính năng View Transitions API và tùy chọn giảm chuyển động (reduced-motion)
      const isReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canUseVT = typeof document.startViewTransition === 'function' && !document.hidden && !isReducedMotion;

      if (!canUseVT) {
        // Fallback mượt mà theo cấp container cấu trúc cho trình duyệt cũ hoặc khi tab không focus
        document.documentElement.classList.add('theme-transitioning');
        applyTheme();
        setTimeout(() => {
          document.documentElement.classList.remove('theme-transitioning');
        }, 320);
        return;
      }

      // Tọa độ tâm lan tỏa hình tròn (Circular Ripple) từ vị trí nút bấm
      let x = window.innerWidth - 180;
      let y = 30;
      if (clickEvent && typeof clickEvent.clientX === 'number') {
        x = clickEvent.clientX;
        y = clickEvent.clientY;
      } else {
        const btn = document.getElementById('btnToggleTheme');
        if (btn) {
          const rect = btn.getBoundingClientRect();
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        }
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      try {
        const transition = document.startViewTransition(() => {
          applyTheme();
        });

        if (transition && transition.ready) {
          transition.ready.then(() => {
            try {
              document.documentElement.animate(
                {
                  clipPath: [
                    'circle(0px at ' + x + 'px ' + y + 'px)',
                    'circle(' + endRadius + 'px at ' + x + 'px ' + y + 'px)'
                  ]
                },
                {
                  duration: 360,
                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  pseudoElement: '::view-transition-new(root)'
                }
              );
            } catch (animErr) {
              // Nếu animate pseudo-element không hỗ trợ, CSS vt-fade-in/fade-out sẽ tiếp quản
            }
          }).catch(vtErr => {
            // Khi tab đổi trạng thái giữa chừng
            console.warn('ViewTransition aborted:', vtErr);
          });
        }
      } catch (err) {
        applyTheme();
      }
    }

    function updateThemeUI(isDark) {
      const icon = document.getElementById('iconTheme');
      const label = document.getElementById('labelTheme');
      const btn = document.getElementById('btnToggleTheme');
      if (icon) icon.textContent = isDark ? '☀️' : '🌙';
      if (label) label.textContent = isDark ? 'Ca Ngày' : 'Ca Đêm';
      if (btn) {
        btn.setAttribute('title', isDark ? 'Chuyển sang giao diện Ca Ngày (Swiss Light)' : 'Chuyển sang giao diện Ca Đêm (Cyber SCADA)');
      }
    }

    function initTheme() {
      const saved = localStorage.getItem('cable_cutting_theme');
      const currentHour = new Date().getHours();
      // Ca 3 làm việc từ 22h đêm đến 06h sáng tự động mở Ca Đêm nếu chưa chọn thủ công
      const isNightShift = (currentHour >= 22 || currentHour < 6);
      if (saved === 'dark' || (!saved && isNightShift)) {
        document.documentElement.classList.add('dark');
        updateThemeUI(true);
      } else {
        document.documentElement.classList.remove('dark');
        updateThemeUI(false);
      }
    }

    window.pushUndoState = pushUndoState;
    window.undoLastAction = undoLastAction;
    window.toggleDarkMode = toggleDarkMode;



    function initScheduleSortables() {
      if (typeof Sortable === 'undefined') return;
      const isAdmin = (AppState.currentUser && AppState.currentUser.role === 'admin');
      document.querySelectorAll('.sortable-shift-list').forEach(container => {
        if (container._sortableInstance) {
          try { container._sortableInstance.destroy(); } catch (e) {}
        }
        if (!isAdmin) {
          return; // Worker role: no dragging allowed
        }
        container._sortableInstance = new Sortable(container, {
          group: 'cable-cutting-shifts',
          draggable: '.schedule-wo-card',
          animation: 180,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          ghostClass: 'sortable-ghost',
          chosenClass: 'sortable-chosen',
          dragClass: 'sortable-drag',
          delay: 180,
          delayOnTouchOnly: true,
          touchStartThreshold: 6,
          fallbackTolerance: 3,
          emptyInsertThreshold: 80,
          swapThreshold: 0.65,
          invertSwap: true,
          scroll: true,
          scrollSensitivity: 90,
          scrollSpeed: 18,
          bubbleScroll: true,
          filter: 'button, input, select, textarea, a',
          preventOnFilter: false,
          onStart: function() {
            document.body.classList.add('is-sorting-schedule');
          },
          onMove: function(evt) {
            document.querySelectorAll('.sortable-shift-list.is-drag-over').forEach(el => {
              if (el !== evt.to) el.classList.remove('is-drag-over');
            });
            if (evt.to && evt.to.classList.contains('sortable-shift-list')) {
              evt.to.classList.add('is-drag-over');
            }
          },
          onEnd: async function(evt) {
            document.body.classList.remove('is-sorting-schedule');
            document.querySelectorAll('.sortable-shift-list.is-drag-over').forEach(el => {
              el.classList.remove('is-drag-over');
            });
            const itemEl = evt.item;
            const toContainer = evt.to;
            const fromContainer = evt.from;
            if (!itemEl || !toContainer || !fromContainer) return;

            const scheduleId = itemEl.getAttribute('data-schedule-id');
            const targetMachineId = toContainer.getAttribute('data-machine-id');
            const targetDayIndex = parseInt(toContainer.getAttribute('data-day-index'), 10);
            const targetShift = toContainer.getAttribute('data-shift');
            const targetDate = toContainer.getAttribute('data-target-date');

            const fromMachineId = fromContainer.getAttribute('data-machine-id');
            const fromDayIndex = parseInt(fromContainer.getAttribute('data-day-index'), 10);
            const fromShift = fromContainer.getAttribute('data-shift');

            if (targetMachineId === fromMachineId && targetDayIndex === fromDayIndex && targetShift === fromShift) {
              return;
            }

            const item = AppState.schedule.find(s => s.id === scheduleId);
            if (!item) {
              renderScheduleGrid();
              return;
            }

            // KIỂM TRA QUY TẮC MÁY CẮT
            const comp = checkMachineCompatibility(targetMachineId, item);
            if (!comp.allowed) {
              const proceed = await openConfirmDialog({
                title: 'Cảnh Báo Quy Tắc Máy Cắt',
                subtitle: comp.reason,
                itemHtml: `
                  <div class="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                    Máy này được cấu hình ưu tiên hoặc chỉ nhận một số mã cáp nhất định. Bạn có muốn bỏ qua quy tắc để tiếp tục xếp WO này không?
                  </div>
                `,
                confirmText: '⚡ Vẫn Xếp Vào Máy',
                confirmIcon: '⚠️',
                confirmType: 'warning',
                cancelText: 'Hủy Bỏ'
              });
              if (!proceed) {
                renderScheduleGrid();
                return;
              }
            }

            item.machineId = targetMachineId;
            item.dayIndex = targetDayIndex;
            item.shift = targetShift;
            if (targetDate) {
              item.date = targetDate;
            }
            saveState();

            const dayNames = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
            const targetM = AppState.machines.find(m => m.id === targetMachineId);
            showToast(`Đã chuyển WO ${item.woNumber} sang ${targetM ? targetM.name : targetMachineId} (${dayNames[targetDayIndex] || 'ngày ' + targetDayIndex} - ${targetShift})!`, '🚀');

            renderScheduleGrid();
          }
        });
      });
    }


    function setScheduleViewMode(mode) {
      AppState.scheduleViewMode = mode;
      saveLocalState();
      renderScheduleGrid();
    }

    function selectScheduleDay(dayIndex) {
      AppState.selectedDayIndex = Number(dayIndex);
      saveLocalState();
      renderScheduleGrid();
    }

    function toggleWeekSlimPastDays() {
      AppState.weekSlimPastDays = (AppState.weekSlimPastDays === false);
      saveLocalState();
      renderScheduleGrid();
    }
    window.toggleWeekSlimPastDays = toggleWeekSlimPastDays;

    function jumpWeekDayTo3Shifts(dayIndex) {
      AppState.selectedDayIndex = Number(dayIndex);
      AppState.scheduleViewMode = 'today_3shifts';
      saveLocalState();
      renderScheduleGrid();
    }
    window.jumpWeekDayTo3Shifts = jumpWeekDayTo3Shifts;

    function scrollToMachine(machineId) {
      const el = document.getElementById('machine-card-' + machineId) || document.getElementById('machine-row-' + machineId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-blue-500', 'ring-offset-2');
        setTimeout(() => {
          el.classList.remove('ring-4', 'ring-blue-500', 'ring-offset-2');
        }, 1500);
      }
    }
    window.scrollToMachine = scrollToMachine;

    function handleMachineHeaderClick(event, machineId) {
      if (event.target.closest('button') || event.target.closest('a') || event.target.closest('input')) {
        return;
      }
      toggleMachineCollapse(machineId, event);
    }
    window.handleMachineHeaderClick = handleMachineHeaderClick;

    function toggleMachineCollapse(machineId, event) {
      if (event) event.stopPropagation();
      if (!AppState.collapsedMachines) AppState.collapsedMachines = {};
      AppState.collapsedMachines[machineId] = !AppState.collapsedMachines[machineId];
      saveLocalState();
      renderScheduleGrid();
    }
    window.toggleMachineCollapse = toggleMachineCollapse;

    function toggleAllMachinesCollapse(collapse = true) {
      if (!AppState.collapsedMachines) AppState.collapsedMachines = {};
      (AppState.machines || []).forEach(m => {
        AppState.collapsedMachines[m.id] = collapse;
      });
      saveLocalState();
      renderScheduleGrid();
    }
    window.toggleAllMachinesCollapse = toggleAllMachinesCollapse;

    // Thu nhỏ / mở rộng từng ca riêng lẻ (mặc định thu gọn #1 #2 #3 cho cả Operator & Admin)
    function toggleShiftCollapse(shiftCollapseKey, headerEl) {
      if (!AppState.collapsedShifts) AppState.collapsedShifts = {};
      const card = headerEl ? (headerEl.closest('.shift-card-box') || headerEl.parentElement) : null;
      const body = card ? card.querySelector('.shift-body') : null;
      const wasCollapsed = body ? (body.style.display === 'none') : (AppState.collapsedShifts[shiftCollapseKey] !== false);
      const isNowCollapsed = !wasCollapsed;
      AppState.collapsedShifts[shiftCollapseKey] = isNowCollapsed;
      saveLocalState();
      // Toggle DOM trực tiếp không cần re-render toàn bộ
      if (card) {
        const compactQueue = card.querySelector('.shift-compact-queue');
        const arrow = headerEl.querySelector('.shift-collapse-arrow') || headerEl.querySelector('span[style*="inline-block"]');
        if (body) body.style.display = isNowCollapsed ? 'none' : '';
        if (compactQueue) compactQueue.style.display = isNowCollapsed ? '' : 'none';
        if (arrow) arrow.style.transform = isNowCollapsed ? '' : 'rotate(180deg)';
        headerEl.title = isNowCollapsed ? 'Bấm để mở rộng chi tiết ca' : 'Bấm để thu gọn theo thứ tự chạy (#1 #2 #3)';
      }
    }
    window.toggleShiftCollapse = toggleShiftCollapse;

    // Mở rộng / rút gọn từng thẻ WO đã cắt xong ngay tại chỗ
    function toggleDoneCardExpand(cardEl, event) {
      if (event && event.target && event.target.closest('button, a, input, select')) return;
      if (!cardEl) return;
      const details = cardEl.querySelector('.done-card-details');
      const arrow = cardEl.querySelector('.done-card-arrow');
      if (!details) return;
      const isHidden = details.classList.toggle('hidden');
      cardEl.classList.toggle('opacity-80', isHidden);
      if (arrow) arrow.style.transform = isHidden ? '' : 'rotate(180deg)';
    }
    window.toggleDoneCardExpand = toggleDoneCardExpand;

    let isHealingSchedule = false;
    function healScheduleCardsForPartialWOs() {
      if (isHealingSchedule) return;
      if (firestoreDb && !workshopServerReady) return;
      if (!AppState.schedule || !Array.isArray(AppState.schedule) || !AppState.wos) return;
      isHealingSchedule = true;
      try {
        let healedCount = 0;
        AppState.schedule.forEach(item => {
          if (!item || !item.woNumber) return;
          const w = AppState.wos.find(x => String(x.woNumber).trim() === String(item.woNumber).trim().replace(/-\d+$/, ''));
          if (!w) return;
          const cutQty = Number(w.cutQty) || 0;
          const totalQty = Number(w.qty) || 0;
          const singleLen = Number(w.length) || (item.meters && item.pcs ? item.meters / item.pcs : 10);

          // (Đã bỏ) Trường hợp cũ: lấy số sợi từ ghi chú "(Xs - ...)" để ghi đè item.pcs.
          // Logic này ghi đè số sợi người dùng tự đặt (vd: đặt 1 sợi nhưng ghi chú tự sinh vẫn là "(8s - Ca 1)"
          // -> thẻ bị đổi ngược về tổng sợi của WO). Số sợi trên thẻ luôn lấy theo item.pcs.

          // Trường hợp 2: Nếu WO đang cắt dở dang trên sàn (cutQty > 0) nhưng thẻ lịch vẫn đang gán full số lượng ban đầu của WO
          if (cutQty > 0 && totalQty > cutQty && item.pcs >= totalQty) {
            const uncutQty = Math.max(0, totalQty - cutQty);
            if (uncutQty > 0 && uncutQty < item.pcs) {
              item.pcs = uncutQty;
              item.meters = Math.round(uncutQty * singleLen * 10) / 10;
              if (!item.note || !item.note.includes('Cắt tiếp')) {
                item.note = (item.note ? item.note + ' • ' : '') + `Cắt tiếp dở dang (${cutQty}/${totalQty}s)`;
              }
              healedCount++;
            }
          }

          // Trường hợp 3: Thẻ có item.pcs > 1 nhưng meters chỉ bằng 1 sợi (do bug gán nhầm chiều dài 1 sợi vào meters)
          // Đảm bảo không bao giờ bị loop khi singleLen ngắn (<= 2m)
          if (item.pcs > 1 && singleLen > 0) {
            const expectedMeters = Math.round(item.pcs * singleLen * 10) / 10;
            if (Math.abs(Number(item.meters) - expectedMeters) > 0.05 && Math.abs(Number(item.meters) - singleLen) < 0.25 * singleLen + 0.1) {
              item.meters = expectedMeters;
              healedCount++;
            }
          }

          // Trường hợp 4: Thẻ chưa có item.pcs hoặc <= 0
          if ((!item.pcs || item.pcs <= 0) && singleLen > 0 && item.meters) {
            const calcPcs = Math.max(1, Math.round(Number(item.meters) / singleLen));
            if (calcPcs && !isNaN(calcPcs) && item.pcs !== calcPcs) {
              item.pcs = calcPcs;
              healedCount++;
            }
          }
        });
        if (healedCount > 0) {
          console.log(`[Schedule Heal] Đã tự động chuẩn hóa ${healedCount} thẻ lịch WO theo số lượng thực tế.`);
          // Lưu nhẹ vào localStorage và sync Firestore, TUYỆT ĐỐI KHÔNG gọi saveState() để tránh vòng lặp bất tận!
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState)); } catch (e) {}
          if (typeof syncToFirestore === 'function') syncToFirestore();
        }
      } finally {
        isHealingSchedule = false;
      }
    }
    window.healScheduleCardsForPartialWOs = healScheduleCardsForPartialWOs;

    function renderScheduleGrid() {
      healScheduleCardsForPartialWOs();
      ensureCableRates();
      if (!firestoreDb || workshopServerReady) ensureScheduleDates();

      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);

      // Cập nhật thông tin tuần & ngày hiện tại trên thanh điều khiển
      const weekLbl = document.getElementById('scheduleWeekLabel');
      if (weekLbl) {
        const offsetText = weekInfo.offsetWeeks === 0 ? '' : (weekInfo.offsetWeeks > 0 ? ` (+${weekInfo.offsetWeeks} tuần)` : ` (${weekInfo.offsetWeeks} tuần)`);
        weekLbl.textContent = `Tuần: ${weekInfo.weekRangeStr}${offsetText}`;
      }
      const weekSub = document.getElementById('scheduleWeekSubtitle');
      if (weekSub) {
        if (weekInfo.offsetWeeks === 0) {
          weekSub.className = 'text-[10px] text-emerald-700 font-semibold flex items-center justify-center gap-1';
          weekSub.innerHTML = '<span>🟢 Đang xem: Tuần Hiện Tại</span>';
        } else if (weekInfo.offsetWeeks > 0) {
          weekSub.className = 'text-[10px] text-blue-700 font-semibold flex items-center justify-center gap-1';
          weekSub.innerHTML = `<span>🔵 Đang xem: Tuần Tới (+${weekInfo.offsetWeeks} tuần)</span>`;
        } else {
          weekSub.className = 'text-[10px] text-slate-500 font-semibold flex items-center justify-center gap-1';
          weekSub.innerHTML = `<span>⚪ Đang xem: Quá Khứ (${weekInfo.offsetWeeks} tuần)</span>`;
        }
      }
      const todayTextEl = document.getElementById('currentDateBadgeText');
      if (todayTextEl) {
        todayTextEl.textContent = `${weekInfo.todayName}, ngày ${weekInfo.todayDateStr}`;
      }

      // Xác định Chế Độ Xem (Mặc định Cách 1: 3 Ca Dàn Ngang)
      AppState.scheduleViewMode = AppState.scheduleViewMode || 'today_3shifts';
      const isTodayView = AppState.scheduleViewMode === 'today_3shifts';

      // Cập nhật nút chuyển chế độ hiển thị
      const btnToday = document.getElementById('btnViewModeTodayShifts');
      const btnWeek = document.getElementById('btnViewModeWeekGrid');
      if (btnToday && btnWeek) {
        if (isTodayView) {
          btnToday.className = 'px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs flex items-center justify-center gap-1.5 whitespace-nowrap';
          btnWeek.className = 'px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-1.5 whitespace-nowrap';
        } else {
          btnWeek.className = 'px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs flex items-center justify-center gap-1.5 whitespace-nowrap';
          btnToday.className = 'px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center gap-1.5 whitespace-nowrap';
        }
      }

      // Xác định ngày đang chọn (Mặc định luôn ưu tiên HÔM NAY nếu chưa chọn hoặc nếu ở tuần hiện tại)
      const todayDayObj = weekInfo.days.find(x => x.isToday);
      if (AppState.selectedDayIndex === undefined || AppState.selectedDayIndex === null) {
        AppState.selectedDayIndex = (weekInfo.offsetWeeks === 0) ? (todayDayObj ? todayDayObj.index : weekInfo.todayIndex) : 1;
      }
      let selectedDayObj = weekInfo.days.find(x => x.index === AppState.selectedDayIndex);
      if (!selectedDayObj) {
        selectedDayObj = todayDayObj || weekInfo.days[0];
        AppState.selectedDayIndex = selectedDayObj ? selectedDayObj.index : weekInfo.todayIndex;
      }

      // Cập nhật nhãn nút dời lịch sang Hôm Nay
      const btnShiftText = document.getElementById('btnShiftScheduleText');
      if (btnShiftText && weekInfo.todayName) {
        btnShiftText.textContent = `⏩ Dời Lịch Sang Hôm Nay (${weekInfo.todayName})`;
      }

      // Render các nút chọn ngày (Pills)
      const pillsContainer = document.getElementById('scheduleDayPills');
      if (pillsContainer) {
        pillsContainer.innerHTML = weekInfo.days.map(d => {
          const isSelected = d.index === selectedDayObj.index;
          let btnCls = '';
          if (isSelected) {
            btnCls = d.isToday 
              ? 'bg-emerald-600 text-white font-black shadow-xs ring-2 ring-emerald-300 dark:ring-emerald-500' 
              : 'bg-blue-600 text-white font-black shadow-xs ring-2 ring-blue-300 dark:ring-blue-500';
          } else {
            btnCls = d.isToday
              ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:hover:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-700'
              : (d.isPast ? 'bg-slate-100/60 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold border border-slate-200/50 dark:border-slate-700/50');
          }
          const todayBadge = d.isToday ? '<span class="hidden sm:inline text-[10px] font-black uppercase tracking-wider ml-0.5">• Hôm nay</span><span class="sm:hidden w-1.5 h-1.5 rounded-full bg-current shrink-0"></span>' : '';
          const shortName = d.name.replace('Thứ ', 'T');
          return `
            <button type="button" onclick="selectScheduleDay(${d.index})" 
                    class="px-2 sm:px-2.5 py-2 sm:py-1 rounded-xl text-[11px] sm:text-xs transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${btnCls}">
              <span><span class="sm:hidden">${shortName}</span><span class="hidden sm:inline">${d.name}</span> (${d.dateStr})</span>${todayBadge}
            </button>
          `;
        }).join('');
      }

      // Hiển thị thời gian đồng bộ Google Sheet
      const lblSync = document.getElementById('lblLastSheetSyncTime');
      if (lblSync && AppState.lastCutProgressSyncTime) {
        lblSync.textContent = `Cập nhật lúc ${AppState.lastCutProgressSyncTime}`;
      }

      const todayContainer = document.getElementById('scheduleTodayView');
      const weekContainer = document.getElementById('scheduleWeekView');

      // =========================================================================
      // CÁCH 1: 3 CA DÀN NGANG (RỘNG RÃI ~400PX/CA)
      // =========================================================================
      if (isTodayView) {
        if (todayContainer) todayContainer.classList.remove('hidden');
        if (weekContainer) weekContainer.classList.add('hidden');

        if (!AppState.machines || AppState.machines.length === 0) {
          if (todayContainer) {
            todayContainer.innerHTML = `
              <div class="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
                <span class="text-4xl">⚙️</span>
                <p class="text-sm font-semibold">Chưa có máy cắt nào trong hệ thống.</p>
                <button type="button" onclick="openAddMachineModal()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer">
                  + Thêm Máy Cắt
                </button>
              </div>
            `;
          }
          return;
        }

        let todayHtml = '';

        // THANH ĐIỀU HƯỚNG MÁY CẮT & THU NHỎ / MỞ RỘNG TẤT CẢ
        const jumpPillsHtml = AppState.machines.map(m => {
          const mDayItems = (AppState.schedule || []).filter(s => {
            if (s.machineId !== m.id) return false;
            if (s.date) return s.date === selectedDayObj.fullDateStr;
            return (weekInfo.offsetWeeks === 0 && Number(s.dayIndex) === selectedDayObj.index);
          });
          const isCol = !!(AppState.collapsedMachines && AppState.collapsedMachines[m.id]);
          return `
            <button type="button" onclick="scrollToMachine('${m.id}')"
                    class="px-2.5 py-1.5 sm:py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${isCol ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400' : 'bg-white hover:bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 shadow-2xs'}">
              <span>${escapeHtml(m.name)}</span>
              <span class="text-[10px] font-mono px-1.5 py-0.2 rounded ${mDayItems.length > 0 ? (isCol ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300' : 'bg-blue-100 dark:bg-sky-950 text-blue-800 dark:text-sky-200 font-bold') : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}">${mDayItems.length} WO</span>
              <span class="text-[9px] text-slate-400">${isCol ? '▶' : '▼'}</span>
            </button>
          `;
        }).join('');

        const quickNavToolbarHtml = `
          <div class="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <div class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap sm:flex-wrap no-scrollbar min-w-0">
              <span class="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1 shrink-0 whitespace-nowrap">
                <span>⚡</span><span class="hidden sm:inline">Nhảy nhanh tới máy:</span><span class="sm:hidden">Máy:</span>
              </span>
              <div class="flex items-center gap-1.5 flex-nowrap sm:flex-wrap">
                ${jumpPillsHtml}
              </div>
            </div>
            <div class="grid grid-cols-2 sm:flex items-center gap-1.5 sm:ml-auto shrink-0">
              <button type="button" onclick="toggleAllMachinesCollapse(true)" class="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs transition-all flex items-center justify-center gap-1 whitespace-nowrap" title="Thu nhỏ tất cả máy cắt để lướt qua nhanh">
                <span>▲</span><span class="sm:hidden">Thu gọn hết</span><span class="hidden sm:inline">Thu nhỏ tất cả</span>
              </button>
              <button type="button" onclick="toggleAllMachinesCollapse(false)" class="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs transition-all flex items-center justify-center gap-1 whitespace-nowrap" title="Mở rộng tất cả máy cắt">
                <span>▼</span><span class="sm:hidden">Mở hết</span><span class="hidden sm:inline">Mở rộng tất cả</span>
              </button>
            </div>
          </div>
        `;

        AppState.machines.forEach(machine => {
          const s1 = (machine.shifts && machine.shifts.shift1 !== undefined) ? parseFloat(machine.shifts.shift1) : 8.0;
          const s2 = (machine.shifts && machine.shifts.shift2 !== undefined) ? parseFloat(machine.shifts.shift2) : 8.0;
          const s3 = (machine.shifts && machine.shifts.shift3 !== undefined) ? parseFloat(machine.shifts.shift3) : 8.0;
          const shiftHours = (s1 + s2 + s3) > 0 ? (s1 + s2 + s3) : (parseFloat(machine.shiftHours) || 24.0);
          const efficiency = parseFloat(machine.efficiency) || 100;
          const isRunning = machine.status !== 'maintenance';

          const allowedTags = (!machine.allowedCables || machine.allowedCables.includes('ALL'))
            ? `<span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Đa mã cáp</span>`
            : machine.allowedCables.map(c => `<span class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">${escapeHtml(c)}</span>`).join('');

          // Lọc các item thuộc ngày đang chọn
          const dayItems = (AppState.schedule || []).filter(s => {
            if (s.machineId !== machine.id) return false;
            if (s.date) return s.date === selectedDayObj.fullDateStr;
            return (weekInfo.offsetWeeks === 0 && Number(s.dayIndex) === selectedDayObj.index);
          });

          let dayMinutes = 0;
          let dayMeters = 0;
          let dayQty = 0;
          dayItems.forEach(item => {
            const itemPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : null;
            const res = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, machine.id, itemPcs);
            dayMinutes += res.totalMinutes;
            dayMeters += (Number(item.meters) || res.meters || 0);
            dayQty += (itemPcs || res.qty || 1);
          });

          const dayHours = (dayMinutes / 60);
          const capPercent = shiftHours > 0 ? Math.round((dayHours / shiftHours) * 100) : 0;

          // Cấu hình 3 ca dàn ngang (Cyber SCADA Contrast & Smooth 60fps)
          const shiftDefs = [
            {
              name: 'Ca 1',
              timeRange: '06:00 - 14:00',
              cap: s1,
              badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60',
              accentColor: 'amber',
              cardBoxBorder: 'border-amber-300/80 hover:border-amber-400 dark:border-amber-500/50 dark:hover:border-amber-400 bg-white dark:bg-slate-900/90 shadow-[0_0_15px_rgba(245,158,11,0.06)]',
              btnBorder: 'border-amber-300 dark:border-amber-700/60 hover:border-amber-500 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300',
              items: dayItems.filter(s => (s.shift || 'Ca 1') === 'Ca 1'),
              nextShift: 'Ca 2'
            },
            {
              name: 'Ca 2',
              timeRange: '14:00 - 22:00',
              cap: s2,
              badgeBg: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60',
              accentColor: 'blue',
              cardBoxBorder: 'border-blue-300/80 hover:border-blue-400 dark:border-blue-500/50 dark:hover:border-blue-400 bg-white dark:bg-slate-900/90 shadow-[0_0_15px_rgba(59,130,246,0.06)]',
              btnBorder: 'border-blue-300 dark:border-blue-700/60 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-800 dark:text-blue-300',
              items: dayItems.filter(s => s.shift === 'Ca 2'),
              nextShift: 'Ca 3'
            },
            {
              name: 'Ca 3',
              timeRange: '22:00 - 06:00',
              cap: s3,
              badgeBg: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700/60',
              accentColor: 'purple',
              cardBoxBorder: 'border-purple-300/80 hover:border-purple-400 dark:border-purple-500/50 dark:hover:border-purple-400 bg-white dark:bg-slate-900/90 shadow-[0_0_15px_rgba(168,85,247,0.06)]',
              btnBorder: 'border-purple-300 dark:border-purple-700/60 hover:border-purple-500 dark:hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-800 dark:text-purple-300',
              items: dayItems.filter(s => s.shift === 'Ca 3'),
              nextShift: 'Ngày mai'
            }
          ];

          let shiftColumnsHtml = '';
          shiftDefs.forEach((sd, idx) => {
            let sMinutes = 0;
            let sMeters = 0;
            let sQty = 0;
            sd.items.forEach(item => {
              const itemPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : null;
              const res = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, machine.id, itemPcs);
              sMinutes += res.totalMinutes;
              sMeters += (Number(item.meters) || res.meters || 0);
              sQty += (itemPcs || res.qty || 1);
            });
            const sHours = sMinutes / 60;
            const sPercent = sd.cap > 0 ? Math.round((sHours / sd.cap) * 100) : 0;

            let sBadge = '';
            let sBar = 'bg-blue-500';
            if (sHours > sd.cap) {
              const over = (sHours - sd.cap).toFixed(1);
              sBadge = `
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/70 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800 animate-pulse">⚠️ ${sHours.toFixed(1)}h/${sd.cap}h (+${over}h)</span>
                  <button type="button" onclick="spillOverShift('${machine.id}', ${selectedDayObj.index}, '${sd.name}', '${selectedDayObj.fullDateStr}')" 
                          class="admin-only btn-spillover-shift px-2 py-0.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[11px] font-bold shadow-2xs cursor-pointer flex items-center gap-1 transition-all active:scale-95"
                          title="Bấm để tự động tràn WO vượt tải (+${over}h) xuống ${sd.nextShift}">
                    <span>⚡ Tràn ${sd.nextShift}</span>
                  </button>
                </div>
              `;
              sBar = 'bg-rose-500';
            } else if (sHours > 0) {
              sBadge = `<span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">${sHours.toFixed(1)}h/${sd.cap}h (${sPercent}%)</span>`;
              sBar = 'bg-emerald-500';
            } else {
              sBadge = `<span class="text-xs text-slate-400 dark:text-slate-500 font-mono">0h / ${sd.cap}h</span>`;
              sBar = 'bg-slate-200 dark:bg-slate-800';
            }

            // Render thẻ WO rộng rãi theo Cách 1 (Spacious Industrial Boarding Pass)
            let cardsHtml = sd.items.map(item => {
              const isRollover = item.note && item.note.includes('Gối đầu');
              const refWo = resolveScheduleRefWo(item, AppState.wos || []);
              const singleLen = Number(refWo?.length) || (item.meters && item.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);
              const cardPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : Math.max(1, Math.round(Number(item.meters) / singleLen)) || 1;
              const cardMeters = Number(item.meters) || Math.round(cardPcs * singleLen * 10) / 10;

              const woExec = calculateWOExecutionTime(item.woNumber, cardMeters, item.cableCode, machine.id, cardPcs);
              const durText = woExec.totalMinutes >= 60 ? (woExec.totalMinutes / 60).toFixed(1) + 'h' : Math.round(woExec.totalMinutes) + 'p';

              const totalWoQty = refWo ? (Number(refWo.qty) || cardPcs) : cardPcs;
              const totalCutQty = refWo ? (Number(refWo.cutQty) || 0) : 0;
              const totalPercent = refWo ? (Number(refWo.cutPercent) || 0) : (totalWoQty > 0 ? Math.min(100, Math.round((totalCutQty / totalWoQty) * 100)) : 0);

              let cardBg = 'bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-sky-500';
              let statusBadgeHtml = '';
              let progressBarColor = 'bg-slate-300 dark:bg-slate-700';

              if (refWo && refWo.status === 'done') {
                cardBg = 'bg-emerald-50/40 dark:bg-emerald-950/25 border-2 border-emerald-300 dark:border-emerald-500/70 hover:border-emerald-500 shadow-xs';
                statusBadgeHtml = `
                  <span class="inline-flex items-center gap-1 font-bold text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                    <span>✓</span><span>Sheet: Đã cắt đủ (${totalCutQty}/${totalWoQty} pcs)</span>
                  </span>
                `;
                progressBarColor = 'bg-emerald-500';
              } else if (refWo && (refWo.status === 'partial' || totalCutQty > 0)) {
                cardBg = 'bg-amber-50/40 dark:bg-amber-950/25 border-2 border-amber-300 dark:border-amber-500/70 hover:border-amber-500 shadow-xs ring-1 ring-amber-300/30 dark:ring-amber-500/20';
                statusBadgeHtml = `
                  <span class="inline-flex items-center gap-1 font-bold text-[11px] text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800 shadow-2xs animate-pulse">
                    <span>⏳</span><span>Sheet: Đang cắt (${totalCutQty}/${totalWoQty} pcs)</span>
                  </span>
                `;
                progressBarColor = 'bg-amber-500';
              } else {
                if (isRollover) {
                  cardBg = 'bg-purple-50/40 dark:bg-purple-950/25 border-2 border-purple-200 dark:border-purple-500/60 hover:border-purple-400 shadow-xs';
                }
                statusBadgeHtml = `
                  <span class="inline-flex items-center gap-1 font-medium text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                    <span>⚪</span><span>Sheet: Chưa cắt (0/${totalWoQty} pcs)</span>
                  </span>
                `;
                progressBarColor = 'bg-slate-200 dark:bg-slate-800';
              }

              const isDoneCard = Boolean(refWo && refWo.status === 'done');
              const badgeTag = isRollover ? '<span class="text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800">Gối đầu ca</span>' : '';
              const lineBadgeHtml = (function() {
                const srcObj = refWo || { line: item.line || '' };
                const remark = getWoLineRemark(srcObj) || getWoLineCategory(srcObj);
                const cls = getWoLineBadgeClass(remark);
                const rawTitle = srcObj.line ? `Remark: ${escapeHtml(srcObj.line)}` : remark;
                return remark ? `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${cls} shrink-0" title="${rawTitle}">${escapeHtml(remark)}</span>` : '';
              })();

              // Tự động rút gọn thẻ khi WO đã cắt xong (bấm vào để mở rộng xem chi tiết)
              if (isDoneCard) {
                return `
                  <div data-schedule-id="${item.id}"
                       onclick="toggleDoneCardExpand(this, event)"
                       title="WO ${escapeHtml(item.woNumber)} đã cắt đủ (${totalCutQty}/${totalWoQty} sợi) — bấm để xem chi tiết"
                       class="schedule-wo-card px-3 py-2 rounded-xl border border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/45 dark:bg-emerald-950/25 hover:border-emerald-500 text-xs shadow-2xs opacity-80 hover:opacity-100 transition-[border-color,box-shadow,background-color,opacity] duration-150 group relative cursor-pointer">
                    <!-- Hàng rút gọn 1 dòng -->
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="w-5 h-5 shrink-0 rounded-md bg-emerald-100 dark:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300 font-black text-[11px] flex items-center justify-center border border-emerald-200 dark:border-emerald-800">✓</span>
                        <span class="font-mono font-extrabold text-slate-600 dark:text-slate-300 line-through shrink-0">WO ${escapeHtml(item.woNumber)}</span>
                        ${lineBadgeHtml}
                        <span class="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(item.cableCode || '---')}</span>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">${totalCutQty}/${totalWoQty}s ✓</span>
                        <div class="admin-only flex items-center gap-0.5">
                          <button type="button" onclick="openEditScheduleItemModal('${item.id}')" class="btn-edit-schedule-item p-1 text-[11px] text-blue-600 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-md cursor-pointer leading-none" title="Sửa WO này">✏️</button>
                          <button type="button" onclick="removeFromSchedule('${item.id}')" class="btn-del-scheduled-wo p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold text-sm cursor-pointer leading-none" title="Xóa khỏi lịch">&times;</button>
                        </div>
                        <span class="done-card-arrow text-slate-400 dark:text-slate-500 text-xs font-bold transition-transform inline-block">▾</span>
                      </div>
                    </div>

                    <!-- Chi tiết ẩn mặc định, bấm vào thẻ để xổ ra -->
                    <div class="done-card-details hidden mt-2.5 pt-2.5 border-t border-emerald-200/70 dark:border-emerald-800/60 space-y-2">
                      <div class="text-xs text-slate-600 dark:text-slate-400 font-mono flex items-center justify-between flex-wrap gap-1 bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-emerald-100 dark:border-emerald-900/50">
                        <div>P/N: <b class="text-slate-900 dark:text-slate-100 font-bold">${item.pn ? escapeHtml(item.pn) : '---'}</b></div>
                        <div>Mã cáp: <b class="text-blue-700 dark:text-sky-400 font-bold">${escapeHtml(item.cableCode)}</b></div>
                      </div>
                      <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono flex-wrap gap-1">
                        <div>Xếp ca: <b class="text-blue-800 dark:text-sky-300 font-bold">${cardPcs} sợi • ${cardMeters.toLocaleString('vi-VN')}m</b></div>
                        <div class="flex items-center gap-1.5">
                          <span class="font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">⏱️ ${durText}</span>
                          <span class="text-[11px] text-slate-500 dark:text-slate-400">(KH: ${totalWoQty}s • ${singleLen}m/s)</span>
                        </div>
                      </div>
                      <div class="flex items-center justify-between text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                        <span>✓ Sheet: Đã cắt đủ (${totalCutQty}/${totalWoQty} pcs · 100%)</span>
                        ${refWo?.lastCutDate ? `<span>Cắt lúc: ${escapeHtml(refWo.lastCutDate)}</span>` : ''}
                      </div>
                      ${item.note && !isRollover ? `<div class="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-800 truncate">${escapeHtml(item.note)}</div>` : ''}
                    </div>
                  </div>
                `;
              }

              return `
                <div data-schedule-id="${item.id}"
                     class="schedule-wo-card p-3 sm:p-4 rounded-2xl border text-xs shadow-xs ${cardBg} space-y-2.5 sm:space-y-3 transition-[border-color,box-shadow,background-color] duration-150 group relative cursor-grab active:cursor-grabbing hover:shadow-md">
                  
                  <!-- Hàng 1: WO Number, Tag Gối Đầu & Thao Tác Sửa / Chuyển Ca / Xóa -->
                  <div class="flex items-center justify-between flex-wrap gap-1.5">
                    <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <span class="font-mono font-black text-slate-900 dark:text-white text-sm">WO ${escapeHtml(item.woNumber)}</span>
                      ${badgeTag}
                      ${lineBadgeHtml}
                    </div>
                    <div class="admin-only flex items-center gap-1.5">
                      <button type="button" onclick="openEditScheduleItemModal('${item.id}')" 
                              class="btn-edit-schedule-item text-blue-700 dark:text-sky-300 hover:text-blue-900 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs" 
                              title="Điều chỉnh số sợi, số mét, ca hoặc máy cắt cho WO này">
                        <span>✏️ Sửa</span>
                      </button>
                      <button type="button" onclick="moveCardToNextShift('${item.id}')" 
                              class="btn-shift-move-next text-slate-700 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-slate-200 dark:border-slate-700 hover:border-amber-300 dark:hover:border-amber-600 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs" 
                              title="Chuyển nhanh thẻ WO này xuống ca kế tiếp">
                        <span>↪ Ca sau</span>
                      </button>
                      <button type="button" onclick="removeFromSchedule('${item.id}')" class="btn-del-scheduled-wo text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold p-1 cursor-pointer text-sm rounded transition-colors" title="Xóa khỏi lịch">&times;</button>
                    </div>
                  </div>

                  <!-- Hàng 2: P/N & Mã Cáp (Dàn Ngang Rộng Rãi, Không Lo Đứt Chữ) -->
                  <div class="text-xs text-slate-600 dark:text-slate-400 font-mono flex items-center justify-between flex-wrap gap-1 bg-slate-50/80 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <div>P/N: <b class="text-slate-900 dark:text-slate-100 font-bold">${item.pn ? escapeHtml(item.pn) : '---'}</b></div>
                    <div>Mã cáp: <b class="text-blue-700 dark:text-sky-400 font-bold">${escapeHtml(item.cableCode)}</b></div>
                  </div>

                  <!-- Hàng 3: Khối Lượng Xếp Ca & Kế Hoạch / Định Mức Thời Gian -->
                  <div class="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono flex-wrap gap-1">
                    <div class="flex items-center gap-1">
                      <span>Xếp ca:</span>
                      <b class="text-blue-800 dark:text-sky-300 font-bold font-mono">${cardPcs} sợi • ${cardMeters.toLocaleString('vi-VN')}m</b>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700" title="${escapeHtml(woExec.swhSource)}">⏱️ ${durText}</span>
                      <span class="text-[11px] text-slate-500 dark:text-slate-400 font-semibold" title="Kế hoạch toàn bộ đơn WO: ${totalWoQty} sợi • ${singleLen}m/sợi">(KH: ${totalWoQty}s • ${singleLen}m/s)</span>
                    </div>
                  </div>

                  <!-- HÀNG 4: TIẾN ĐỘ GOOGLE SHEET (TỰ ĐỘNG CẬP NHẬT, KHÔNG CẦN GHI NHẬN THỦ CÔNG) -->
                  <div class="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
                    <div class="flex items-center justify-between gap-1 flex-wrap">
                      ${statusBadgeHtml}
                      <span class="text-xs font-mono font-bold ${totalCutQty >= totalWoQty ? 'text-emerald-700 dark:text-emerald-400' : (totalCutQty > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500')}">
                        ${totalPercent}%
                      </span>
                    </div>

                    <!-- Thanh Tiến Độ Tự Động Từ Sheet -->
                    <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200/40 dark:border-slate-700/40">
                      <div class="${progressBarColor} h-2 rounded-full transition-all duration-300" style="width: ${totalPercent}%"></div>
                    </div>

                    <div class="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono pt-0.5">
                      <span>Tiến độ đồng bộ từ Google Sheet</span>
                      ${refWo?.lastCutDate ? `<span>Cắt lúc: ${escapeHtml(refWo.lastCutDate)}</span>` : ''}
                    </div>
                  </div>

                  ${item.note && !isRollover ? `<div class="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-800 truncate">${escapeHtml(item.note)}</div>` : ''}
                </div>
              `;
            }).join('');

            const shiftCollapseKey = `${machine.id}_${selectedDayObj.fullDateStr}_${sd.name}`;
            const shiftWoCount = sd.items.length;
            // Mặc định thu gọn theo thứ tự chạy (#1 #2 #3) cho cả Operator & Admin khi ca có lệnh
            const isShiftCollapsed = shiftWoCount > 0 && !(AppState.collapsedShifts && AppState.collapsedShifts[shiftCollapseKey] === false);

            // Danh sách thu gọn theo thứ tự chạy (#1, #2, #3...) cho Operator khi click thu gọn ca
            const compactCatColors = {
              F1: 'bg-blue-100 text-blue-800 dark:bg-blue-950/90 dark:text-blue-300 border border-blue-200 dark:border-blue-800',
              F2: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
              F3: 'bg-purple-100 text-purple-800 dark:bg-purple-950/90 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
            };
            const compactPending = [];
            const compactDone = [];
            sd.items.forEach(it => {
              const refWo = resolveScheduleRefWo(it, AppState.wos || []);
              const singleLen = Number(refWo?.length) || (it.meters && it.pcs ? Math.round((Number(it.meters) / Number(it.pcs)) * 10) / 10 : 10);
              const pcs = (it.pcs !== undefined && it.pcs !== null && Number(it.pcs) > 0) ? Number(it.pcs) : Math.max(1, Math.round(Number(it.meters) / singleLen)) || 1;
              const meters = Number(it.meters) || Math.round(pcs * singleLen * 10) / 10;
              const srcObj = refWo || { line: it.line || '' };
              const cat = getWoLineRemark(srcObj) || getWoLineCategory(srcObj);
              const rawLine = srcObj.line || cat;
              const entry = { it, refWo, pcs, meters, cat, rawLine };
              if (refWo && refWo.status === 'done') compactDone.push(entry);
              else compactPending.push(entry);
            });

            let compactQueueHtml = '';
            if (shiftWoCount === 0) {
              compactQueueHtml = `<div class="text-[11px] text-slate-400 dark:text-slate-500 text-center py-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">Chưa có lệnh cắt trong ${sd.name}</div>`;
            } else {
              const pendingRowsHtml = compactPending.map((e, qIdx) => {
                const orderNum = qIdx + 1;
                const lineCls = getWoLineBadgeClass(e.cat);
                const lineTag = e.cat ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${lineCls}" title="${escapeHtml(e.rawLine)}">${escapeHtml(e.cat)}</span>` : '';
                const cutQty = e.refWo ? (Number(e.refWo.cutQty) || 0) : 0;
                const totalQty = e.refWo ? (Number(e.refWo.qty) || e.pcs) : e.pcs;
                const isPartial = e.refWo && (e.refWo.status === 'partial' || cutQty > 0);
                const partialBadge = isPartial ? `<span class="text-[10px] font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap">⏳ ${cutQty}/${totalQty}s</span>` : '';
                const cableText = escapeHtml(e.it.cableCode || e.refWo?.cableCode || '---');
                const metersText = Number(e.meters || 0).toLocaleString('vi-VN');

                if (orderNum === 1) {
                  return `
                    <div class="p-3 rounded-2xl border-2 border-amber-400/90 dark:border-amber-500/80 bg-amber-50/70 dark:bg-amber-950/25 shadow-xs space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2 flex-wrap min-w-0">
                          <span class="px-2 py-0.5 rounded-lg bg-amber-500 text-white dark:text-slate-950 font-mono font-black text-[11px] shadow-2xs">#1</span>
                          <span class="font-mono font-black text-sm text-slate-900 dark:text-white">WO ${escapeHtml(e.it.woNumber)}</span>
                          ${lineTag}
                        </div>
                        ${partialBadge}
                      </div>
                      <div class="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                        <span class="font-mono font-bold text-blue-700 dark:text-sky-300 bg-white/80 dark:bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-slate-700">${cableText}</span>
                        <span class="font-mono font-extrabold text-slate-800 dark:text-slate-100">${e.pcs} sợi • ${metersText}m</span>
                      </div>
                      ${e.it.note ? `<div class="text-[10.5px] text-amber-900 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/50 px-2 py-1 rounded-lg border border-amber-200/80 dark:border-amber-800/70 truncate">📌 ${escapeHtml(e.it.note)}</div>` : ''}
                    </div>
                  `;
                }

                return `
                  <div class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-xs">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="w-6 h-6 shrink-0 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono font-black text-[10.5px] flex items-center justify-center">#${orderNum}</span>
                      <span class="font-mono font-extrabold text-slate-800 dark:text-slate-100 shrink-0">${escapeHtml(e.it.woNumber)}</span>
                      ${lineTag}
                      <span class="font-mono text-[11px] text-blue-700 dark:text-sky-300 font-semibold truncate">${cableText}</span>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      ${partialBadge}
                      <span>${e.pcs}s • ${metersText}m</span>
                    </div>
                  </div>
                `;
              }).join('');

              const doneRowsHtml = compactDone.length > 0 ? `
                <div class="pt-1 space-y-1.5">
                  <div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    <span>Đã cắt đủ (${compactDone.length})</span>
                    <span class="flex-1 h-px bg-slate-200 dark:bg-slate-800"></span>
                  </div>
                  ${compactDone.map(e => {
                    const cutQty = e.refWo ? (Number(e.refWo.cutQty) || e.pcs) : e.pcs;
                    const totalQty = e.refWo ? (Number(e.refWo.qty) || e.pcs) : e.pcs;
                    return `
                      <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 text-[11px] opacity-70">
                        <div class="flex items-center gap-2 min-w-0">
                          <span class="w-5 h-5 shrink-0 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] flex items-center justify-center">✓</span>
                          <span class="font-mono font-bold line-through text-slate-500 dark:text-slate-400 shrink-0">${escapeHtml(e.it.woNumber)}</span>
                          <span class="font-mono text-[10.5px] text-slate-400 dark:text-slate-500 truncate">${escapeHtml(e.it.cableCode || e.refWo?.cableCode || '')}</span>
                        </div>
                        <span class="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">${cutQty}/${totalQty}s ✓</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : '';

              compactQueueHtml = `<div class="space-y-2">${pendingRowsHtml}${doneRowsHtml}</div>`;
            }

            const shortTimeRange = sd.timeRange.replace(/:00/g, 'h').replace(' - ', '-');
            shiftColumnsHtml += `
              <div class="shift-card-box rounded-2xl sm:rounded-3xl border-2 ${sd.cardBoxBorder} shadow-sm transition-all flex flex-col">
                <!-- SHIFT HEADER (luôn hiện, bấm để thu gọn theo thứ tự chạy #1 #2 #3 hoặc mở rộng) -->
                <div class="flex items-center justify-between flex-wrap gap-x-2 gap-y-1.5 p-3 sm:p-4 pb-2.5 sm:pb-3 cursor-pointer select-none shrink-0"
                     onclick="toggleShiftCollapse('${shiftCollapseKey}', this)"
                     title="${isShiftCollapsed ? 'Bấm để mở rộng chi tiết ca' : 'Bấm để thu gọn theo thứ tự chạy (#1 #2 #3)'}">
                  <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span class="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl font-black text-xs border ${sd.badgeBg} shrink-0">${sd.name}</span>
                    <span class="text-[11px] sm:text-xs font-mono text-slate-500 dark:text-slate-400 font-bold whitespace-nowrap"><span class="xl:hidden">${shortTimeRange}</span><span class="hidden xl:inline">${sd.timeRange}</span></span>
                    ${shiftWoCount > 0 ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 whitespace-nowrap">${compactPending.length > 0 ? `${compactPending.length} chờ` : `${shiftWoCount} WO`}${compactDone.length > 0 ? ` · ${compactDone.length} xong` : ''}</span>` : ''}
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0 ml-auto">
                    ${sBadge}
                    <button type="button" onclick="event.stopPropagation(); openAddScheduleModal('${machine.id}', ${selectedDayObj.index}, '${sd.name}', '${selectedDayObj.fullDateStr}')"
                            class="admin-only w-7 h-7 sm:w-6 sm:h-6 rounded-lg border ${sd.btnBorder} text-xs font-black flex items-center justify-center cursor-pointer transition-all hover:scale-105"
                            title="Thêm lệnh cắt vào ${sd.name}">+</button>
                    <span class="shift-collapse-arrow text-slate-400 dark:text-slate-500 text-sm font-bold transition-transform ${isShiftCollapsed ? '' : 'rotate-180'}" style="display:inline-block">${shiftWoCount > 0 ? '⌄' : ''}</span>
                  </div>
                </div>

                <!-- CHẾ ĐỘ THU GỌN THEO THỨ TỰ CHẠY (#1 #2 #3) CHO OPERATOR -->
                <div class="shift-compact-queue px-3 sm:px-4 pb-3 sm:pb-4 cursor-pointer"
                     onclick="toggleShiftCollapse('${shiftCollapseKey}', this.previousElementSibling)"
                     title="Bấm để mở rộng chi tiết các lệnh trong ${sd.name}"
                     style="${isShiftCollapsed ? '' : 'display:none'}">
                  ${compactQueueHtml}
                </div>

                <!-- NỘI DUNG CA (ẩn khi thu nhỏ, giãn hết chiều cao cột để vùng thả full-height) -->
                <div class="shift-body flex-1 flex flex-col gap-3 px-3 sm:px-4 pb-3 sm:pb-4" style="${isShiftCollapsed ? 'display:none' : ''}">
                  <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden shrink-0">
                    <div class="${sBar} h-1.5 rounded-full transition-all duration-300" style="width: ${Math.min(sPercent, 100)}%"></div>
                  </div>

                  <div class="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700/60 shrink-0">
                    <span class="text-slate-600 dark:text-slate-400 font-semibold">Tổng sản lượng ca:</span>
                    <span class="font-mono font-bold text-slate-800 dark:text-slate-200">${sQty} sợi • ${sMeters.toLocaleString('vi-VN')}m</span>
                  </div>

                  <!-- DROP ZONE CHỨA CÁC THẺ WO (Full-height flex-1 để kéo ngang từ bất kỳ độ cao nào cũng thả được ngay) -->
                  <div class="flex-1 flex flex-col gap-3 min-h-[120px] sortable-shift-list drop-zone zone-shift${idx+1} rounded-2xl transition-all duration-150"
                       data-machine-id="${machine.id}"
                       data-day-index="${selectedDayObj.index}"
                       data-shift="${sd.name}"
                       data-target-date="${selectedDayObj.fullDateStr}">
                    ${cardsHtml || `<div class="empty-shift-placeholder py-8 px-3 text-center text-xs text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl pointer-events-none select-none">Chưa có lệnh cắt trong ${sd.name}. Kéo WO vào bất kỳ chỗ trống nào của cột này hoặc bấm nút bên dưới!</div>`}
                  </div>

                  <!-- Nút Thêm Lệnh ghim nổi (sticky bottom-4): dù ở đầu, giữa hay cuối cột dài vẫn luôn hiện ngay trước mắt -->
                  <button type="button" onclick="openAddScheduleModal('${machine.id}', ${selectedDayObj.index}, '${sd.name}', '${selectedDayObj.fullDateStr}')" 
                          class="admin-only sticky bottom-4 z-10 shrink-0 w-full py-2.5 border-2 border-dashed ${sd.btnBorder} bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md">
                    <span>+ Thêm Lệnh Cắt Vào ${sd.name}</span>
                  </button>
                </div>
              </div>
            `;
          });

          const dayHighlightBadge = selectedDayObj.isToday
            ? `<span class="inline-flex px-2.5 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-black items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>${selectedDayObj.name}, ${selectedDayObj.dateStr} (HÔM NAY)</span>`
            : `<span class="inline-flex px-2.5 py-1 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-blue-300 border border-blue-300 dark:border-blue-700 text-xs font-black items-center gap-1">📅 ${selectedDayObj.name}, ${selectedDayObj.dateStr}</span>`;

          const isCollapsed = !!(AppState.collapsedMachines && AppState.collapsedMachines[machine.id]);

          // Dữ liệu tóm tắt 3 ca cho trạng thái thu nhỏ
          const s1Items = dayItems.filter(s => (s.shift || 'Ca 1') === 'Ca 1');
          const s2Items = dayItems.filter(s => s.shift === 'Ca 2');
          const s3Items = dayItems.filter(s => s.shift === 'Ca 3');

          let s1M = 0, s1Q = 0; s1Items.forEach(it => { const p = it.pcs || 1; const r = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, machine.id, p); s1M += r.totalMinutes; s1Q += p; });
          let s2M = 0, s2Q = 0; s2Items.forEach(it => { const p = it.pcs || 1; const r = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, machine.id, p); s2M += r.totalMinutes; s2Q += p; });
          let s3M = 0, s3Q = 0; s3Items.forEach(it => { const p = it.pcs || 1; const r = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, machine.id, p); s3M += r.totalMinutes; s3Q += p; });

          const collapseBtnHtml = `
            <button type="button" onclick="toggleMachineCollapse('${machine.id}', event)"
                    class="btn-toggle-machine-collapse flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${isCollapsed ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25 ring-2 ring-blue-400/30' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}"
                    title="${isCollapsed ? 'Bấm để mở rộng xem chi tiết WO các ca' : 'Bấm để thu nhỏ máy này, cuộn nhanh qua máy khác'}">
              <span>${isCollapsed ? '▶️ Mở rộng' : '🔽 Thu nhỏ'}</span>
              <span class="text-[10px] font-mono opacity-80">(${dayItems.length} WO)</span>
            </button>
          `;

          todayHtml += `
            <div id="machine-card-${machine.id}" class="bg-slate-100/70 dark:bg-slate-950/80 rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800/90 p-2.5 sm:p-5 space-y-3 sm:space-y-4 shadow-2xs transition-all">
              <!-- HEADER MÁY CẮT & THÔNG TIN TẢI NGÀY -->
              <div class="bg-white dark:bg-slate-900 rounded-2xl border ${isCollapsed ? 'border-blue-300 dark:border-blue-900/60 shadow-md' : 'border-slate-200 dark:border-slate-800 shadow-xs'} p-3 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 sm:gap-4 cursor-pointer hover:border-blue-400 dark:hover:border-sky-500 transition-colors group"
                   onclick="handleMachineHeaderClick(event, '${machine.id}')"
                   title="Bấm vào tiêu đề để ${isCollapsed ? 'mở rộng' : 'thu nhỏ'} máy này">
                <div class="space-y-1.5 min-w-0 w-full md:w-auto">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-black text-slate-900 dark:text-white text-sm sm:text-base md:text-lg group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors flex items-center gap-1.5 sm:gap-2">
                      <span class="text-xs text-blue-600 dark:text-sky-400 font-bold">${isCollapsed ? '▶' : '▼'}</span>
                      <span>${escapeHtml(machine.name)}</span>
                    </span>
                    <span class="inline-block px-2 py-0.5 rounded-lg ${isRunning ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800' : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'} text-[10.5px] sm:text-[11px] font-bold">
                      ${isRunning ? '● Hoạt động' : '▲ Bảo trì'}
                    </span>
                    ${allowedTags}
                  </div>
                  <div class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span class="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 font-bold border border-slate-200/50 dark:border-slate-700/50">C1:${s1}h · C2:${s2}h · C3:${s3}h</span>
                    <span>• Tổng: <b class="text-blue-700 dark:text-sky-400 font-bold">${shiftHours}h</b></span>
                    <span>• HS: <b class="text-emerald-700 dark:text-emerald-400 font-bold">${efficiency}%</b></span>
                    ${machine.note ? `<span class="hidden sm:inline">• ${escapeHtml(machine.note)}</span>` : ''}
                  </div>
                </div>

                <div class="flex items-center gap-2 sm:gap-3 self-stretch md:self-auto justify-between md:justify-end flex-wrap pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800/80">
                  <div class="text-left md:text-right">
                    ${dayHighlightBadge}
                    <div class="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-mono mt-1 font-bold">
                      Tải ngày: <span class="${dayHours > shiftHours ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}">${dayHours.toFixed(1)}h/${shiftHours}h (${capPercent}%)</span> • ${dayQty}s
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    ${collapseBtnHtml}
                    <div class="admin-only flex items-center gap-0.5 shrink-0 border-l pl-2 sm:pl-3 border-slate-200 dark:border-slate-800">
                      <button type="button" onclick="openEditMachineModal('${machine.id}')" class="p-1.5 sm:p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Sửa máy & cấu hình ca">✏️</button>
                      <button type="button" onclick="deleteMachine('${machine.id}')" class="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Xóa máy">🗑️</button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- DẢI TÓM TẮT KHI THU NHỎ (CHO PHÉP SKIP QUA MÁY NHANH CHÓNG) -->
              ${isCollapsed ? `
                <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center justify-between flex-wrap gap-3 text-xs font-mono">
                  <div class="flex items-center gap-2 sm:gap-4 flex-wrap">
                    <span class="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold flex items-center gap-1.5">
                      <span>Ca 1:</span><b>${s1Items.length} WO</b><span>(${s1Q}s • ${(s1M/60).toFixed(1)}h)</span>
                    </span>
                    <span class="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold flex items-center gap-1.5">
                      <span>Ca 2:</span><b>${s2Items.length} WO</b><span>(${s2Q}s • ${(s2M/60).toFixed(1)}h)</span>
                    </span>
                    <span class="px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-bold flex items-center gap-1.5">
                      <span>Ca 3:</span><b>${s3Items.length} WO</b><span>(${s3Q}s • ${(s3M/60).toFixed(1)}h)</span>
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-[11px] text-slate-500 dark:text-slate-400 font-sans italic">Đang thu nhỏ để lướt nhanh qua máy khác</span>
                    <button type="button" onclick="toggleMachineCollapse('${machine.id}', event)" class="px-2.5 py-1 rounded-lg text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300 hover:underline cursor-pointer">
                      Mở rộng ▾
                    </button>
                  </div>
                </div>
              ` : `
                <!-- 3 CỘT DÀN NGANG CHO CA 1, CA 2, CA 3 KHI MỞ RỘNG -->
                <div id="machine-body-${machine.id}" class="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-6">
                  ${shiftColumnsHtml}
                </div>
              `}
            </div>
          `;
        });

        if (todayContainer) {
          todayContainer.innerHTML = quickNavToolbarHtml + todayHtml;
        }
      }

      // =========================================================================
      // VIEW 2: LƯỚI CẢ TUẦN (GRID 6 NGÀY)
      // =========================================================================
      if (!isTodayView) {
        if (todayContainer) todayContainer.classList.add('hidden');
        if (weekContainer) weekContainer.classList.remove('hidden');

        // Render Toolbar điều hướng máy & Thu nhỏ/Mở rộng cho Cả tuần
        const weekToolbarEl = document.getElementById('scheduleWeekToolbar');
        if (weekToolbarEl) {
          const weekJumpPillsHtml = (AppState.machines || []).map(m => {
            const mWeekItems = (AppState.schedule || []).filter(s => {
              if (s.machineId !== m.id) return false;
              if (s.date) return weekInfo.days.some(d => d.fullDateStr === s.date);
              return (weekInfo.offsetWeeks === 0);
            });
            const isCol = !!(AppState.collapsedMachines && AppState.collapsedMachines[m.id]);
            return `
              <button type="button" onclick="scrollToMachine('${m.id}')"
                      class="px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${isCol ? 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400' : 'bg-white hover:bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 shadow-2xs'}">
                <span>${escapeHtml(m.name)}</span>
                <span class="text-[10px] font-mono px-1.5 py-0.2 rounded ${mWeekItems.length > 0 ? (isCol ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300' : 'bg-blue-100 dark:bg-sky-950 text-blue-800 dark:text-sky-200 font-bold') : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}">${mWeekItems.length} WO tuần</span>
                <span class="text-[9px] text-slate-400">${isCol ? '▶' : '▼'}</span>
              </button>
            `;
          }).join('');

          weekToolbarEl.innerHTML = `
            <div class="bg-white dark:bg-slate-900 p-2.5 sm:p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap sm:flex-wrap no-scrollbar min-w-0">
                <span class="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <span>⚡</span><span class="hidden sm:inline">Nhảy nhanh tới máy (Cả tuần):</span><span class="sm:hidden">Máy:</span>
                </span>
                <div class="flex items-center gap-1.5 flex-nowrap sm:flex-wrap">
                  ${weekJumpPillsHtml}
                </div>
              </div>
              <div class="flex items-center gap-1.5 sm:ml-auto flex-wrap shrink-0">
                <button type="button" onclick="toggleWeekSlimPastDays()" class="px-2.5 py-1.5 text-xs font-bold rounded-xl ${AppState.weekSlimPastDays !== false ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/80' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'} cursor-pointer shadow-2xs transition-all flex items-center gap-1 whitespace-nowrap" title="Tự thu hẹp các ngày đã qua không có WO để thấy đủ các ngày còn lại">
                  <span>${AppState.weekSlimPastDays !== false ? '✓' : '○'}</span><span>Thu hẹp ngày qua trống</span>
                </button>
                <button type="button" onclick="toggleAllMachinesCollapse(true)" class="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs transition-all flex items-center gap-1 whitespace-nowrap" title="Thu nhỏ tất cả máy cắt để lướt qua nhanh">
                  <span>▲</span><span class="sm:hidden">Thu gọn</span><span class="hidden sm:inline">Thu nhỏ tất cả</span>
                </button>
                <button type="button" onclick="toggleAllMachinesCollapse(false)" class="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer shadow-2xs transition-all flex items-center gap-1 whitespace-nowrap" title="Mở rộng tất cả máy cắt">
                  <span>▼</span><span class="sm:hidden">Mở hết</span><span class="hidden sm:inline">Mở rộng tất cả</span>
                </button>
              </div>
            </div>
          `;
        }

        const tbody = document.getElementById('scheduleGridBody');
        const headRow = document.getElementById('scheduleGridHeadRow');
        if (!tbody) return;
        tbody.innerHTML = '';

        // Xác định những ngày đã qua hoàn toàn trống trên mọi máy để tự thu hẹp cột
        const slimPastEnabled = AppState.weekSlimPastDays !== false;
        const slimPastDaySet = new Set();
        if (slimPastEnabled) {
          weekInfo.days.forEach(d => {
            if (!d.isPast) return;
            const hasAny = (AppState.schedule || []).some(s => {
              if (s.date) return s.date === d.fullDateStr;
              return (weekInfo.offsetWeeks === 0 && Number(s.dayIndex) === d.index);
            });
            if (!hasAny) slimPastDaySet.add(d.fullDateStr);
          });
        }

        if (headRow) {
          let headHtml = `<th class="sticky left-0 z-20 p-2 sm:p-3 min-w-[124px] max-w-[138px] sm:min-w-[180px] sm:max-w-[210px] border-r-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-[2px_0_8px_rgba(0,0,0,0.05)] dark:shadow-[2px_0_10px_rgba(0,0,0,0.35)]">
            <div class="font-extrabold text-[11px] sm:text-xs">Máy &amp; Công Suất</div>
            <div class="text-[9.5px] font-medium text-slate-400 dark:text-slate-500 mt-0.5 hidden sm:block">🔒 Ghim cố định</div>
          </th>`;
          weekInfo.days.forEach(d => {
            const isSlimPast = slimPastDaySet.has(d.fullDateStr);
            if (isSlimPast) {
              headHtml += `
                <th onclick="jumpWeekDayTo3Shifts(${d.index})" title="Bấm để xem chi tiết 3 Ca của ${d.name} (${d.dateStr})"
                    class="p-2 border-r border-slate-200 dark:border-slate-800 w-[78px] min-w-[78px] max-w-[78px] bg-slate-100/70 dark:bg-slate-900/70 text-center opacity-70 hover:opacity-100 cursor-pointer transition-opacity">
                  <div class="font-bold text-[11px] text-slate-500 dark:text-slate-400">${d.name}</div>
                  <div class="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">${d.dateStr}</div>
                  <div class="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Trống</div>
                </th>
              `;
            } else if (d.isToday) {
              headHtml += `
                <th onclick="jumpWeekDayTo3Shifts(${d.index})" title="Bấm để mở chi tiết 3 Ca ngày Hôm nay"
                    class="p-2.5 border-r border-slate-200 dark:border-slate-800 min-w-[225px] bg-emerald-50/80 dark:bg-emerald-950/60 border-b-2 border-b-emerald-500 text-emerald-950 dark:text-emerald-100 cursor-pointer hover:bg-emerald-100/70 dark:hover:bg-emerald-950/80 transition-colors">
                  <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-1.5">
                      <span class="font-extrabold text-xs sm:text-sm text-emerald-900 dark:text-emerald-300">${d.name}</span>
                      <span class="text-[11px] font-bold font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700">${d.dateStr}</span>
                    </div>
                    <span class="text-[9px] font-extrabold bg-emerald-600 text-white px-2 py-0.5 rounded-full shadow-2xs flex items-center gap-1 shrink-0">
                      <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>HÔM NAY
                    </span>
                  </div>
                </th>
              `;
            } else if (d.isPast) {
              headHtml += `
                <th onclick="jumpWeekDayTo3Shifts(${d.index})" title="Bấm để mở chi tiết 3 Ca của ${d.name} (${d.dateStr})"
                    class="p-2.5 border-r border-slate-200 dark:border-slate-800 min-w-[215px] bg-slate-100/70 dark:bg-slate-900/60 opacity-85 hover:opacity-100 cursor-pointer transition-opacity">
                  <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-xs text-slate-700 dark:text-slate-300">${d.name}</span>
                      <span class="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">${d.dateStr}</span>
                    </div>
                    <span class="text-[9px] text-slate-400 font-medium bg-slate-200/60 dark:bg-slate-800 px-1.5 py-0.5 rounded">Đã qua</span>
                  </div>
                </th>
              `;
            } else {
              headHtml += `
                <th onclick="jumpWeekDayTo3Shifts(${d.index})" title="Bấm để mở chi tiết 3 Ca của ${d.name} (${d.dateStr})"
                    class="p-2.5 border-r border-slate-200 dark:border-slate-800 min-w-[215px] bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors">
                  <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-xs text-slate-800 dark:text-slate-200">${d.name}</span>
                      <span class="text-[11px] font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">${d.dateStr}</span>
                    </div>
                    ${d.relLabel ? `<span class="text-[9px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800">${d.relLabel}</span>` : ''}
                  </div>
                </th>
              `;
            }
          });
          headRow.innerHTML = headHtml;
        }

        if (!AppState.machines || AppState.machines.length === 0) {
          tbody.innerHTML = `<tr><td colspan='7' class='p-8 text-center text-slate-400'>Chưa có máy cắt nào.</td></tr>`;
          return;
        }

        AppState.machines.forEach(machine => {
          const isCollapsed = !!(AppState.collapsedMachines && AppState.collapsedMachines[machine.id]);
          const tr = document.createElement('tr');
          tr.id = 'machine-row-' + machine.id;
          tr.className = isCollapsed
            ? 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors bg-slate-50/20 dark:bg-slate-900/30'
            : 'hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors';

          const s1 = (machine.shifts && machine.shifts.shift1 !== undefined) ? parseFloat(machine.shifts.shift1) : 8.0;
          const s2 = (machine.shifts && machine.shifts.shift2 !== undefined) ? parseFloat(machine.shifts.shift2) : 8.0;
          const s3 = (machine.shifts && machine.shifts.shift3 !== undefined) ? parseFloat(machine.shifts.shift3) : 8.0;
          const shiftHours = (s1 + s2 + s3) > 0 ? (s1 + s2 + s3) : (parseFloat(machine.shiftHours) || 24.0);
          const efficiency = parseFloat(machine.efficiency) || 100;
          const isRunning = machine.status !== 'maintenance';

          const allowedTags = (!machine.allowedCables || machine.allowedCables.includes('ALL'))
            ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Đa mã cáp</span>`
            : machine.allowedCables.map(c => `<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200">${escapeHtml(c)}</span>`).join('');

          // Tổng số WO cả tuần trên máy này
          const mWeekItems = (AppState.schedule || []).filter(s => {
            if (s.machineId !== machine.id) return false;
            if (s.date) return weekInfo.days.some(d => d.fullDateStr === s.date);
            return (weekInfo.offsetWeeks === 0);
          });

          let machineHeader = '';
          if (isCollapsed) {
            machineHeader = `
              <td class="sticky left-0 z-10 p-2 sm:p-2.5 border-r-2 border-slate-200 dark:border-slate-800 align-middle bg-white dark:bg-slate-900 transition-colors min-w-[124px] max-w-[138px] sm:min-w-[180px] sm:max-w-[210px] shadow-[2px_0_8px_rgba(0,0,0,0.04)] dark:shadow-[2px_0_10px_rgba(0,0,0,0.3)]">
                <div class="flex items-center justify-between gap-1.5">
                  <div class="cursor-pointer group min-w-0 flex-1" onclick="handleMachineHeaderClick(event, '${machine.id}')" title="Bấm để mở rộng máy này">
                    <div class="flex items-center gap-1.5">
                      <span class="text-[11px] text-blue-600 dark:text-sky-400 font-bold shrink-0">▶</span>
                      <span class="font-black text-slate-900 dark:text-slate-100 text-xs truncate group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors" title="${escapeHtml(machine.name)}">${escapeHtml(machine.name)}</span>
                    </div>
                    <div class="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                      <span>${shiftHours}h/n</span>
                      <span>•</span>
                      <span class="${mWeekItems.length > 0 ? 'text-blue-600 dark:text-sky-400 font-bold' : ''}">${mWeekItems.length} WO</span>
                    </div>
                  </div>
                  <button type="button" onclick="toggleMachineCollapse('${machine.id}', event)"
                          class="px-1.5 py-1 rounded-lg text-[10px] font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 cursor-pointer shrink-0"
                          title="Mở rộng">▶</button>
                </div>
              </td>
            `;
          } else {
            machineHeader = `
              <td class="sticky left-0 z-10 p-2 sm:p-3 border-r-2 border-slate-200 dark:border-slate-800 align-top bg-white dark:bg-slate-900 min-w-[124px] max-w-[138px] sm:min-w-[180px] sm:max-w-[210px] shadow-[2px_0_8px_rgba(0,0,0,0.04)] dark:shadow-[2px_0_10px_rgba(0,0,0,0.3)]">
                <div class="space-y-2">
                  <div class="cursor-pointer group" onclick="handleMachineHeaderClick(event, '${machine.id}')" title="Bấm để thu nhỏ máy này">
                    <div class="flex items-center justify-between gap-1">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-500' : 'bg-rose-500'} shrink-0"></span>
                        <div class="font-black text-slate-800 dark:text-slate-100 text-xs truncate group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors" title="${escapeHtml(machine.name)}">${escapeHtml(machine.name)}</div>
                      </div>
                      <div class="admin-only flex items-center gap-0.5 shrink-0">
                        <button type="button" onclick="event.stopPropagation(); openEditMachineModal('${machine.id}')" class="p-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded cursor-pointer text-[11px]" title="Sửa máy">✏️</button>
                        <button type="button" onclick="event.stopPropagation(); deleteMachine('${machine.id}')" class="p-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded cursor-pointer text-[11px]" title="Xóa máy">🗑️</button>
                      </div>
                    </div>
                  </div>
                  <div class="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 text-[10px] space-y-1 text-slate-600 dark:text-slate-400">
                    <div class="flex justify-between"><span>Công suất:</span><b class="font-mono text-slate-800 dark:text-slate-200">${shiftHours}h/ngày</b></div>
                    <div class="flex justify-between"><span>Hiệu suất:</span><b class="font-mono text-emerald-600 dark:text-emerald-400">${efficiency}%</b></div>
                    <div class="flex justify-between"><span>Tuần này:</span><b class="font-mono text-blue-600 dark:text-sky-400">${mWeekItems.length} WO</b></div>
                  </div>
                  <div class="flex flex-wrap gap-1">${allowedTags}</div>
                  <button type="button" onclick="toggleMachineCollapse('${machine.id}', event)"
                          class="w-full py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer transition-all"
                          title="Thu nhỏ máy này">
                    ▾ Thu nhỏ máy
                  </button>
                </div>
              </td>
            `;
          }

          let daysHtml = '';
          weekInfo.days.forEach(dayObj => {
            const d = dayObj.index;
            const cellItems = AppState.schedule.filter(s => {
              if (s.machineId !== machine.id) return false;
              if (s.date) return s.date === dayObj.fullDateStr;
              return (weekInfo.offsetWeeks === 0 && Number(s.dayIndex) === d);
            });

            let cellMinutes = 0;
            let cellMeters = 0;
            let cellQty = 0;

            cellItems.forEach(item => {
              const itemPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : null;
              const res = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, machine.id, itemPcs);
              cellMinutes += res.totalMinutes;
              cellMeters += (Number(item.meters) || res.meters || 0);
              cellQty += (itemPcs || res.qty || 1);
            });

            const cellHours = (cellMinutes / 60);
            const capPercent = shiftHours > 0 ? Math.round((cellHours / shiftHours) * 100) : 0;

            let capBadge = '';
            let barColor = 'bg-blue-600';
            if (cellHours > shiftHours) {
              const overtime = (cellHours - shiftHours).toFixed(1);
              capBadge = `<span class="text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/70 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800">⚠️ ${cellHours.toFixed(1)}h / ${shiftHours}h (+${overtime}h)</span>`;
              barColor = 'bg-rose-500';
            } else if (cellHours > 0) {
              capBadge = `<span class="text-[9px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">${cellHours.toFixed(1)}h / ${shiftHours}h (${capPercent}%)</span>`;
              barColor = 'bg-emerald-500';
            } else {
              capBadge = `<span class="text-[9px] text-slate-400 dark:text-slate-500 font-mono">0h / ${shiftHours}h</span>`;
              barColor = 'bg-slate-200 dark:bg-slate-800';
            }

            const cellBg = dayObj.isToday ? 'bg-emerald-50/15 dark:bg-emerald-950/20 ring-1 ring-inset ring-emerald-400/25 dark:ring-emerald-500/30' : (dayObj.isPast ? 'bg-slate-50/50 dark:bg-slate-900/40' : 'bg-white dark:bg-slate-900');

            if (slimPastDaySet.has(dayObj.fullDateStr)) {
              daysHtml += `
                <td class="p-2 border-r border-slate-200 dark:border-slate-800 align-middle text-center w-[78px] min-w-[78px] max-w-[78px] bg-slate-50/60 dark:bg-slate-950/50 text-slate-400 dark:text-slate-600">
                  <div class="text-xs opacity-40">—</div>
                  <div class="text-[10px] font-mono">0 WO</div>
                </td>
              `;
              return;
            }

            if (isCollapsed) {
              const s1Items = cellItems.filter(s => (s.shift || 'Ca 1') === 'Ca 1');
              const s2Items = cellItems.filter(s => s.shift === 'Ca 2');
              const s3Items = cellItems.filter(s => s.shift === 'Ca 3');

              daysHtml += `
                <td class="p-2 border-r border-slate-200 dark:border-slate-800 align-middle transition-colors ${cellBg} min-w-[205px]">
                  <div class="flex items-center justify-end pb-1 border-b ${dayObj.isToday ? 'border-emerald-200 dark:border-emerald-800' : 'border-slate-100 dark:border-slate-800'}">
                    ${capBadge}
                  </div>
                  <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1 my-1 overflow-hidden">
                    <div class="${barColor} h-1 rounded-full transition-all duration-300" style="width: ${Math.min(capPercent, 100)}%"></div>
                  </div>
                  ${cellItems.length === 0 ? `
                    <div class="text-[10px] text-slate-400 dark:text-slate-500 italic py-0.5 text-center">0 WO</div>
                  ` : `
                    <div class="flex items-center gap-1 text-[10px] font-mono py-0.5">
                      <span class="px-1.5 py-0.2 rounded ${s1Items.length > 0 ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}" title="Ca 1: ${s1Items.length} WO">C1: ${s1Items.length}</span>
                      <span class="px-1.5 py-0.2 rounded ${s2Items.length > 0 ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-900 dark:text-blue-300 font-bold border border-blue-300 dark:border-blue-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}" title="Ca 2: ${s2Items.length} WO">C2: ${s2Items.length}</span>
                      <span class="px-1.5 py-0.2 rounded ${s3Items.length > 0 ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-900 dark:text-purple-300 font-bold border border-purple-300 dark:border-purple-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}" title="Ca 3: ${s3Items.length} WO">C3: ${s3Items.length}</span>
                      <span class="ml-auto text-[9px] font-bold text-slate-600 dark:text-slate-400 shrink-0">(${cellQty}s)</span>
                    </div>
                  `}
                </td>
              `;
            } else {
              const shiftDefs = [
                { name: 'Ca 1', timeRange: '06h - 14h', cap: s1, badgeBg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60', boxBorder: 'border-amber-300/80 dark:border-amber-500/40 bg-white dark:bg-slate-900/90', btnBorder: 'border-amber-300 dark:border-amber-700/60 hover:border-amber-500 dark:hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300', items: cellItems.filter(s => (s.shift || 'Ca 1') === 'Ca 1') },
                { name: 'Ca 2', timeRange: '14h - 22h', cap: s2, badgeBg: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60', boxBorder: 'border-blue-300/80 dark:border-blue-500/40 bg-white dark:bg-slate-900/90', btnBorder: 'border-blue-300 dark:border-blue-700/60 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-800 dark:text-blue-300', items: cellItems.filter(s => s.shift === 'Ca 2') },
                { name: 'Ca 3', timeRange: '22h - 06h', cap: s3, badgeBg: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700/60', boxBorder: 'border-purple-300/80 dark:border-purple-500/40 bg-white dark:bg-slate-900/90', btnBorder: 'border-purple-300 dark:border-purple-700/60 hover:border-purple-500 dark:hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-800 dark:text-purple-300', items: cellItems.filter(s => s.shift === 'Ca 3') }
              ];

              let shiftBoxesHtml = '';
              shiftDefs.forEach(sd => {
                let sMinutes = 0;
                let sQty = 0;
                sd.items.forEach(item => {
                  const itemPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : null;
                  const res = calculateWOExecutionTime(item.woNumber, item.meters, item.cableCode, machine.id, itemPcs);
                  sMinutes += res.totalMinutes;
                  sQty += (itemPcs || res.qty || 1);
                });
                const sHours = sMinutes / 60;

                let cardsHtml = sd.items.map(item => {
                  const refWo = resolveScheduleRefWo(item, AppState.wos || []);
                  const singleLen = Number(refWo?.length) || (item.meters && item.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);
                  const cardPcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : Math.max(1, Math.round(Number(item.meters) / singleLen)) || 1;
                  const cardMeters = Number(item.meters) || Math.round(cardPcs * singleLen * 10) / 10;

                  const woExec = calculateWOExecutionTime(item.woNumber, cardMeters, item.cableCode, machine.id, cardPcs);
                  const durText = woExec.totalMinutes >= 60 ? (woExec.totalMinutes / 60).toFixed(1) + 'h' : Math.round(woExec.totalMinutes) + 'p';

                  const totalWoQty = refWo ? (Number(refWo.qty) || cardPcs) : cardPcs;
                  const totalCutQty = refWo ? (Number(refWo.cutQty) || 0) : 0;
                  const totalPercent = refWo ? (Number(refWo.cutPercent) || 0) : 0;
                  const isDone = Boolean(refWo && refWo.status === 'done');
                  const isPartial = !isDone && totalCutQty > 0;

                  const cardBorder = isDone
                    ? 'border-emerald-300/80 dark:border-emerald-700/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : (isPartial
                      ? 'border-amber-300/90 dark:border-amber-600/60 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900');
                  const statBadge = isDone
                    ? `<span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold font-mono bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 whitespace-nowrap">${totalCutQty}/${totalWoQty}s ✓</span>`
                    : (isPartial
                      ? `<span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold font-mono bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 whitespace-nowrap">⏳ ${totalCutQty}/${totalWoQty}s</span>`
                      : `<span class="px-1.5 py-0.2 rounded text-[9px] font-bold font-mono bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 whitespace-nowrap">0/${totalWoQty}s</span>`);
                  const barCls = isDone ? 'bg-emerald-500' : (isPartial ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700');

                  const remarkWeek = getWoLineRemark(refWo || { line: item.line || '' });
                  const remarkWeekBadge = remarkWeek ? `<span class="px-1 py-0.2 rounded text-[8.5px] font-extrabold border ${getWoLineBadgeClass(remarkWeek)} leading-none shrink-0" title="${escapeHtml((refWo && refWo.line) || remarkWeek)}">${escapeHtml(remarkWeek)}</span>` : '';

                  if (isDone) {
                    return `
                      <div data-schedule-id="${item.id}"
                           onclick="toggleDoneCardExpand(this, event)"
                           title="WO ${escapeHtml(item.woNumber)} đã cắt đủ (${totalCutQty}/${totalWoQty}s) | Cáp: ${escapeHtml(item.cableCode || '---')} | ${cardMeters.toLocaleString('vi-VN')}m — bấm để xem thêm"
                           class="schedule-wo-card px-2 py-1 rounded-lg border text-xs shadow-2xs ${cardBorder} opacity-75 hover:opacity-100 hover:border-emerald-500 transition-[border-color,box-shadow,background-color,opacity] duration-150 group relative cursor-pointer">
                        <div class="flex items-center justify-between gap-1">
                          <div class="flex items-center gap-1 min-w-0">
                            <span class="text-emerald-600 dark:text-emerald-400 font-black text-[10px] shrink-0">✓</span>
                            <span class="font-mono font-bold line-through text-slate-500 dark:text-slate-400 text-[10.5px] whitespace-nowrap">${escapeHtml(item.woNumber)}</span>
                            ${remarkWeekBadge}
                          </div>
                          <div class="flex items-center gap-1 shrink-0">
                            ${statBadge}
                            <div class="admin-only flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                              <button type="button" onclick="openEditScheduleItemModal('${item.id}')" class="btn-edit-schedule-item p-0.5 text-[10px] hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded cursor-pointer leading-none" title="Sửa WO này">✏️</button>
                              <button type="button" onclick="removeFromSchedule('${item.id}')" class="btn-del-scheduled-wo p-0.5 text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer leading-none" title="Xóa khỏi lịch">&times;</button>
                            </div>
                          </div>
                        </div>
                        <div class="done-card-details hidden mt-1 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-between gap-1 text-[10px] font-mono">
                          <span class="text-blue-700 dark:text-sky-300 font-bold truncate min-w-0">${escapeHtml(item.cableCode || '---')}</span>
                          <span class="text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap shrink-0">${cardMeters.toLocaleString('vi-VN')}m · ${durText}</span>
                        </div>
                      </div>
                    `;
                  }

                  return `
                    <div data-schedule-id="${item.id}"
                         title="WO ${escapeHtml(item.woNumber)} | Remark: ${escapeHtml((refWo && refWo.line) || remarkWeek || '---')} | P/N: ${escapeHtml(item.pn || '---')} | Cáp: ${escapeHtml(item.cableCode || '---')} | ${cardPcs}s (${cardMeters.toLocaleString('vi-VN')}m)"
                         class="schedule-wo-card px-2 py-1.5 rounded-lg border text-xs shadow-2xs ${cardBorder} hover:border-blue-400 dark:hover:border-sky-400 space-y-1 transition-[border-color,box-shadow,background-color] duration-150 group relative cursor-grab active:cursor-grabbing hover:shadow-sm">
                      <div class="flex items-center justify-between gap-1">
                        <div class="flex items-center gap-1 min-w-0">
                          <span class="font-mono font-black text-slate-900 dark:text-slate-100 text-[11px] whitespace-nowrap">WO ${escapeHtml(item.woNumber)}</span>
                          ${remarkWeekBadge}
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                          ${statBadge}
                          <div class="admin-only flex items-center gap-0.5 opacity-75 group-hover:opacity-100 transition-opacity">
                            <button type="button" onclick="openEditScheduleItemModal('${item.id}')" class="btn-edit-schedule-item p-0.5 text-[10px] hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded cursor-pointer leading-none" title="Sửa WO này">✏️</button>
                            <button type="button" onclick="moveCardToNextShift('${item.id}')" class="btn-shift-move-next p-0.5 text-[10px] text-slate-500 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/60 rounded cursor-pointer leading-none" title="Chuyển sang ca sau">↪</button>
                            <button type="button" onclick="removeFromSchedule('${item.id}')" class="btn-del-scheduled-wo p-0.5 text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-bold cursor-pointer leading-none" title="Xóa khỏi lịch">&times;</button>
                          </div>
                        </div>
                      </div>
                      <div class="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                        <span class="text-blue-700 dark:text-sky-300 font-bold truncate min-w-0">${escapeHtml(item.cableCode || '---')}</span>
                        <span class="text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap shrink-0"><b class="text-blue-800 dark:text-sky-300">${cardPcs}s</b> · ${cardMeters.toLocaleString('vi-VN')}m · ${durText}</span>
                      </div>
                      <div class="w-full bg-slate-200/80 dark:bg-slate-800 rounded-full h-[3px] overflow-hidden">
                        <div class="${barCls} h-[3px] rounded-full" style="width: ${Math.min(100, totalPercent)}%"></div>
                      </div>
                    </div>
                  `;
                }).join('');

                const isEmptyShift = sd.items.length === 0;
                shiftBoxesHtml += `
                  <div class="rounded-xl border ${sd.boxBorder} ${isEmptyShift ? 'px-2 py-1.5 opacity-80 hover:opacity-100' : 'p-2'} transition-all shadow-2xs space-y-1.5 drop-zone ${sd.name === 'Ca 1' ? 'zone-shift1' : (sd.name === 'Ca 2' ? 'zone-shift2' : 'zone-shift3')}">
                    <div class="flex items-center justify-between gap-1 ${isEmptyShift ? '' : 'pb-1 border-b border-slate-200/60 dark:border-slate-800'}">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="px-1.5 py-0.2 rounded text-[10px] font-black border ${sd.badgeBg} shrink-0">${sd.name}</span>
                        <span class="text-[9.5px] font-mono truncate ${sHours > sd.cap ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-500 dark:text-slate-400'}">${isEmptyShift ? `0h/${sd.cap}h · Trống` : `${sHours.toFixed(1)}h/${sd.cap}h`}</span>
                      </div>
                      <button type="button" onclick="openAddScheduleModal('${machine.id}', ${d}, '${sd.name}', '${dayObj.fullDateStr}')"
                              class="admin-only w-5 h-5 rounded-md border ${sd.btnBorder} text-[11px] font-black flex items-center justify-center cursor-pointer transition-all shrink-0 leading-none"
                              title="Thêm WO vào ${sd.name}">+</button>
                    </div>
                    <div class="space-y-1.5 ${isEmptyShift ? 'min-h-[10px]' : 'min-h-[28px]'} sortable-shift-list"
                         data-machine-id="${machine.id}"
                         data-day-index="${d}"
                         data-shift="${sd.name}"
                         data-target-date="${dayObj.fullDateStr}">
                      ${cardsHtml}
                    </div>
                  </div>
                `;
              });

              daysHtml += `
                <td class="p-2 border-r border-slate-200 dark:border-slate-800 align-top transition-colors ${cellBg} min-w-[215px]">
                  <div class="flex items-center justify-between gap-1 pb-1 mb-1 border-b ${dayObj.isToday ? 'border-emerald-200 dark:border-emerald-800' : 'border-slate-100 dark:border-slate-800'}">
                    <span class="text-[9.5px] font-mono text-slate-400 dark:text-slate-500">${cellItems.length > 0 ? `${cellItems.length} WO · ${cellQty}s` : 'Trống'}</span>
                    ${capBadge}
                  </div>
                  <div class="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1 mb-1.5 overflow-hidden">
                    <div class="${barColor} h-1 rounded-full transition-all duration-300" style="width: ${Math.min(capPercent, 100)}%"></div>
                  </div>
                  <div class="space-y-1.5">
                    ${shiftBoxesHtml}
                  </div>
                </td>
              `;
            }
          });

          tr.innerHTML = machineHeader + daysHtml;
          tbody.appendChild(tr);
        });
      }

      initScheduleSortables();
    }function renderMachineCableCheckboxes(selectedCables) {
      const container = document.getElementById('machineCableCheckboxes');
      const checkAll = document.getElementById('checkMachineAllCables');
      if (!container) return;

      const isAll = !selectedCables || selectedCables.length === 0 || selectedCables.includes('ALL');
      if (checkAll) checkAll.checked = isAll;

      container.innerHTML = AppState.cableCatalog.map(c => {
        const isChecked = isAll || selectedCables.includes(c.code);
        return `
          <label class="flex items-center gap-2 cursor-pointer p-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-300 transition-colors">
            <input type="checkbox" name="chkMachineCable" value="${escapeHtml(c.code)}" ${isChecked ? 'checked' : ''} ${isAll ? 'disabled' : ''} class="chk-machine-cable rounded text-blue-600 cursor-pointer" />
            <div class="truncate">
              <span class="font-mono font-bold text-slate-800 text-[11px]">${escapeHtml(c.code)}</span>
              <span class="text-[10px] text-slate-500 block truncate">${escapeHtml(c.name)}</span>
            </div>
          </label>
        `;
      }).join('');
    }


    function toggleMachineAllCables(checked) {
      const chks = document.querySelectorAll('.chk-machine-cable');
      chks.forEach(chk => {
        chk.disabled = checked;
        if (checked) chk.checked = true;
      });
    }

    function updateMachineShiftsTotal() {
      const s1 = parseFloat(document.getElementById('inputMachineShift1')?.value) || 0;
      const s2 = parseFloat(document.getElementById('inputMachineShift2')?.value) || 0;
      const s3 = parseFloat(document.getElementById('inputMachineShift3')?.value) || 0;
      const total = Math.round((s1 + s2 + s3) * 10) / 10;
      const activeCount = (s1 > 0 ? 1 : 0) + (s2 > 0 ? 1 : 0) + (s3 > 0 ? 1 : 0);
      const hidden = document.getElementById('inputMachineShiftHours');
      if (hidden) hidden.value = total > 0 ? total : 24.0;
      const badge = document.getElementById('badgeTotalMachineHours');
      if (badge) badge.textContent = `Tổng: ${total.toFixed(1)}h/ngày (${activeCount} ca)`;
    }
    window.updateMachineShiftsTotal = updateMachineShiftsTotal;

    function openAddMachineModal() {
      document.getElementById('modalMachineTitle').textContent = 'Thêm Máy Cắt Mới';
      document.getElementById('inputMachineId').value = '';
      document.getElementById('inputMachineName').value = '';
      document.getElementById('inputMachineShift1').value = '8.0';
      document.getElementById('inputMachineShift2').value = '8.0';
      document.getElementById('inputMachineShift3').value = '8.0';
      updateMachineShiftsTotal();
      document.getElementById('inputMachineEfficiency').value = '100';
      document.getElementById('inputMachineStatus').value = 'running';
      document.getElementById('inputMachineCustomRule').value = '';
      document.getElementById('inputMachineNote').value = '';
      renderMachineCableCheckboxes(['ALL']);
      openModal('modalMachine');
    }

    function openEditMachineModal(mId) {
      const m = AppState.machines.find(x => x.id === mId);
      if (!m) return;
      document.getElementById('modalMachineTitle').textContent = 'Sửa Máy Cắt: ' + m.name;
      document.getElementById('inputMachineId').value = m.id;
      document.getElementById('inputMachineName').value = m.name;
      const s1 = (m.shifts && m.shifts.shift1 !== undefined) ? m.shifts.shift1 : (m.shiftHours && m.shiftHours <= 12 ? m.shiftHours : 8.0);
      const s2 = (m.shifts && m.shifts.shift2 !== undefined) ? m.shifts.shift2 : 8.0;
      const s3 = (m.shifts && m.shifts.shift3 !== undefined) ? m.shifts.shift3 : 8.0;
      document.getElementById('inputMachineShift1').value = s1;
      document.getElementById('inputMachineShift2').value = s2;
      document.getElementById('inputMachineShift3').value = s3;
      updateMachineShiftsTotal();
      document.getElementById('inputMachineEfficiency').value = m.efficiency || 100;
      document.getElementById('inputMachineStatus').value = m.status || 'running';
      document.getElementById('inputMachineCustomRule').value = m.customRule || '';
      document.getElementById('inputMachineNote').value = m.note || '';
      renderMachineCableCheckboxes(m.allowedCables || ['ALL']);
      openModal('modalMachine');
    }

    function saveMachineForm() {
      const id = document.getElementById('inputMachineId').value.trim();
      const name = document.getElementById('inputMachineName').value.trim();
      const s1 = parseFloat(document.getElementById('inputMachineShift1')?.value) || 0;
      const s2 = parseFloat(document.getElementById('inputMachineShift2')?.value) || 0;
      const s3 = parseFloat(document.getElementById('inputMachineShift3')?.value) || 0;
      const shifts = { shift1: s1, shift2: s2, shift3: s3 };
      const shiftHours = (s1 + s2 + s3) > 0 ? (s1 + s2 + s3) : 24.0;
      const efficiency = parseFloat(document.getElementById('inputMachineEfficiency').value) || 100;
      const status = document.getElementById('inputMachineStatus').value;
      const customRule = document.getElementById('inputMachineCustomRule').value.trim();
      const note = document.getElementById('inputMachineNote').value.trim();

      if (!name) {
        alert('Vui lòng nhập tên máy cắt!');
        return;
      }

      const isAll = document.getElementById('checkMachineAllCables')?.checked;
      let allowedCables = ['ALL'];
      if (!isAll) {
        allowedCables = Array.from(document.querySelectorAll('.chk-machine-cable:checked')).map(el => el.value);
        if (allowedCables.length === 0) {
          alert('Vui lòng chọn ít nhất 1 loại cáp máy được phép cắt hoặc tích chọn "Cắt tất cả"!');
          return;
        }
      }

      if (id) {
        const m = AppState.machines.find(x => x.id === id);
        if (m) {
          m.name = name;
          m.shifts = shifts;
          m.shiftHours = shiftHours;
          m.efficiency = efficiency;
          m.status = status;
          m.allowedCables = allowedCables;
          m.customRule = customRule;
          m.note = note;
          showToast('Đã cập nhật máy & cấu hình 3 ca: ' + name, '✅');
        }
      } else {
        const newId = 'm_' + Date.now();
        AppState.machines.push({
          id: newId,
          name: name,
          shifts: shifts,
          shiftHours: shiftHours,
          efficiency: efficiency,
          dailyCapacity: 15000,
          status: status,
          allowedCables: allowedCables,
          customRule: customRule,
          note: note
        });
        showToast('Đã thêm máy cắt mới (3 ca): ' + name, '🎉');
      }

      saveState();
      closeModal('modalMachine');
      renderScheduleGrid();
    }

    async function deleteMachine(mId) {
      const m = (AppState.machines || []).find(x => x.id === mId);
      if (!m) return;
      const assignedCount = (AppState.schedule || []).filter(s => s.machineId === mId).length;
      const ok = await openConfirmDialog({
        title: `Xóa Máy Cắt: ${m.name}`,
        subtitle: assignedCount > 0 
          ? `Máy này hiện đang có ${assignedCount} lệnh cắt đã xếp. Khi xóa máy, các lệnh này cũng sẽ được giải phóng khỏi lịch.`
          : `Bạn có chắc chắn muốn xóa máy cắt này khỏi hệ thống xưởng?`,
        itemHtml: `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(m.name)}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">Công suất ca: C1: ${m.shifts?.shift1 || 8}h • C2: ${m.shifts?.shift2 || 8}h • C3: ${m.shifts?.shift3 || 8}h</div>
          </div>
        `,
        confirmText: '🗑️ Xác Nhận Xóa Máy',
        confirmIcon: '⚙️',
        confirmType: 'danger'
      });
      if (!ok) return;

      AppState.machines = AppState.machines.filter(x => x.id !== mId);
      AppState.schedule = AppState.schedule.filter(s => s.machineId !== mId);
      saveState();
      renderScheduleGrid();
      showToast('Đã xóa máy cắt: ' + m.name, '🗑️');
    }

    // 6. CÀI ĐẶT ĐỊNH MỨC NĂNG SUẤT THEO LOẠI CÁP
    function openCableRatesModal() {
      ensureCableRates();
      const tbody = document.getElementById('cableRatesTableBody');
      if (!tbody) return;

      const codes = Object.keys(AppState.cableRates).sort((a, b) => a.localeCompare(b));
      tbody.innerHTML = codes.map(code => {
        const r = AppState.cableRates[code];
        return `
          <tr data-cable="${escapeHtml(code)}" class="cable-rate-row hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
            <td class="p-3 font-semibold text-slate-800 dark:text-slate-100">
              <div class="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">${escapeHtml(code)}</div>
              <div class="text-[10px] text-slate-400 dark:text-slate-400 font-normal">${escapeHtml(r.name || '')}</div>
            </td>
            <td class="p-3">
              <input type="number" class="inputRateCutSec w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500" value="${r.cutCycleSec || 8}" min="1" max="120" step="0.5" />
            </td>
            <td class="p-3">
              <input type="number" class="inputRateSpeed w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500" value="${r.feedSpeedMpm || 45}" min="5" max="200" step="1" />
            </td>
            <td class="p-3">
              <input type="number" class="inputRateSetup w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-center text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500" value="${r.setupMinutes || 5}" min="0" max="60" step="0.5" />
            </td>
          </tr>
        `;
      }).join('');

      const searchInput = document.getElementById('inputSearchCableRate');
      if (searchInput) searchInput.value = '';
      const clearBtn = document.getElementById('btnClearSearchCableRate');
      if (clearBtn) clearBtn.classList.add('hidden');
      const emptyEl = document.getElementById('cableRatesEmptyState');
      if (emptyEl) emptyEl.classList.add('hidden');
      const badge = document.getElementById('cableRatesBadgeCount');
      if (badge) badge.textContent = `${codes.length} mã cáp`;

      openModal('modalCableRates');
      setTimeout(() => {
        if (searchInput) searchInput.focus();
      }, 150);
    }

    function filterCableRatesTable(query) {
      const q = (query || '').trim().toLowerCase();
      const clearBtn = document.getElementById('btnClearSearchCableRate');
      if (clearBtn) {
        clearBtn.classList.toggle('hidden', !q);
      }

      const tbody = document.getElementById('cableRatesTableBody');
      if (!tbody) return;

      const rows = tbody.querySelectorAll('tr[data-cable]');
      let visibleCount = 0;
      rows.forEach(tr => {
        const cableCode = (tr.getAttribute('data-cable') || '').toLowerCase();
        const text = tr.innerText.toLowerCase();
        const match = !q || cableCode.includes(q) || text.includes(q);
        tr.classList.toggle('hidden', !match);
        if (match) visibleCount++;
      });

      const emptyEl = document.getElementById('cableRatesEmptyState');
      if (emptyEl) {
        emptyEl.classList.toggle('hidden', visibleCount > 0);
      }

      const badge = document.getElementById('cableRatesBadgeCount');
      if (badge) {
        const total = rows.length;
        if (q) {
          badge.textContent = `${visibleCount} / ${total} mã cáp`;
        } else {
          badge.textContent = `${total} mã cáp`;
        }
      }
    }

    function clearCableRatesSearch() {
      const input = document.getElementById('inputSearchCableRate');
      if (input) {
        input.value = '';
        input.focus();
      }
      filterCableRatesTable('');
    }

    function saveCableRatesForm() {
      const tbody = document.getElementById('cableRatesTableBody');
      if (!tbody) return;

      const rows = tbody.querySelectorAll('tr[data-cable]');
      rows.forEach(tr => {
        const code = tr.getAttribute('data-cable');
        const cutSec = parseFloat(tr.querySelector('.inputRateCutSec').value) || 8;
        const speed = parseFloat(tr.querySelector('.inputRateSpeed').value) || 45;
        const setup = parseFloat(tr.querySelector('.inputRateSetup').value) || 5;

        if (AppState.cableRates[code]) {
          AppState.cableRates[code].cutCycleSec = cutSec;
          AppState.cableRates[code].feedSpeedMpm = speed;
          AppState.cableRates[code].setupMinutes = setup;
        }
      });

      saveState();
      closeModal('modalCableRates');
      renderScheduleGrid();
      showToast('Đã cập nhật định mức năng suất theo loại cáp!', '⚙️');
    }



    const selectedWoIds = new Set();

    function getCurrentlyFilteredWOs() {
      const searchInput = document.getElementById('inputSearchWO');
      const search = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filter = window.currentWoStatusFilter || 'ALL';

      return AppState.wos.filter(wo => {
        if (filter === 'small') {
          const singleLen = Number(wo.length) || 10;
          const totalMeters = Number(wo.totalMeters) || (singleLen * (wo.qty || 1));
          if (singleLen > 100 && totalMeters > 500) return false;
        } else if (filter !== 'ALL' && wo.status !== filter) {
          return false;
        }
        if (search) {
          const m1 = String(wo.woNumber).toLowerCase().includes(search);
          const m2 = (wo.pn || '').toLowerCase().includes(search);
          const m3 = (wo.cableCode || '').toLowerCase().includes(search);
          const m4 = getWoLineRemark(wo).toLowerCase().includes(search) || String(wo.line || '').toLowerCase().includes(search);
          if (!m1 && !m2 && !m3 && !m4) return false;
        }
        return true;
      });
    }

    function openBatchScheduleModal() {
      const selected = Array.from(selectedWoIds || []);
      if (selected.length === 0) {
        showToast('Vui lòng tích chọn ít nhất 1 lệnh WO trong bảng trước!', 'ℹ️');
        return;
      }

      const countEl = document.getElementById('batchSchCount');
      if (countEl) countEl.textContent = selected.length;

      let totalM = 0;
      selected.forEach(id => {
        const w = AppState.wos.find(x => x.id === id);
        if (w) {
          const rem = (typeof getWoScheduleRemaining === 'function') ? getWoScheduleRemaining(w) : null;
          const remainPcs = rem ? rem.remainPcs : Math.max(1, (w.qty || 1) - (getWoScheduleInfo(w.woNumber).scheduledPcs || 0));
          const singleLen = Number(w.length) || 10;
          totalM += Math.round(remainPcs * singleLen * 10) / 10;
        }
      });
      const metersEl = document.getElementById('batchSchTotalMeters');
      if (metersEl) metersEl.textContent = totalM.toLocaleString() + 'm';

      // Populate machines dropdown
      const selMachine = document.getElementById('batchSchSelectMachine');
      if (selMachine) {
        selMachine.innerHTML = (AppState.machines || [])
          .filter(m => m.status !== 'maintenance')
          .map(m => `<option value="${m.id}">${escapeHtml(m.name)}</option>`)
          .join('');
      }

      // Populate days dropdown
      const selDay = document.getElementById('batchSchSelectDay');
      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      if (selDay) {
        selDay.innerHTML = weekInfo.days.map(d => {
          const isToday = d.isToday ? ' (HÔM NAY)' : '';
          return `<option value="${d.index}" ${d.isToday ? 'selected' : ''}>${d.name}${d.dateStr ? ' - ' + d.dateStr : ''}${isToday}</option>`;
        }).join('');
      }

      openModal('modalBatchSchedule');
    }
    window.openBatchScheduleModal = openBatchScheduleModal;

    function confirmBatchScheduleWOs() {
      const selected = Array.from(selectedWoIds || []);
      if (selected.length === 0) {
        showToast('Không có WO nào được chọn!', '⚠️');
        return;
      }

      const machineId = document.getElementById('batchSchSelectMachine')?.value;
      const dayIndex = parseInt(document.getElementById('batchSchSelectDay')?.value, 10);
      const shift = document.getElementById('batchSchSelectShift')?.value || 'Ca 1';
      const note = document.getElementById('batchSchInputNote')?.value.trim() || `Xếp gom lô ${shift}`;

      if (!machineId || isNaN(dayIndex)) {
        showToast('Vui lòng chọn máy và ngày cắt hợp lệ!', '⚠️');
        return;
      }

      const weekInfo = getScheduleWeekInfo(AppState.weekOffset || 0);
      const dayObj = weekInfo.days.find(x => x.index === dayIndex);
      const assignedDate = dayObj ? dayObj.fullDateStr : '';

      let countSuccess = 0;
      let totalM = 0;

      pushUndoState(`Xếp hàng loạt ${selected.length} WO vào ${shift}`);

      selected.forEach((id, idx) => {
        const w = AppState.wos.find(x => x.id === id);
        if (w) {
          const rem = (typeof getWoScheduleRemaining === 'function') ? getWoScheduleRemaining(w) : null;
          const remainPcs = rem ? rem.remainPcs : Math.max(1, (w.qty || 1) - (getWoScheduleInfo(w.woNumber).scheduledPcs || 0));
          if (remainPcs <= 0) return;
          const singleLen = Number(w.length) || 10;
          const meters = Math.round(remainPcs * singleLen * 10) / 10;
          totalM += meters;

          AppState.schedule.push({
            id: 'sch_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 4),
            machineId: machineId,
            dayIndex: dayIndex,
            date: assignedDate,
            weekOffset: AppState.weekOffset || 0,
            shift: shift,
            woNumber: w.woNumber,
            pn: w.pn,
            cableCode: w.cableCode,
            meters: meters,
            pcs: remainPcs,
            actualPcs: 0,
            actualMeters: 0,
            note: (rem && rem.cutQty > 0) ? `${note} (Cắt tiếp dở dang ${rem.cutQty}/${rem.totalQty}s)` : note
          });
          countSuccess++;
        }
      });

      saveState();
      closeModal('modalBatchSchedule');
      clearWoSelection();
      renderAll();
      showToast(`🎉 Đã xếp thành công ${countSuccess} lệnh WO (${totalM.toLocaleString()}m) vào ${shift}!`, '🚀');
    }
    window.confirmBatchScheduleWOs = confirmBatchScheduleWOs;

    function toggleSelectAllWO(checked) {
      const filtered = getCurrentlyFilteredWOs();
      if (checked) {
        filtered.forEach(w => selectedWoIds.add(w.id));
      } else {
        filtered.forEach(w => selectedWoIds.delete(w.id));
      }
      renderWOTable();
    }

    function onWoCheckboxChange(woId, checked) {
      if (checked) selectedWoIds.add(woId);
      else selectedWoIds.delete(woId);
      updateSelectedWoBar();
    }

    function toggleWoRowSelect(woId, event) {
      if (event.target.tagName === 'INPUT' || event.target.tagName === 'BUTTON' || event.target.closest('button')) return;
      if (selectedWoIds.has(woId)) selectedWoIds.delete(woId);
      else selectedWoIds.add(woId);
      renderWOTable();
    }

    function clearWoSelection() {
      selectedWoIds.clear();
      renderWOTable();
    }

    function updateSelectedWoBar() {
      const count = selectedWoIds.size;
      const bar = document.getElementById('barSelectedWOActions');
      const countEl = document.getElementById('countSelectedWO');
      if (countEl) countEl.textContent = count;
      if (bar) {
        if (count > 0) bar.classList.remove('hidden');
        else bar.classList.add('hidden');
      }
      const checkAll = document.getElementById('checkAllWOTable');
      const filtered = getCurrentlyFilteredWOs();
      if (checkAll && filtered.length > 0) {
        const allSelected = filtered.every(w => selectedWoIds.has(w.id));
        const someSelected = filtered.some(w => selectedWoIds.has(w.id));
        checkAll.checked = allSelected;
        checkAll.indeterminate = !allSelected && someSelected;
      } else if (checkAll) {
        checkAll.checked = false;
        checkAll.indeterminate = false;
      }
    }

    async function deleteSelectedWOs() {
      const count = selectedWoIds.size;
      if (count === 0) {
        showToast('Vui lòng tích chọn ít nhất 1 lệnh WO cần xóa!', 'ℹ️');
        return;
      }
      const ok = await openConfirmDialog({
        title: 'Xóa Các Lệnh Đã Chọn',
        subtitle: `Bạn có chắc chắn muốn xóa ${count} lệnh WO đã chọn khỏi danh sách?`,
        confirmText: `🗑️ Xóa ${count} Lệnh`,
        confirmIcon: '🗑️',
        confirmType: 'danger'
      });
      if (!ok) return;

      pushUndoState("Xóa lệnh WO đã chọn");
      AppState.wos = AppState.wos.filter(w => !selectedWoIds.has(w.id));
      selectedWoIds.clear();
      saveState();
      renderWOTable();
      updateKPIs();
      showToast(`Đã xóa thành công ${count} lệnh WO đã chọn!`, '🗑️');
    }

    async function deleteCompletedWOs() {
      const completed = AppState.wos.filter(w => w.status === 'done');
      if (completed.length === 0) {
        showToast('Hiện không có lệnh WO nào ở trạng thái "Đã cắt đủ" để xóa!', 'ℹ️');
        return;
      }
      const ok = await openConfirmDialog({
        title: 'Xóa Lệnh Đã Cắt Đủ 100%',
        subtitle: `Bạn có chắc chắn muốn xóa TẤT CẢ ${completed.length} lệnh WO đã hoàn thành khỏi danh sách?`,
        itemHtml: `
          <div class="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
            ✓ Thao tác này giúp làm gọn bảng điều độ, chỉ giữ lại các đơn hàng đang chờ hoặc đang cắt dở.
          </div>
        `,
        confirmText: `🗑️ Xóa ${completed.length} Lệnh Đã Cắt Đủ`,
        confirmIcon: '✓',
        confirmType: 'danger'
      });
      if (!ok) return;

      pushUndoState("Xóa WO đã hoàn thành");
      AppState.wos = AppState.wos.filter(w => w.status !== 'done');
      completed.forEach(w => selectedWoIds.delete(w.id));
      saveState();
      renderWOTable();
      updateKPIs();
      showToast(`Đã xóa sạch ${completed.length} lệnh WO đã cắt đủ 100%!`, '🗑️');
    }

    async function clearAllWOs() {
      const total = AppState.wos.length;
      if (total === 0) {
        showToast('Danh sách lệnh cắt đang trống!', 'ℹ️');
        return;
      }
      const ok = await openConfirmDialog({
        title: 'Xóa Toàn Bộ Lệnh Cắt (WO)',
        subtitle: `Bạn có chắc chắn muốn XÓA TOÀN BỘ ${total} lệnh WO trong danh sách không?`,
        itemHtml: `
          <div class="p-3 bg-rose-50/80 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
            ⚠️ Bạn có thể nạp lại danh sách bất kỳ lúc nào bằng nút "📥 Chọn WO từ Plan Cable Cutting".
          </div>
        `,
        confirmText: `🗑️ Xóa Toàn Bộ ${total} Lệnh`,
        confirmIcon: '⚠️',
        confirmType: 'danger'
      });
      if (!ok) return;

      pushUndoState("Xóa toàn bộ WO");
      // Lưu snapshot tiến độ từ AppState.wos sang các thẻ lịch để không tụt về 0/Xs trước lần đồng bộ kế tiếp
      if (Array.isArray(AppState.schedule) && AppState.schedule.length > 0) {
        const woByBase = new Map();
        AppState.wos.forEach(w => {
          if (!w || !w.woNumber) return;
          const b = String(w.woNumber).trim().replace(/-\d+$/, '');
          if (b && !woByBase.has(b)) woByBase.set(b, w);
        });
        AppState.schedule.forEach(item => {
          if (!item || !item.woNumber) return;
          const b = String(item.woNumber).trim().replace(/-\d+$/, '');
          const refWo = woByBase.get(b);
          if (!refWo) return;
          item.syncedCutQty = Number(refWo.cutQty) || 0;
          item.syncedTotalQty = Number(refWo.qty) || 0;
          item.syncedCutMeters = Number(refWo.cutMeters) || 0;
          item.syncedCutPercent = Number(refWo.cutPercent) || 0;
          item.syncedStatus = refWo.status || 'pending';
          item.syncedLastCutDate = refWo.lastCutDate || '';
          item.syncedLastCutWorker = refWo.lastCutWorker || '';
          item.syncedLastCutShift = refWo.lastCutShift || '';
        });
      }
      AppState.wos = [];
      selectedWoIds.clear();
      saveState();
      renderWOTable();
      updateKPIs();
      showToast(`Đã xóa toàn bộ ${total} lệnh WO khỏi danh sách!`, '🗑️');
    }

    let searchWoDebounceTimer = null;
    function onSearchWoInput() {
      clearTimeout(searchWoDebounceTimer);
      searchWoDebounceTimer = setTimeout(() => {
        renderWOTable();
      }, 100);
    }

    function renderWOTable() {
      const tbody = document.getElementById('woTableBody');
      if (!tbody) return;

      const searchInput = document.getElementById('inputSearchWO');
      const search = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filter = window.currentWoStatusFilter || 'ALL';

      let doneCount = 0;
      let partialCount = 0;
      let pendingCount = 0;
      let smallCount = 0;

      AppState.wos.forEach(w => {
        if (w.status === 'done') doneCount++;
        else if (w.status === 'partial') partialCount++;
        else pendingCount++;

        const sLen = Number(w.length) || 10;
        const totM = Number(w.totalMeters) || (sLen * (w.qty || 1));
        if (sLen <= 100 || totM <= 500) smallCount++;
      });

      const countAllEl = document.getElementById('filterWoCountALL');
      const countPendingEl = document.getElementById('filterWoCountPending');
      const countPartialEl = document.getElementById('filterWoCountPartial');
      const countDoneEl = document.getElementById('filterWoCountDone');
      const countSmallEl = document.getElementById('filterWoCountSmall');
      const badgeWoDone = document.getElementById('badgeWoDoneCount');

      if (countAllEl) countAllEl.textContent = AppState.wos.length;
      if (countPendingEl) countPendingEl.textContent = pendingCount;
      if (countPartialEl) countPartialEl.textContent = partialCount;
      if (countDoneEl) countDoneEl.textContent = doneCount;
      if (countSmallEl) countSmallEl.textContent = smallCount;
      if (badgeWoDone) badgeWoDone.textContent = doneCount;

      const filtered = getCurrentlyFilteredWOs();
      updateSelectedWoBar();

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="text-center py-8 text-slate-400">Không có lệnh cắt nào phù hợp bộ lọc</td></tr>';
        return;
      }

      // HIỆU NĂNG CAO: Gom HTML trong 1 lần gán thay vì append 342 lần vào DOM
      const rowsHtml = filtered.map(wo => {
        const isChecked = selectedWoIds.has(wo.id);

        let progressHtml = '';
        if (wo.status === 'done') {
          progressHtml = `
            <div class="space-y-0.5">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 badge-pop">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                ✓ Đã cắt đủ (${(wo.cutQty || wo.qty).toLocaleString()}/${(wo.qty || 0).toLocaleString()} sợi)
              </span>
              <div class="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                <span class="font-bold text-slate-700">${Number(wo.cutMeters || 0).toLocaleString()}m</span>
                ${wo.lastCutShift ? `<span>• Ca: ${escapeHtml(wo.lastCutShift)}</span>` : ''}
                ${wo.lastCutWorker ? `<span class="text-slate-600">(${escapeHtml(wo.lastCutWorker)})</span>` : ''}
              </div>
            </div>
          `;
        } else if (wo.status === 'partial') {
          progressHtml = `
            <div class="space-y-1 min-w-[130px]">
              <div class="flex items-center justify-between text-[11px] font-bold text-amber-700">
                <span class="flex items-center gap-1">
                  <span class="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  ⏳ Đang cắt ${wo.cutPercent}% (${(wo.cutQty || 0).toLocaleString()}/${(wo.qty || 0).toLocaleString()} sợi)
                </span>
                <span class="font-mono">${Number(wo.cutMeters || 0).toLocaleString()}m</span>
              </div>
              <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden relative shadow-inner">
                <div class="animate-cutting-beam h-2 rounded-full transition-all duration-500" style="width: ${Math.min(100, wo.cutPercent)}%"></div>
              </div>
              ${wo.lastCutWorker ? `<div class="text-[9px] text-slate-400 font-mono">Gần nhất: ${escapeHtml(wo.lastCutWorker)} (${escapeHtml(wo.lastCutShift || '')})</div>` : ''}
            </div>
          `;
        } else {
          const schInfo = getWoScheduleInfo(wo.woNumber);
          if (schInfo.isScheduled && schInfo.scheduledPcs >= (wo.qty || 1)) {
            const machText = schInfo.details.length === 1 
              ? `${schInfo.details[0].machineName} (${schInfo.details[0].shift})` 
              : `${schInfo.machines.join(', ')}`;
            progressHtml = `
              <div class="space-y-0.5">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                  <span class="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
                  ⚙️ Đã xếp: ${escapeHtml(machText)}
                </span>
                <div class="text-[10px] text-slate-400 font-mono">${schInfo.scheduledPcs}/${(wo.qty || 0).toLocaleString()} sợi đã vào lịch</div>
              </div>
            `;
          } else if (schInfo.isScheduled && schInfo.scheduledPcs > 0) {
            const machText = schInfo.machines[0] || 'Máy';
            progressHtml = `
              <div class="space-y-0.5">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  ⏳ Đang lên lịch: ${schInfo.scheduledPcs}/${(wo.qty || 0).toLocaleString()}s (${escapeHtml(machText)})
                </span>
                <div class="text-[10px] text-slate-400 font-mono">Còn thiếu ${(wo.qty - schInfo.scheduledPcs).toLocaleString()} sợi</div>
              </div>
            `;
          } else {
            progressHtml = `
              <div class="space-y-0.5">
                <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  ⚪ Chưa cắt (0/${(wo.qty || 0).toLocaleString()} sợi)
                </span>
                <div class="text-[10px] text-slate-400 font-mono">0m / ${(wo.totalMeters || 0).toLocaleString()}m</div>
              </div>
            `;
          }
        }

        return `
          <tr class="transition-colors cursor-pointer ${isChecked ? 'bg-blue-50/80 hover:bg-blue-100/70' : 'hover:bg-slate-50'}" onclick="toggleWoRowSelect('${wo.id}', event)">
            <td class="px-3 py-2.5 text-center" onclick="event.stopPropagation()">
              <input type="checkbox" value="${wo.id}" ${isChecked ? 'checked' : ''} onchange="onWoCheckboxChange('${wo.id}', this.checked)" class="chk-wo-item rounded text-blue-600 cursor-pointer" />
            </td>
            <td class="px-4 py-2.5 font-mono font-bold text-slate-900">
              <div class="flex items-center gap-1.5">
                <span>${escapeHtml(wo.woNumber)}</span>
                ${(function() {
                  const rm = getWoLineRemark(wo);
                  return rm ? `<span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold border ${getWoLineBadgeClass(rm)}" title="${escapeHtml(wo.line || rm)}">${escapeHtml(rm)}</span>` : '';
                })()}
              </div>
            </td>
            <td class="px-4 py-2.5 font-mono font-semibold text-blue-600">${escapeHtml(wo.pn || '---')}</td>
            <td class="px-4 py-2.5"><span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold font-mono text-[11px]">${escapeHtml(wo.cableCode)}</span></td>
            <td class="px-4 py-2.5 font-mono">${wo.length} m</td>
            <td class="px-4 py-2.5 font-mono">${(wo.qty || 0).toLocaleString()}</td>
            <td class="px-4 py-2.5 font-mono font-bold text-slate-800">${(wo.totalMeters || 0).toLocaleString()} m</td>
            <td class="px-4 py-2.5">${progressHtml}</td>
            <td class="px-4 py-2.5 text-slate-500 font-mono text-[11px]">${escapeHtml(wo.dueDate || '-')}</td>
            <td class="px-4 py-2.5 text-right space-x-1" onclick="event.stopPropagation()">
              <button type="button" onclick="editWO('${wo.id}')" class="admin-only p-1 text-slate-400 hover:text-blue-600 rounded transition-colors cursor-pointer" title="Sửa">✏️</button>
              <button type="button" onclick="deleteWO('${wo.id}')" class="admin-only p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer" title="Xóa lệnh này">🗑️</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.innerHTML = rowsHtml;
    }

    function updateKPIs() {
      const selectedFilter = document.getElementById('filterStockCableType')?.value || 'ALL';
      const matType = typeof getCurrentStockMaterial === 'function' ? getCurrentStockMaterial() : 'cable';
      const isFanout = matType === 'fanout';
      const itemTypeOf = (x) => (typeof getStockItemType === 'function' ? getStockItemType(x) : (x && x.materialType === 'fanout' ? 'fanout' : 'cable'));
      const fullStock = Array.isArray(AppState.stock) ? AppState.stock : [];
      const fullBom = Array.isArray(AppState.stockWoBomList) ? AppState.stockWoBomList : [];
      let stockList = fullStock.filter(s => itemTypeOf(s) === matType);
      let bomList = fullBom.filter(b => itemTypeOf(b) === matType);
      if (selectedFilter !== 'ALL') {
        stockList = stockList.filter(s => s.cableCode === selectedFilter);
        bomList = bomList.filter(b => b.cableCode === selectedFilter);
      }
      const badgeCable = document.getElementById('badgeMatCableCount');
      if (badgeCable) badgeCable.textContent = fullStock.filter(s => itemTypeOf(s) === 'cable').length;
      const badgeFanout = document.getElementById('badgeMatFanoutCount');
      if (badgeFanout) badgeFanout.textContent = fullStock.filter(s => itemTypeOf(s) === 'fanout').length;
      const totalRec = Math.round(stockList.reduce((sum, s) => sum + Number(s.totalMeters || 0), 0) * 10) / 10;
      const totalBom = Math.round(bomList.reduce((sum, b) => sum + Number(b.meters || 0), 0) * 10) / 10;
      const balance = Math.round((totalRec - totalBom) * 10) / 10;
      const todayISO = typeof getLocalTodayISO === 'function' ? getLocalTodayISO() : new Date().toISOString().split('T')[0];
      const todayItems = stockList.filter(s => s.date === todayISO);
      const todayRec = Math.round(todayItems.reduce((sum, s) => sum + Number(s.totalMeters || 0), 0) * 10) / 10;

      const elRec = document.getElementById('kpiTotalReceived');
      if (elRec) elRec.innerHTML = `${totalRec.toLocaleString()} <span class="text-sm font-normal text-slate-500">m</span>`;
      const elRecSub = document.getElementById('kpiTotalReceivedSub');
      if (elRecSub) elRecSub.textContent = `${stockList.length} đợt nhận ${isFanout ? 'Fanout' : 'cáp'}`;

      const elBom = document.getElementById('kpiTotalBomDemand');
      if (elBom) elBom.innerHTML = `${totalBom.toLocaleString()} <span class="text-sm font-normal text-slate-500">m</span>`;
      const elBomSub = document.getElementById('kpiTotalBomWoCount');
      if (elBomSub) elBomSub.textContent = `${bomList.length} WO trong danh sách`;

      const elBal = document.getElementById('kpiStockBalance');
      const elBalSub = document.getElementById('kpiStockBalanceSub');
      if (elBal) {
        const sign = balance > 0 ? '+' : '';
        elBal.className = `text-2xl font-extrabold font-mono mt-1 ${balance < 0 ? 'text-rose-600' : (balance > 0 ? 'text-emerald-600' : 'text-slate-800')}`;
        elBal.innerHTML = `${sign}${balance.toLocaleString()} <span class="text-sm font-normal text-slate-500">m</span>`;
      }
      if (elBalSub) {
        if (totalBom === 0) {
          elBalSub.textContent = 'Chưa có WO trong List BOM';
          elBalSub.className = 'mt-1.5 text-[11px] text-slate-500 font-medium';
        } else if (balance < 0) {
          const pct = Math.min(100, Math.round((totalRec / totalBom) * 100));
          elBalSub.textContent = `Cần nhận thêm ${Math.abs(balance).toLocaleString()} m (${pct}%)`;
          elBalSub.className = 'mt-1.5 text-[11px] text-rose-600 font-bold';
        } else {
          elBalSub.textContent = '✓ Đã nhận đủ theo Tổng BOM';
          elBalSub.className = 'mt-1.5 text-[11px] text-emerald-600 font-bold';
        }
      }

      const elToday = document.getElementById('kpiReceivedToday');
      const elTodaySub = document.getElementById('kpiReceivedTodaySub');
      if (elToday) elToday.innerHTML = `${todayRec.toLocaleString()} <span class="text-sm font-normal text-slate-500">m</span>`;
      if (elTodaySub) elTodaySub.textContent = todayItems.length > 0 ? `${todayItems.length} đợt nhận trong hôm nay` : 'Hôm nay chưa có đợt nhận';

      const badgeStock = document.getElementById('badgeStockCount'); if (badgeStock) badgeStock.textContent = (AppState.stock || []).length;
      const badgeCat = document.getElementById('badgeCatalogCount'); if (badgeCat) badgeCat.textContent = AppState.cableCatalog.length;
      const badgeWo = document.getElementById('badgeWoCount'); if (badgeWo) badgeWo.textContent = AppState.wos.length;
      const badgeSch = document.getElementById('badgeScheduleCount');
      if (badgeSch) {
        const allSchedule = AppState.schedule || [];
        const allWos = AppState.wos || [];
        const incompleteScheduleCount = allSchedule.filter(item => {
          const refWo = resolveScheduleRefWo(item, allWos);
          return !(refWo && refWo.status === 'done');
        }).length;
        badgeSch.textContent = `${incompleteScheduleCount} Lệnh`;
        badgeSch.title = `Chưa hoàn thành: ${incompleteScheduleCount} lệnh / Tổng trên lịch: ${allSchedule.length} lệnh`;
      }
      if (typeof updateActiveBacklogBadge === 'function') updateActiveBacklogBadge();
      updateBomBadges();
    }

    // ==========================================
    // TRA CỨU NHANH LỆNH ĐANG THỰC THI & TỒN QUÁ KHỨ CHƯA XONG
    // ==========================================
    let currentActiveBacklogFilter = 'all';

    function resolveScheduleRefWo(item, allWos = AppState.wos || []) {
      if (!item) return null;
      const baseWo = String(item.woNumber || '').trim().replace(/-\d+$/, '');
      if (baseWo && Array.isArray(allWos)) {
        const found = allWos.find(w => w && String(w.woNumber || '').trim().replace(/-\d+$/, '') === baseWo);
        if (found) return found;
      }
      if (item.syncedStatus || item.syncedCutQty !== undefined) {
        const cutQty = Number(item.syncedCutQty) || 0;
        const totalQty = Number(item.syncedTotalQty) > 0 ? Number(item.syncedTotalQty) : (Number(item.pcs) || cutQty);
        const cutMeters = Number(item.syncedCutMeters) || 0;
        const cutPercent = item.syncedCutPercent !== undefined
          ? Number(item.syncedCutPercent) || 0
          : (totalQty > 0 ? Math.round((cutQty / totalQty) * 100) : 0);
        return {
          woNumber: baseWo || String(item.woNumber || '').trim(),
          pn: item.pn || '',
          cableCode: item.cableCode || '',
          line: item.line || '',
          qty: totalQty,
          totalMeters: Number(item.meters) || cutMeters,
          cutQty,
          cutMeters,
          cutPercent,
          status: item.syncedStatus || 'pending',
          lastCutDate: item.syncedLastCutDate || '',
          lastCutWorker: item.syncedLastCutWorker || '',
          lastCutShift: item.syncedLastCutShift || '',
          _fromScheduleSync: true
        };
      }
      return null;
    }
    window.resolveScheduleRefWo = resolveScheduleRefWo;

    function getTodayLocalIsoStr() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function getActiveBacklogEntries() {
      const todayStr = getTodayLocalIsoStr();
      const allSchedule = AppState.schedule || [];
      const allWos = AppState.wos || [];
      const allMachines = AppState.machines || [];
      const entries = [];

      allSchedule.forEach(item => {
        if (!item) return;
        const refWo = resolveScheduleRefWo(item, allWos);
        if (refWo && refWo.status === 'done') return;

        const itemDate = String(item.date || '').trim();
        const isPast = Boolean(itemDate && itemDate < todayStr);
        const isToday = itemDate === todayStr;
        const machine = allMachines.find(m => m.id === item.machineId);
        const machineName = machine ? machine.name : (item.machineId || 'Chưa rõ máy');
        const singleLen = Number(refWo?.length) || (item.meters && item.pcs ? Math.round((Number(item.meters) / Number(item.pcs)) * 10) / 10 : 10);
        const pcs = (item.pcs !== undefined && item.pcs !== null && Number(item.pcs) > 0) ? Number(item.pcs) : Math.max(1, Math.round(Number(item.meters) / singleLen)) || 1;
        const meters = Number(item.meters) || Math.round(pcs * singleLen * 10) / 10;
        const cutQty = refWo ? (Number(refWo.cutQty) || 0) : 0;
        const totalQty = refWo ? (Number(refWo.qty) || pcs) : pcs;
        const cutPercent = refWo ? (Number(refWo.cutPercent) || (totalQty > 0 ? Math.round((cutQty / totalQty) * 100) : 0)) : 0;
        const srcObj = refWo || { line: item.line || '' };
        const cat = getWoLineRemark(srcObj) || getWoLineCategory(srcObj);
        const rawLine = srcObj.line || cat;

        let displayDate = itemDate || 'Chưa gán ngày';
        if (isToday) displayDate = 'Hôm nay';
        else if (/^\d{4}-\d{2}-\d{2}$/.test(itemDate)) {
          const [, mm, dd] = itemDate.split('-');
          displayDate = `${dd}/${mm}`;
        }

        entries.push({
          item, refWo, isPast, isToday, itemDate, displayDate,
          machineName, pcs, meters, cutQty, totalQty, cutPercent, cat,
          cableCode: item.cableCode || refWo?.cableCode || '---',
          rawLine
        });
      });

      // Tồn quá khứ lên trước (cũ nhất trước), rồi tới hôm nay / tương lai
      entries.sort((a, b) => {
        if (a.isPast !== b.isPast) return a.isPast ? -1 : 1;
        if (a.itemDate !== b.itemDate) return (a.itemDate || '9999').localeCompare(b.itemDate || '9999');
        return String(a.item.shift || '').localeCompare(String(b.item.shift || ''));
      });
      return entries;
    }

    function updateActiveBacklogBadge() {
      const badge = document.getElementById('badgeActiveBacklogCount');
      if (!badge) return;
      const entries = getActiveBacklogEntries();
      const pastCount = entries.filter(e => e.isPast).length;
      badge.textContent = String(entries.length);
      badge.className = pastCount > 0
        ? 'px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white leading-none'
        : 'px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white leading-none';
      const btn = document.getElementById('btnOpenActiveBacklog');
      if (btn) {
        btn.title = pastCount > 0
          ? `Có ${pastCount} lệnh tồn từ ngày trước chưa xong (Tổng ${entries.length} lệnh đang thực thi)`
          : `Đang có ${entries.length} lệnh đang thực thi chưa hoàn thành`;
      }
    }
    window.updateActiveBacklogBadge = updateActiveBacklogBadge;

    function openActiveBacklogModal() {
      currentActiveBacklogFilter = 'all';
      const input = document.getElementById('inputSearchActiveBacklog');
      if (input) input.value = '';
      setActiveBacklogFilter('all');
      openModal('modalActiveBacklog');
      setTimeout(() => { if (input) input.focus(); }, 100);
    }
    window.openActiveBacklogModal = openActiveBacklogModal;

    function parseCutTimestampMs(dateStr) {
      const raw = String(dateStr || '').trim();
      if (!raw) return 0;
      // Google Sheet tiến độ thường lưu dạng M/D/YYYY H:MM:SS (vd: 12/3/2026 21:33:05)
      const usMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
      if (usMatch) {
        const p1 = Number(usMatch[1]);
        const p2 = Number(usMatch[2]);
        const yyyy = Number(usMatch[3]);
        const hh = Number(usMatch[4] || 0);
        const mm = Number(usMatch[5] || 0);
        const ss = Number(usMatch[6] || 0);
        // Nếu số đầu > 12 thì hiểu là DD/MM/YYYY, ngược lại M/D/YYYY
        const month = p1 > 12 ? p2 : p1;
        const day = p1 > 12 ? p1 : p2;
        return new Date(yyyy, month - 1, day, hh, mm, ss).getTime() || 0;
      }
      const parsed = Date.parse(raw);
      return Number.isFinite(parsed) ? parsed : 0;
    }

    function getRecentlyCompletedEntries() {
      const allWos = AppState.wos || [];
      const allSchedule = AppState.schedule || [];
      const allMachines = AppState.machines || [];
      const seen = new Set();
      const entries = [];

      allWos.forEach(wo => {
        if (!wo || wo.status !== 'done') return;
        const baseWo = String(wo.woNumber || '').trim().replace(/-\d+$/, '');
        if (!baseWo || seen.has(baseWo)) return;
        seen.add(baseWo);

        // Tìm thẻ lịch gần nhất của WO này (nếu có treo trên máy)
        const matchingCards = allSchedule.filter(s => String(s.woNumber || '').trim().replace(/-\d+$/, '') === baseWo);
        matchingCards.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const latestCard = matchingCards[0] || null;
        const machine = latestCard ? allMachines.find(m => m.id === latestCard.machineId) : null;

        let displaySchDate = '';
        if (latestCard?.date && /^\d{4}-\d{2}-\d{2}$/.test(latestCard.date)) {
          const [, mm, dd] = latestCard.date.split('-');
          displaySchDate = `${dd}/${mm}`;
        }

        const cutTs = parseCutTimestampMs(wo.lastCutDate);
        const fallbackTs = latestCard?.date ? (Date.parse(latestCard.date) || 0) : 0;

        entries.push({
          wo,
          latestCard,
          machineName: machine ? machine.name : (latestCard?.machineId || ''),
          displaySchDate,
          lastCutDate: wo.lastCutDate || '',
          lastCutWorker: wo.lastCutWorker || '',
          lastCutShift: wo.lastCutShift || '',
          sortTs: cutTs || fallbackTs,
          hasCutTimestamp: cutTs > 0,
          cat: getWoLineRemark(wo) || getWoLineCategory(wo),
          rawLine: wo.line || '',
          cableCode: wo.cableCode || latestCard?.cableCode || '---',
          cutQty: Number(wo.cutQty) || Number(wo.qty) || 0,
          totalQty: Number(wo.qty) || 0,
          cutMeters: Number(wo.cutMeters) || Number(wo.totalMeters) || 0
        });
      });

      // Bổ sung các WO đã cắt xong nhưng đã bị gỡ khỏi Plan Sheet (lưu trên thẻ lịch)
      allSchedule.forEach(item => {
        if (!item || item.syncedStatus !== 'done') return;
        const baseWo = String(item.woNumber || '').trim().replace(/-\d+$/, '');
        if (!baseWo || seen.has(baseWo)) return;
        seen.add(baseWo);

        const matchingCards = allSchedule.filter(s => String(s.woNumber || '').trim().replace(/-\d+$/, '') === baseWo);
        matchingCards.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const latestCard = matchingCards[0] || item;
        const machine = latestCard ? allMachines.find(m => m.id === latestCard.machineId) : null;
        const virtualWo = resolveScheduleRefWo(latestCard, []);
        if (!virtualWo) return;

        let displaySchDate = '';
        if (latestCard?.date && /^\d{4}-\d{2}-\d{2}$/.test(latestCard.date)) {
          const [, mm, dd] = latestCard.date.split('-');
          displaySchDate = `${dd}/${mm}`;
        }

        const cutTs = parseCutTimestampMs(virtualWo.lastCutDate);
        const fallbackTs = latestCard?.date ? (Date.parse(latestCard.date) || 0) : 0;

        entries.push({
          wo: virtualWo,
          latestCard,
          machineName: machine ? machine.name : (latestCard?.machineId || ''),
          displaySchDate,
          lastCutDate: virtualWo.lastCutDate || '',
          lastCutWorker: virtualWo.lastCutWorker || '',
          lastCutShift: virtualWo.lastCutShift || '',
          sortTs: cutTs || fallbackTs,
          hasCutTimestamp: cutTs > 0,
          cat: getWoLineRemark(virtualWo) || getWoLineCategory(virtualWo),
          rawLine: virtualWo.line || '',
          cableCode: virtualWo.cableCode || latestCard?.cableCode || '---',
          cutQty: Number(virtualWo.cutQty) || Number(virtualWo.qty) || 0,
          totalQty: Number(virtualWo.qty) || 0,
          cutMeters: Number(virtualWo.cutMeters) || Number(virtualWo.totalMeters) || 0
        });
      });

      // Mới hoàn thành nhất lên đầu
      entries.sort((a, b) => {
        if (a.hasCutTimestamp !== b.hasCutTimestamp) return a.hasCutTimestamp ? -1 : 1;
        return b.sortTs - a.sortTs;
      });
      return entries;
    }

    function setActiveBacklogFilter(filter) {
      currentActiveBacklogFilter = filter;
      const styles = {
        all: ['btnBacklogFilterAll', 'bg-blue-600 text-white', 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'],
        past: ['btnBacklogFilterPast', 'bg-rose-600 text-white shadow-xs', 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70'],
        current: ['btnBacklogFilterCurrent', 'bg-amber-600 text-white shadow-xs', 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70'],
        done: ['btnBacklogFilterDone', 'bg-emerald-600 text-white shadow-xs', 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70']
      };
      Object.entries(styles).forEach(([key, [id, activeCls, idleCls]]) => {
        const btn = document.getElementById(id);
        if (btn) btn.className = `px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${key === filter ? activeCls : idleCls}`;
      });
      renderActiveBacklogList();
    }
    window.setActiveBacklogFilter = setActiveBacklogFilter;

    function renderActiveBacklogList() {
      const container = document.getElementById('activeBacklogList');
      if (!container) return;

      const allEntries = getActiveBacklogEntries();
      const pastEntries = allEntries.filter(e => e.isPast);
      const currentEntries = allEntries.filter(e => !e.isPast);
      const doneEntries = getRecentlyCompletedEntries();

      const cAll = document.getElementById('cntBacklogAll'); if (cAll) cAll.textContent = allEntries.length;
      const cPast = document.getElementById('cntBacklogPast'); if (cPast) cPast.textContent = pastEntries.length;
      const cCur = document.getElementById('cntBacklogCurrent'); if (cCur) cCur.textContent = currentEntries.length;
      const cDone = document.getElementById('cntBacklogDone'); if (cDone) cDone.textContent = doneEntries.length;

      const q = (document.getElementById('inputSearchActiveBacklog')?.value || '').trim().toLowerCase();
      const catColors = {
        F1: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
        F2: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
        F3: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300'
      };

      // Tab 🟢 Vừa hoàn thành (sắp xếp theo ngày giờ cắt mới nhất từ Google Sheet)
      if (currentActiveBacklogFilter === 'done') {
        const filteredDone = doneEntries.filter(e => {
          if (!q) return true;
          const hay = `${e.wo.woNumber} ${e.cableCode} ${e.wo.pn || ''} ${e.machineName} ${e.lastCutDate} ${e.lastCutWorker} ${e.cat} ${e.rawLine}`.toLowerCase();
          return hay.includes(q);
        });
        if (filteredDone.length === 0) {
          container.innerHTML = `<div class="py-10 text-center text-xs text-slate-400 dark:text-slate-500">Chưa có lệnh hoàn thành nào khớp tìm kiếm.</div>`;
          return;
        }
        const rowsHtml = filteredDone.slice(0, 60).map(e => {
          const lineTag = e.cat ? `<span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold border ${getWoLineBadgeClass(e.cat)}" title="${escapeHtml(e.rawLine || e.cat)}">${escapeHtml(e.cat)}</span>` : '';
          const timeTag = e.lastCutDate
            ? `<span class="font-mono font-bold px-2 py-0.5 rounded-md border bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/80">🕒 ${escapeHtml(e.lastCutDate)}</span>`
            : `<span class="font-mono px-2 py-0.5 rounded-md border bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">Chưa có giờ cắt</span>`;
          const workerTag = e.lastCutWorker ? `<span class="font-mono text-slate-500 dark:text-slate-400">👤 ${escapeHtml(e.lastCutWorker)}</span>` : '';
          const locTag = e.latestCard
            ? `<span class="font-mono text-slate-500 dark:text-slate-400">· ${escapeHtml(e.displaySchDate || '')} ${escapeHtml(e.machineName)} ${escapeHtml(e.latestCard.shift || '')}</span>`
            : '';
          const jumpBtn = e.latestCard
            ? `<button type="button" onclick="jumpToScheduledItem('${escapeHtml(e.latestCard.id)}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors whitespace-nowrap">📍 Đi tới ca</button>`
            : '';

          return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/15">
              <div class="space-y-1.5 min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="font-mono font-black text-sm text-slate-900 dark:text-white">WO ${escapeHtml(e.wo.woNumber)}</span>
                  ${lineTag}
                  <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">✓ Đã cắt đủ (${e.cutQty}/${e.totalQty}s)</span>
                </div>
                <div class="flex items-center gap-2 flex-wrap text-[11px]">
                  ${timeTag}
                  <span class="font-mono font-bold text-blue-700 dark:text-sky-300">${escapeHtml(e.cableCode)}</span>
                  <span class="font-mono text-slate-600 dark:text-slate-300 font-semibold">${Number(e.cutMeters).toLocaleString('vi-VN')}m</span>
                  ${workerTag}
                  ${locTag}
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${jumpBtn}
              </div>
            </div>
          `;
        }).join('');

        container.innerHTML = `
          <div class="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 pt-1">
            <span>🟢 Vừa hoàn thành — xếp theo ngày giờ cắt mới nhất (${filteredDone.length})</span>
            <span class="flex-1 h-px bg-emerald-200/70 dark:bg-emerald-900/50"></span>
          </div>
          ${rowsHtml}
        `;
        return;
      }

      const filtered = allEntries.filter(e => {
        if (currentActiveBacklogFilter === 'past' && !e.isPast) return false;
        if (currentActiveBacklogFilter === 'current' && e.isPast) return false;
        if (!q) return true;
        const hay = `${e.item.woNumber} ${e.cableCode} ${e.item.pn || e.refWo?.pn || ''} ${e.machineName} ${e.item.shift || ''} ${e.displayDate} ${e.cat} ${e.rawLine}`.toLowerCase();
        return hay.includes(q);
      });

      if (filtered.length === 0) {
        container.innerHTML = `<div class="py-10 text-center text-xs text-slate-400 dark:text-slate-500">Không có lệnh nào phù hợp bộ lọc hiện tại.</div>`;
        return;
      }

      const isAdmin = Boolean(AppState.currentUser && AppState.currentUser.role === 'admin');

      const renderRow = (e) => {
        const lineTag = e.cat ? `<span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold border ${getWoLineBadgeClass(e.cat)}" title="${escapeHtml(e.rawLine || e.cat)}">${escapeHtml(e.cat)}</span>` : '';
        const progTag = e.cutQty > 0
          ? `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">⏳ Dở ${e.cutQty}/${e.totalQty}s (${e.cutPercent}%)</span>`
          : `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">⚪ Chưa cắt 0/${e.totalQty}s</span>`;
        const locCls = e.isPast
          ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80'
          : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80';
        const rowBorder = e.isPast
          ? 'border-rose-200/90 dark:border-rose-900/70 bg-rose-50/30 dark:bg-rose-950/15'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40';
        const moveBtn = (isAdmin && e.isPast)
          ? `<button type="button" onclick="moveBacklogItemToToday('${escapeHtml(e.item.id)}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors whitespace-nowrap" title="Dời lệnh này về ngày hôm nay (giữ nguyên máy & ca)">⏩ Dời Hôm nay</button>`
          : '';

        return `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl border ${rowBorder}">
            <div class="space-y-1.5 min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-mono font-black text-sm text-slate-900 dark:text-white">WO ${escapeHtml(e.item.woNumber)}</span>
                ${lineTag}
                ${progTag}
              </div>
              <div class="flex items-center gap-2 flex-wrap text-[11px]">
                <span class="font-mono font-bold px-2 py-0.5 rounded-md border ${locCls}">📅 ${escapeHtml(e.displayDate)} · ${escapeHtml(e.machineName)} · ${escapeHtml(e.item.shift || 'Ca 1')}</span>
                <span class="font-mono font-bold text-blue-700 dark:text-sky-300">${escapeHtml(e.cableCode)}</span>
                <span class="font-mono text-slate-600 dark:text-slate-300 font-semibold">${e.pcs}s (${Number(e.meters).toLocaleString('vi-VN')}m)</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="jumpToScheduledItem('${escapeHtml(e.item.id)}')" class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors whitespace-nowrap">📍 Đi tới ca</button>
              ${moveBtn}
            </div>
          </div>
        `;
      };

      const pastFiltered = filtered.filter(e => e.isPast);
      const curFiltered = filtered.filter(e => !e.isPast);
      let html = '';

      if (pastFiltered.length > 0) {
        html += `
          <div class="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 pt-1">
            <span>🔴 Tồn từ ngày trước — chưa hoàn thành (${pastFiltered.length})</span>
            <span class="flex-1 h-px bg-rose-200/70 dark:bg-rose-900/50"></span>
          </div>
          ${pastFiltered.map(renderRow).join('')}
        `;
      }
      if (curFiltered.length > 0) {
        html += `
          <div class="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 pt-2">
            <span>🟡 Đang thực thi hôm nay / sắp tới (${curFiltered.length})</span>
            <span class="flex-1 h-px bg-slate-200 dark:bg-slate-800"></span>
          </div>
          ${curFiltered.map(renderRow).join('')}
        `;
      }
      container.innerHTML = html;
    }
    window.renderActiveBacklogList = renderActiveBacklogList;

    function jumpToScheduledItem(scheduleId) {
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      if (!item) return;

      if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        const [y, m, d] = item.date.split('-').map(Number);
        const targetDate = new Date(y, m - 1, d);
        targetDate.setHours(0, 0, 0, 0);
        const baseMonday = getScheduleWeekInfo(0).monday;
        const diffDays = Math.round((targetDate.getTime() - baseMonday.getTime()) / 86400000);
        const weekOffset = Math.floor(diffDays / 7);
        const dayIndex = Math.min(6, Math.max(1, diffDays - weekOffset * 7 + 1));
        AppState.weekOffset = weekOffset;
        AppState.selectedDayIndex = dayIndex;
      } else if (item.dayIndex) {
        AppState.weekOffset = Number(item.weekOffset) || 0;
        AppState.selectedDayIndex = Number(item.dayIndex);
      }

      AppState.scheduleViewMode = 'today_3shifts';
      if (!AppState.collapsedMachines) AppState.collapsedMachines = {};
      AppState.collapsedMachines[item.machineId] = false;
      if (!AppState.collapsedShifts) AppState.collapsedShifts = {};
      if (item.date) {
        AppState.collapsedShifts[`${item.machineId}_${item.date}_${item.shift || 'Ca 1'}`] = false;
      }

      closeModal('modalActiveBacklog');
      saveLocalState();
      renderScheduleGrid();

      setTimeout(() => {
        const cardEl = document.querySelector(`[data-schedule-id="${scheduleId}"]`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          cardEl.classList.add('ring-4', 'ring-amber-400', 'ring-offset-2');
          setTimeout(() => cardEl.classList.remove('ring-4', 'ring-amber-400', 'ring-offset-2'), 2000);
        } else if (typeof scrollToMachine === 'function') {
          scrollToMachine(item.machineId);
        }
      }, 120);
    }
    window.jumpToScheduledItem = jumpToScheduledItem;

    function moveBacklogItemToToday(scheduleId) {
      if (!AppState.currentUser || AppState.currentUser.role !== 'admin') {
        showToast('Chỉ Admin mới có quyền dời lịch!', '⚠️');
        return;
      }
      const item = (AppState.schedule || []).find(s => s.id === scheduleId);
      if (!item) return;

      const weekInfo = getScheduleWeekInfo(0);
      const todayObj = weekInfo.days.find(d => d.index === weekInfo.todayIndex) || weekInfo.days[0];
      if (!todayObj) return;

      if (typeof pushUndoState === 'function') pushUndoState(`Dời WO ${item.woNumber} sang hôm nay`);
      item.date = todayObj.fullDateStr;
      item.dayIndex = todayObj.index;
      item.weekOffset = 0;

      saveState();
      renderActiveBacklogList();
      showToast(`Đã dời WO ${item.woNumber} sang Hôm nay (${todayObj.dateStr} · ${item.shift || 'Ca 1'})!`, '⏩');
    }
    window.moveBacklogItemToToday = moveBacklogItemToToday;

    function updateBomBadges() {
      const cnt = Object.keys(AppState.bomData || DEFAULT_BOM_DATA || {}).length;
      const b1 = document.getElementById('badgeBomCount'); if (b1) b1.textContent = cnt.toLocaleString();
      const b2 = document.getElementById('badgeBomCountWo'); if (b2) b2.textContent = cnt.toLocaleString();
      const b3 = document.getElementById('bomModalTotalCount'); if (b3) b3.textContent = cnt.toLocaleString();
    }

    function openAddWOModal() {
      try {
        const editId = document.getElementById('editWoId'); if (editId) editId.value = '';
        const title = document.getElementById('modalWOTitle'); if (title) title.textContent = 'Thêm Lệnh Cắt Cáp (WO)';
        const searchF1 = document.getElementById('inputSearchF1'); if (searchF1) searchF1.value = '';
        const preview = document.getElementById('boxF1Preview'); if (preview) preview.classList.add('hidden');
        const woNum = document.getElementById('inputWoNumber'); if (woNum) woNum.value = '';
        const woPn = document.getElementById('inputWoPN'); if (woPn) woPn.value = '';
        const woLen = document.getElementById('inputWoLength'); if (woLen) woLen.value = '10';
        const woQty = document.getElementById('inputWoQty'); if (woQty) woQty.value = '1000';
        const woDue = document.getElementById('inputWoDueDate'); if (woDue) woDue.value = new Date().toISOString().split('T')[0];
        if (typeof renderCableDropdowns === 'function') renderCableDropdowns();
        if (typeof calcTotalMeters === 'function') calcTotalMeters();
        openModal('modalAddWO');
      } catch (err) {
        console.error('Loi khi mo modal them WO:', err);
        openModal('modalAddWO');
      }
    }
    function editWO(id) {
      const wo = AppState.wos.find(w => w.id === id); if (!wo) return;
      document.getElementById('editWoId').value = wo.id; document.getElementById('modalWOTitle').textContent = `Sửa Lệnh Cắt ${wo.woNumber}`;
      document.getElementById('inputSearchF1').value = ''; document.getElementById('boxF1Preview').classList.add('hidden');
      document.getElementById('inputWoNumber').value = wo.woNumber; document.getElementById('inputWoPN').value = wo.pn;
      document.getElementById('inputWoCableSelect').value = wo.cableCode; document.getElementById('inputWoLength').value = wo.length; document.getElementById('inputWoQty').value = wo.qty;
      document.getElementById('inputWoDueDate').value = wo.dueDate || '';
      calcTotalMeters(); openModal('modalAddWO');
    }
    async function deleteWO(id) {
      const wo = AppState.wos.find(w => w.id === id);
      if (!wo) return;
      const ok = await openConfirmDialog({
        title: `Xóa Lệnh Cắt: WO ${wo.woNumber}`,
        subtitle: `Bạn có chắc muốn xóa lệnh cắt WO ${wo.woNumber} khỏi danh sách?`,
        itemHtml: `
          <div class="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div class="flex items-center justify-between font-mono font-bold text-slate-900 dark:text-white">
              <span>WO ${escapeHtml(wo.woNumber)}</span>
              <span class="text-blue-700 dark:text-sky-300">${Number(wo.totalMeters).toLocaleString()}m</span>
            </div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400">P/N: ${escapeHtml(wo.pn || '---')} • Mã cáp: ${escapeHtml(wo.cableCode)} • SL: ${wo.qty} pcs</div>
          </div>
        `,
        confirmText: '🗑️ Xác Nhận Xóa Lệnh',
        confirmIcon: '📄',
        confirmType: 'danger'
      });
      if (!ok) return;
      AppState.wos = AppState.wos.filter(w => w.id !== id);
      saveState();
      renderWOTable();
      updateKPIs();
      showToast(`Đã xóa lệnh WO ${wo.woNumber}`, '🗑️');
    }
    function saveNewWO() {
      const id = document.getElementById('editWoId').value; const woNum = document.getElementById('inputWoNumber').value.trim();
      const pn = document.getElementById('inputWoPN').value.trim(); const cableCode = document.getElementById('inputWoCableSelect').value;
      const len = Number(document.getElementById('inputWoLength').value) || 0; const qty = Number(document.getElementById('inputWoQty').value) || 0;
      const dueDate = document.getElementById('inputWoDueDate').value; const total = Math.round(len * qty * 10) / 10;
      if (!woNum || total <= 0) { alert('Vui lòng nhập mã WO và số lượng hợp lệ!'); return; }
      if (id) {
        const idx = AppState.wos.findIndex(w => w.id === id);
        if (idx >= 0) { AppState.wos[idx] = { ...AppState.wos[idx], woNumber: woNum, pn, cableCode, length: len, qty, totalMeters: total, dueDate }; showToast(`Đã cập nhật WO ${woNum}`, '✓'); }
      } else {
        AppState.wos.push({ id: 'wo_' + Date.now(), woNumber: woNum, pn: pn, cableCode: cableCode, length: len, qty: qty, totalMeters: total, cutMeters: 0, status: 'pending', dueDate: dueDate });
        showToast(`Đã thêm WO ${woNum} (${total.toLocaleString()}m)`, '✓');
      }
      saveState(); closeModal('modalAddWO');
    }
