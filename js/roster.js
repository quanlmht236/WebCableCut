// ==========================================
// LỊCH ĐI CA NHÂN VIÊN (TUẦN / THÁNG)
// ==========================================
(() => {
  const ROSTER_SHIFTS = [
    { code: 'C1',  label: 'Ca 1',       short: 'C1',  desc: '06:00 – 14:00', cellCls: 'bg-amber-100/90 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-500/50' },
    { code: 'C2',  label: 'Ca 2',       short: 'C2',  desc: '14:00 – 22:00', cellCls: 'bg-blue-100/90 dark:bg-sky-500/25 text-blue-900 dark:text-sky-200 border-blue-300 dark:border-sky-500/50' },
    { code: 'C3',  label: 'Ca 3',       short: 'C3',  desc: '22:00 – 06:00', cellCls: 'bg-purple-100/90 dark:bg-violet-500/25 text-purple-900 dark:text-violet-200 border-purple-300 dark:border-violet-500/50' },
    { code: 'HC',  label: 'Hành chính', short: 'HC',  desc: '07:30 – 16:30', cellCls: 'bg-emerald-100/90 dark:bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/50' },
    { code: 'OFF', label: 'Nghỉ (OFF)', short: 'OFF', desc: 'Nghỉ định kỳ',  cellCls: 'bg-slate-200/80 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
    { code: 'P',   label: 'Phép (P)',   short: 'P',   desc: 'Nghỉ phép',     cellCls: 'bg-rose-100/90 dark:bg-rose-500/25 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/50' }
  ];
  const SHIFT_MAP = Object.fromEntries(ROSTER_SHIFTS.map(s => [s.code, s]));
  const CYCLE_ORDER = ['', 'C1', 'C2', 'C3', 'HC', 'OFF', 'P'];
  const ROTATE_NEXT = { C1: 'C2', C2: 'C3', C3: 'C1', HC: 'HC', OFF: 'OFF', P: '' };

  let rosterViewMode = 'week'; // 'week' | 'month'
  let rosterWeekOffset = 0;    // 0 = tuần hiện tại
  let rosterMonthOffset = 0;   // 0 = tháng hiện tại
  let rosterActiveBrush = 'CYCLE'; // 'CYCLE' | 'C1' | 'C2' | 'C3' | 'HC' | 'OFF' | 'P' | ''

  function isRosterAdmin() {
    return Boolean(typeof AppState !== 'undefined' && AppState.currentUser && AppState.currentUser.role === 'admin');
  }

  function toISODate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getTodayISO() {
    return toISODate(new Date());
  }

  function getMondayOfWeek(offsetWeeks = 0) {
    const now = new Date();
    const day = now.getDay(); // 0=CN, 1=T2..6=T7
    const diffToMon = (day === 0 ? -6 : 1 - day) + offsetWeeks * 7;
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    return mon;
  }

  function getISOWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function getActiveDates() {
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const todayISO = getTodayISO();
    if (rosterViewMode === 'month') {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth() + rosterMonthOffset, 1);
      const year = first.getFullYear();
      const month = first.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const dates = [];
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        const iso = toISODate(d);
        dates.push({
          iso,
          dayNum: day,
          monthNum: month + 1,
          dow: d.getDay(),
          dowLabel: dayNames[d.getDay()],
          isSunday: d.getDay() === 0,
          isToday: iso === todayISO
        });
      }
      return {
        dates,
        title: `Tháng ${String(month + 1).padStart(2, '0')}/${year}`,
        sub: `${daysInMonth} ngày`
      };
    }

    const mon = getMondayOfWeek(rosterWeekOffset);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      const iso = toISODate(d);
      dates.push({
        iso,
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        dow: d.getDay(),
        dowLabel: dayNames[d.getDay()],
        isSunday: d.getDay() === 0,
        isToday: iso === todayISO
      });
    }
    const sun = dates[6];
    return {
      dates,
      title: `Tuần ${getISOWeekNumber(mon)} (${String(dates[0].dayNum).padStart(2, '0')}/${String(dates[0].monthNum).padStart(2, '0')} – ${String(sun.dayNum).padStart(2, '0')}/${String(sun.monthNum).padStart(2, '0')}/${mon.getFullYear()})`,
      sub: 'Thứ 2 – Chủ Nhật'
    };
  }

  function getStaffList() {
    if (!Array.isArray(AppState.staffList) || AppState.staffList.length === 0) {
      AppState.staffList = JSON.parse(JSON.stringify(window.DEFAULT_STAFF_LIST || []));
    }
    return AppState.staffList;
  }

  function getRosterShift(dateISO, staffCode) {
    return (AppState.staffRoster && AppState.staffRoster[dateISO] && AppState.staffRoster[dateISO][staffCode]) || '';
  }

  function setRosterShiftValue(dateISO, staffCode, shiftCode) {
    if (!AppState.staffRoster || typeof AppState.staffRoster !== 'object') AppState.staffRoster = {};
    if (!shiftCode) {
      if (AppState.staffRoster[dateISO]) {
        delete AppState.staffRoster[dateISO][staffCode];
        if (Object.keys(AppState.staffRoster[dateISO]).length === 0) {
          delete AppState.staffRoster[dateISO];
        }
      }
      return;
    }
    if (!AppState.staffRoster[dateISO] || typeof AppState.staffRoster[dateISO] !== 'object') {
      AppState.staffRoster[dateISO] = {};
    }
    AppState.staffRoster[dateISO][staffCode] = shiftCode;
  }

  function setRosterViewMode(mode) {
    rosterViewMode = mode === 'month' ? 'month' : 'week';
    renderRoster();
  }

  function shiftRosterPeriod(delta) {
    if (rosterViewMode === 'month') rosterMonthOffset += delta;
    else rosterWeekOffset += delta;
    renderRoster();
  }

  function resetRosterToCurrent() {
    rosterWeekOffset = 0;
    rosterMonthOffset = 0;
    renderRoster();
  }

  function setRosterBrush(brush) {
    rosterActiveBrush = brush;
    renderRosterBrushBar();
  }

  function onRosterCellClick(dateISO, staffCode) {
    if (!isRosterAdmin()) return;
    const current = getRosterShift(dateISO, staffCode);
    let next = '';
    if (rosterActiveBrush === 'CYCLE') {
      const idx = CYCLE_ORDER.indexOf(current);
      next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    } else if (rosterActiveBrush === '') {
      next = '';
    } else {
      // Nếu ô đã đúng ca đang chọn cọ -> bấm lần nữa để bỏ trống cho nhanh
      next = current === rosterActiveBrush ? '' : rosterActiveBrush;
    }
    setRosterShiftValue(dateISO, staffCode, next);
    saveState();
  }

  function quickFillStaffWeek(staffCode) {
    if (!isRosterAdmin()) return;
    const shift = (rosterActiveBrush !== 'CYCLE' && rosterActiveBrush !== '') ? rosterActiveBrush : 'C1';
    const { dates } = getActiveDates();
    dates.forEach(d => {
      if (!d.isSunday) {
        setRosterShiftValue(d.iso, staffCode, shift);
      }
    });
    saveState();
    showToast(`Đã điền ${SHIFT_MAP[shift]?.label || shift} (T2–T7) cho ${staffCode}`, '✓');
  }

  function assignGroupShiftForPeriod() {
    if (!isRosterAdmin()) return;
    const group = document.getElementById('rosterQuickGroup')?.value || '';
    const shift = document.getElementById('rosterQuickShift')?.value || '';
    const includeSun = Boolean(document.getElementById('rosterQuickIncludeSun')?.checked);
    if (!group) { showToast('Vui lòng chọn tổ!', '⚠️'); return; }
    const members = getStaffList().filter(s => s.group === group);
    if (members.length === 0) return;

    const { dates } = getActiveDates();
    dates.forEach(d => {
      if (d.isSunday && !includeSun) return;
      members.forEach(m => {
        setRosterShiftValue(d.iso, m.code, shift);
      });
    });
    saveState();
    const label = shift ? (SHIFT_MAP[shift]?.label || shift) : 'Xóa trống';
    showToast(`Đã gán "${label}" cho ${members.length} NV tổ ${group} (${includeSun ? 'T2–CN' : 'T2–T7'})`, '👥');
  }

  function copyOrRotatePrevWeek(rotate = false) {
    if (!isRosterAdmin()) return;
    if (rosterViewMode !== 'week') {
      showToast('Hãy chuyển sang chế độ "Theo Tuần" để copy/xoay từ tuần trước!', 'ℹ️');
      return;
    }
    const prevMon = getMondayOfWeek(rosterWeekOffset - 1);
    const curMon = getMondayOfWeek(rosterWeekOffset);
    const staff = getStaffList();
    let count = 0;

    for (let i = 0; i < 7; i++) {
      const prevISO = toISODate(new Date(prevMon.getFullYear(), prevMon.getMonth(), prevMon.getDate() + i));
      const curISO = toISODate(new Date(curMon.getFullYear(), curMon.getMonth(), curMon.getDate() + i));
      staff.forEach(m => {
        const prevShift = getRosterShift(prevISO, m.code);
        if (!prevShift) return;
        const nextShift = rotate ? (ROTATE_NEXT[prevShift] ?? prevShift) : prevShift;
        if (nextShift) {
          setRosterShiftValue(curISO, m.code, nextShift);
          count++;
        }
      });
    }
    if (count === 0) {
      showToast('Tuần trước chưa có lịch ca nào để sao chép!', 'ℹ️');
      return;
    }
    saveState();
    showToast(rotate
      ? `Đã xoay ca tự động (C1→C2→C3) từ tuần trước sang tuần này (${count} ô)!`
      : `Đã sao chép lịch từ tuần trước sang tuần này (${count} ô)!`, '🔄');
  }

  function exportRosterExcel() {
    if (typeof XLSX === 'undefined') {
      alert('Chưa tải được thư viện xuất Excel (XLSX). Hãy tải lại trang!');
      return;
    }
    const { dates, title } = getActiveDates();
    const staff = getFilteredStaff();
    const headers = ['Mã NV', 'Họ Tên', 'Tổ', ...dates.map(d => `${d.dowLabel} ${String(d.dayNum).padStart(2, '0')}/${String(d.monthNum).padStart(2, '0')}`), 'Tổng công'];
    const rows = [headers];

    staff.forEach(m => {
      let workDays = 0;
      const cols = dates.map(d => {
        const s = getRosterShift(d.iso, m.code);
        if (s && s !== 'OFF' && s !== 'P') workDays++;
        return s || '';
      });
      rows.push([m.code, m.name, m.group, ...cols, workDays]);
    });

    // Dòng tổng nhân sự theo từng ca mỗi ngày
    ['C1', 'C2', 'C3', 'HC', 'OFF', 'P'].forEach(sc => {
      const counts = dates.map(d => staff.reduce((sum, m) => sum + (getRosterShift(d.iso, m.code) === sc ? 1 : 0), 0));
      rows.push(['', `Tổng ${SHIFT_MAP[sc].label}`, '', ...counts, '']);
    });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'LichDiCa');
    const safeName = title.replace(/[^a-zA-Z0-9_-]+/g, '_');
    XLSX.writeFile(wb, `Lich_Di_Ca_${safeName}.xlsx`);
    showToast('Đã xuất file Excel lịch đi ca!', '📥');
  }

  function getFilteredStaff() {
    const groupFilter = document.getElementById('rosterFilterGroup')?.value || 'ALL';
    const kw = (document.getElementById('rosterSearchInput')?.value || '').trim().toLowerCase();
    return getStaffList().filter(m => {
      if (groupFilter !== 'ALL' && m.group !== groupFilter) return false;
      if (kw) {
        const hay = `${m.code} ${m.name} ${m.group}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function populateGroupDropdowns() {
    const groups = Array.from(new Set(getStaffList().map(m => m.group).filter(Boolean)));
    const filterSel = document.getElementById('rosterFilterGroup');
    if (filterSel) {
      const prev = filterSel.value || 'ALL';
      filterSel.innerHTML = '<option value="ALL">-- Tất cả tổ (' + getStaffList().length + ' NV) --</option>' +
        groups.map(g => {
          const cnt = getStaffList().filter(m => m.group === g).length;
          return `<option value="${escapeHtml(g)}">${escapeHtml(g)} (${cnt} NV)</option>`;
        }).join('');
      if (Array.from(filterSel.options).some(o => o.value === prev)) filterSel.value = prev;
    }

    const quickSel = document.getElementById('rosterQuickGroup');
    if (quickSel) {
      const prev = quickSel.value;
      quickSel.innerHTML = groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
      if (prev && Array.from(quickSel.options).some(o => o.value === prev)) quickSel.value = prev;
    }
  }

  function renderRosterBrushBar() {
    const bar = document.getElementById('rosterBrushBar');
    if (!bar) return;
    const brushes = [
      { id: 'CYCLE', label: '👆 Bấm xoay vòng', cls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600' },
      ...ROSTER_SHIFTS.map(s => ({ id: s.code, label: `${s.short} · ${s.label}`, cls: s.cellCls })),
      { id: '', label: '🧹 Tẩy ô', cls: 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800' }
    ];
    bar.innerHTML = brushes.map(b => {
      const active = rosterActiveBrush === b.id;
      return `
        <button type="button" onclick="setRosterBrush('${b.id}')"
          class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer whitespace-nowrap ${b.cls} ${active ? 'ring-2 ring-blue-500 scale-[1.03] shadow-sm' : 'opacity-75 hover:opacity-100'}">
          ${b.label}
        </button>
      `;
    }).join('');
  }

  function renderRoster() {
    const container = document.getElementById('rosterTableContainer');
    if (!container) return;

    populateGroupDropdowns();
    renderRosterBrushBar();

    const admin = isRosterAdmin();
    const { dates, title } = getActiveDates();
    const titleEl = document.getElementById('rosterPeriodTitle');
    if (titleEl) titleEl.textContent = title;

    const btnW = document.getElementById('btnRosterViewWeek');
    const btnM = document.getElementById('btnRosterViewMonth');
    const activeTabCls = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-xs cursor-pointer transition-all';
    const idleTabCls = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer transition-all';
    if (btnW) btnW.className = rosterViewMode === 'week' ? activeTabCls : idleTabCls;
    if (btnM) btnM.className = rosterViewMode === 'month' ? activeTabCls : idleTabCls;

    const staff = getFilteredStaff();
    const badgeEl = document.getElementById('badgeRosterCount');
    if (badgeEl) badgeEl.textContent = `${getStaffList().length} NV`;

    // KPI hôm nay (đếm số người đi từng ca trong hôm nay)
    const todayISO = getTodayISO();
    const allStaff = getStaffList();
    const todayCounts = { C1: 0, C2: 0, C3: 0, HC: 0, OFF: 0 };
    allStaff.forEach(m => {
      const s = getRosterShift(todayISO, m.code);
      if (s === 'C1') todayCounts.C1++;
      else if (s === 'C2') todayCounts.C2++;
      else if (s === 'C3') todayCounts.C3++;
      else if (s === 'HC') todayCounts.HC++;
      else if (s === 'OFF' || s === 'P') todayCounts.OFF++;
    });
    const setKpi = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setKpi('kpiRosterC1', todayCounts.C1);
    setKpi('kpiRosterC2', todayCounts.C2);
    setKpi('kpiRosterC3', todayCounts.C3);
    setKpi('kpiRosterHC', todayCounts.HC);

    const isMonth = rosterViewMode === 'month';
    const cellW = isMonth ? 'min-w-[44px] w-[44px]' : 'min-w-[82px]';

    const headDaysHtml = dates.map(d => `
      <th class="px-1.5 py-2 text-center border-b border-l border-slate-200 dark:border-slate-700/80 ${cellW} ${d.isToday ? 'bg-blue-50/90 dark:bg-sky-900/40 text-blue-700 dark:text-sky-300' : (d.isSunday ? 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300' : '')}">
        <div class="text-[10px] font-bold uppercase">${d.dowLabel}</div>
        <div class="font-mono font-extrabold text-xs">${String(d.dayNum).padStart(2, '0')}/${String(d.monthNum).padStart(2, '0')}</div>
      </th>
    `).join('');

    // Nhóm nhân viên theo Tổ để hiển thị phân tách trực quan
    const groupOrder = Array.from(new Set(staff.map(m => m.group)));
    let bodyHtml = '';

    if (staff.length === 0) {
      bodyHtml = `<tr><td colspan="${dates.length + 3}" class="text-center py-8 text-xs text-slate-400">Không có nhân viên phù hợp bộ lọc.</td></tr>`;
    } else {
      groupOrder.forEach(groupName => {
        const members = staff.filter(m => m.group === groupName);
        bodyHtml += `
          <tr class="bg-slate-100/80 dark:bg-slate-800/70">
            <td colspan="${dates.length + 3}" class="px-3 py-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 tracking-wide">
              🏷️ ${escapeHtml(groupName)} <span class="font-normal text-slate-400">(${members.length} người)</span>
            </td>
          </tr>
        `;
        members.forEach(m => {
          let workDays = 0;
          const shiftSummary = { C1: 0, C2: 0, C3: 0, HC: 0 };
          const cellsHtml = dates.map(d => {
            const sc = getRosterShift(d.iso, m.code);
            if (sc && sc !== 'OFF' && sc !== 'P') {
              workDays++;
              if (shiftSummary[sc] !== undefined) shiftSummary[sc]++;
            }
            const info = sc ? SHIFT_MAP[sc] : null;
            const clickAttr = admin ? `onclick="onRosterCellClick('${d.iso}', '${escapeHtml(m.code)}')"` : '';
            const cursorCls = admin ? 'cursor-pointer hover:scale-[1.04] active:scale-95' : 'cursor-default';
            const sunBg = !info && d.isSunday ? 'bg-rose-50/40 dark:bg-rose-950/15' : '';
            return `
              <td class="p-1 text-center border-l border-slate-100 dark:border-slate-800/80 ${d.isToday ? 'bg-blue-50/40 dark:bg-sky-950/20' : sunBg}">
                <button type="button" ${clickAttr} class="w-full min-h-[32px] px-1 py-1 rounded-lg border text-[11px] font-mono font-extrabold transition-all ${cursorCls} ${info ? info.cellCls : 'border-dashed border-slate-200/80 dark:border-slate-700/60 text-slate-300 dark:text-slate-600 hover:border-blue-400'}" title="${escapeHtml(m.name)} • ${d.dowLabel} ${d.dayNum}/${d.monthNum}${info ? ' • ' + info.label + ' (' + info.desc + ')' : ''}">
                  ${info ? info.short : '·'}
                </button>
              </td>
            `;
          }).join('');

          const curUserName = (AppState.currentUser?.name || '').toLowerCase();
          const isMe = curUserName && m.name.toLowerCase() === curUserName;
          bodyHtml += `
            <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800/70 ${isMe ? 'ring-1 ring-inset ring-blue-400/60' : ''}">
              <td class="sticky left-0 z-10 bg-white/95 dark:bg-slate-900/95 px-2.5 py-2 font-mono font-bold text-[11px] text-blue-700 dark:text-sky-300 whitespace-nowrap border-r border-slate-200/70 dark:border-slate-700/70">
                <div class="flex items-center justify-between gap-1.5">
                  <span>${escapeHtml(m.code)}</span>
                  ${admin ? `<button type="button" onclick="openStaffEditorModal('${escapeHtml(m.id)}')" class="text-slate-400 hover:text-blue-600 text-[10px] cursor-pointer" title="Sửa nhân viên">✏️</button>` : ''}
                </div>
              </td>
              <td class="sticky left-[74px] z-10 bg-white/95 dark:bg-slate-900/95 px-2.5 py-2 font-semibold text-xs text-slate-800 dark:text-slate-100 whitespace-nowrap border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_6px_rgba(0,0,0,0.04)]">
                <div class="flex items-center justify-between gap-2">
                  <span class="truncate max-w-[140px] sm:max-w-[190px]" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</span>
                  ${admin ? `<button type="button" onclick="quickFillStaffWeek('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[9px] font-bold text-slate-500 dark:text-slate-300 cursor-pointer shrink-0" title="Điền nhanh T2–T7 theo cọ đang chọn">T2-T7</button>` : ''}
                </div>
              </td>
              ${cellsHtml}
              <td class="px-2.5 py-2 text-center font-mono text-xs border-l border-slate-200 dark:border-slate-700 whitespace-nowrap">
                <span class="font-extrabold text-slate-900 dark:text-white">${workDays}</span>
                <span class="text-[10px] text-slate-400">ngày</span>
              </td>
            </tr>
          `;
        });
      });
    }

    // Dòng tổng nhân sự mỗi ca theo từng ngày
    const summaryRows = ['C1', 'C2', 'C3', 'HC'].map(sc => {
      const info = SHIFT_MAP[sc];
      const cells = dates.map(d => {
        const cnt = staff.reduce((sum, m) => sum + (getRosterShift(d.iso, m.code) === sc ? 1 : 0), 0);
        return `<td class="px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70 ${cnt > 0 ? '' : 'text-slate-300 dark:text-slate-600'}">${cnt}</td>`;
      }).join('');
      return `
        <tr class="border-t border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900/80">
          <td colspan="2" class="sticky left-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 px-3 py-1.5 text-[11px] font-bold border-r border-slate-200 dark:border-slate-700">
            <span class="inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono mr-1.5 ${info.cellCls}">${info.short}</span>
            <span>Quân số ${info.label}</span>
          </td>
          ${cells}
          <td class="border-l border-slate-200 dark:border-slate-700"></td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <table class="w-full text-left border-collapse text-xs">
        <thead class="bg-slate-50 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 sticky top-0 z-20">
          <tr>
            <th class="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 min-w-[74px] w-[74px]">Mã NV</th>
            <th class="sticky left-[74px] z-30 bg-slate-50 dark:bg-slate-900 px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 min-w-[165px]">Họ Tên</th>
            ${headDaysHtml}
            <th class="px-2.5 py-2.5 text-center border-b border-l border-slate-200 dark:border-slate-700 min-w-[66px]">Công</th>
          </tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
        <tfoot>${summaryRows}</tfoot>
      </table>
    `;
  }

  // ---- QUẢN LÝ NHÂN VIÊN (THÊM / SỬA / XÓA) ----
  function openStaffEditorModal(staffId = null) {
    if (!isRosterAdmin()) return;
    const idEl = document.getElementById('editStaffId');
    const codeEl = document.getElementById('inputStaffCode');
    const nameEl = document.getElementById('inputStaffName');
    const groupEl = document.getElementById('inputStaffGroup');
    const titleEl = document.getElementById('modalStaffTitle');
    const delBtn = document.getElementById('btnDeleteStaff');

    if (staffId) {
      const m = getStaffList().find(x => x.id === staffId);
      if (!m) return;
      if (idEl) idEl.value = m.id;
      if (codeEl) codeEl.value = m.code;
      if (nameEl) nameEl.value = m.name;
      if (groupEl) groupEl.value = m.group;
      if (titleEl) titleEl.textContent = `Sửa Nhân Viên (${m.code})`;
      if (delBtn) delBtn.classList.remove('hidden');
    } else {
      if (idEl) idEl.value = '';
      if (codeEl) codeEl.value = '';
      if (nameEl) nameEl.value = '';
      if (groupEl) groupEl.value = 'Cắt cáp 4';
      if (titleEl) titleEl.textContent = 'Thêm Nhân Viên Mới';
      if (delBtn) delBtn.classList.add('hidden');
    }
    openModal('modalStaffEditor');
    setTimeout(() => codeEl?.focus(), 100);
  }

  function saveStaffEditorForm() {
    if (!isRosterAdmin()) return;
    const id = document.getElementById('editStaffId')?.value || '';
    const code = (document.getElementById('inputStaffCode')?.value || '').trim().toUpperCase();
    const name = (document.getElementById('inputStaffName')?.value || '').trim();
    const group = (document.getElementById('inputStaffGroup')?.value || '').trim() || 'Cắt cáp';

    if (!code || !name) {
      alert('Vui lòng nhập đầy đủ Mã NV và Họ Tên!');
      return;
    }

    const list = getStaffList();
    if (id) {
      const idx = list.findIndex(x => x.id === id);
      if (idx >= 0) {
        const oldCode = list[idx].code;
        list[idx] = { ...list[idx], code, name, group };
        // Nếu đổi Mã NV, chuyển dữ liệu lịch sang mã mới
        if (oldCode !== code && AppState.staffRoster) {
          Object.values(AppState.staffRoster).forEach(dayMap => {
            if (dayMap && dayMap[oldCode]) {
              dayMap[code] = dayMap[oldCode];
              delete dayMap[oldCode];
            }
          });
        }
        showToast(`Đã cập nhật nhân viên ${code} (${name})`, '✓');
      }
    } else {
      if (list.some(x => x.code.toUpperCase() === code)) {
        alert(`Mã nhân viên "${code}" đã tồn tại!`);
        return;
      }
      list.push({ id: 'nv_' + code + '_' + Date.now(), code, name, group });
      showToast(`Đã thêm nhân viên ${code} — ${name}`, '✓');
    }
    saveState();
    closeModal('modalStaffEditor');
  }

  async function deleteStaffFromModal() {
    if (!isRosterAdmin()) return;
    const id = document.getElementById('editStaffId')?.value || '';
    const m = getStaffList().find(x => x.id === id);
    if (!m) return;
    const ok = await openConfirmDialog({
      title: `Xóa nhân viên ${m.code}`,
      subtitle: `Bạn có chắc muốn xóa "${m.name}" (${m.group}) khỏi danh sách xếp ca?`,
      confirmText: '🗑️ Xác Nhận Xóa',
      confirmIcon: '👤',
      confirmType: 'danger'
    });
    if (!ok) return;
    AppState.staffList = getStaffList().filter(x => x.id !== id);
    saveState();
    closeModal('modalStaffEditor');
    showToast(`Đã xóa nhân viên ${m.code}`, '🗑️');
  }

  window.renderRoster = renderRoster;
  window.setRosterViewMode = setRosterViewMode;
  window.shiftRosterPeriod = shiftRosterPeriod;
  window.resetRosterToCurrent = resetRosterToCurrent;
  window.setRosterBrush = setRosterBrush;
  window.onRosterCellClick = onRosterCellClick;
  window.quickFillStaffWeek = quickFillStaffWeek;
  window.assignGroupShiftForPeriod = assignGroupShiftForPeriod;
  window.copyOrRotatePrevWeek = copyOrRotatePrevWeek;
  window.exportRosterExcel = exportRosterExcel;
  window.openStaffEditorModal = openStaffEditorModal;
  window.saveStaffEditorForm = saveStaffEditorForm;
  window.deleteStaffFromModal = deleteStaffFromModal;
})();
