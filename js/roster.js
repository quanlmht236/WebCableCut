// ==========================================
// LỊCH ĐI CA NHÂN VIÊN (TUẦN / THÁNG)
// ==========================================
(() => {
  const ROSTER_SHIFTS = [
    { code: 'C1',  label: 'Ca 1',       short: 'C1',  desc: '06:00 – 14:00', cellCls: 'bg-amber-100/90 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-500/50' },
    { code: 'C2',  label: 'Ca 2',       short: 'C2',  desc: '14:00 – 22:00', cellCls: 'bg-blue-100/90 dark:bg-sky-500/25 text-blue-900 dark:text-sky-200 border-blue-300 dark:border-sky-500/50' },
    { code: 'C3',  label: 'Ca 3',       short: 'C3',  desc: '22:00 – 06:00', cellCls: 'bg-purple-100/90 dark:bg-violet-500/25 text-purple-900 dark:text-violet-200 border-purple-300 dark:border-violet-500/50' },
    { code: 'HC',  label: 'Hành chính', short: 'HC',  desc: '07:30 – 16:30', cellCls: 'bg-emerald-100/90 dark:bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/50' },
    { code: 'OT',  label: 'Tăng ca',    short: 'OT',  desc: 'Tăng ca ngày nghỉ / CN', cellCls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-900 dark:text-orange-200 border-orange-300 dark:border-orange-500/50' },
    { code: 'OFF', label: 'Nghỉ (OFF)', short: 'OFF', desc: 'Nghỉ định kỳ',  cellCls: 'bg-slate-200/80 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
    { code: 'P',   label: 'Phép (P)',   short: 'P',   desc: 'Nghỉ phép',     cellCls: 'bg-rose-100/90 dark:bg-rose-500/25 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/50' }
  ];
  const SHIFT_MAP = Object.fromEntries(ROSTER_SHIFTS.map(s => [s.code, s]));
  const CYCLE_ORDER = ['', 'C1', 'C2', 'C3', 'HC', 'OFF', 'P'];
  const ROTATE_NEXT = { C1: 'C2', C2: 'C3', C3: 'C1', HC: 'HC', OFF: 'OFF', OT: '', P: '' };

  function parseRosterCell(raw) {
    if (!raw) return { shift: '', ot: 0 };
    const s = String(raw).trim();
    const plusIdx = s.indexOf('+');
    if (plusIdx === -1) return { shift: s, ot: 0 };
    const shift = s.slice(0, plusIdx).trim();
    const otVal = Number(s.slice(plusIdx + 1).replace(/h$/i, '').trim());
    return { shift, ot: Number.isFinite(otVal) && otVal > 0 ? Math.round(otVal * 10) / 10 : 0 };
  }

  function formatRosterCell(shift, ot) {
    const cleanShift = String(shift || '').trim();
    const otNum = Number(ot);
    const cleanOt = Number.isFinite(otNum) && otNum > 0 ? Math.round(otNum * 10) / 10 : 0;
    if (!cleanShift && cleanOt > 0) return `OT+${cleanOt}`;
    if (!cleanShift) return '';
    if (cleanShift === 'OFF' || cleanShift === 'P') return cleanShift;
    return cleanOt > 0 ? `${cleanShift}+${cleanOt}` : cleanShift;
  }

  let rosterViewMode = 'week'; // 'week' | 'month'
  let rosterWeekOffset = 0;    // 0 = tuần hiện tại
  let rosterMonthOffset = 0;   // 0 = tháng hiện tại
  let rosterActiveBrush = 'CYCLE'; // 'CYCLE' | 'C1' | 'C2' | 'C3' | 'HC' | 'OFF' | 'P' | 'OT_2' | 'OT_4' | 'OT_CUSTOM' | ''
  const DAY_MODE_CYCLE = ['NONE', 'NORMAL', 'OT2', 'OT4', 'OFF'];
  let rosterTargetDays = new Map([[1, 'NORMAL'], [2, 'NORMAL'], [3, 'NORMAL'], [4, 'NORMAL'], [5, 'NORMAL'], [6, 'NORMAL']]); // Mặc định T2–T7 (1..6), CN = 0
  let _isPaintingRoster = false;
  let _paintDirty = false;
  let _paintVisited = new Set();
  let _handledByMouseDown = false;

  window.addEventListener('mouseup', () => {
    if (_isPaintingRoster) {
      _isPaintingRoster = false;
      _paintVisited.clear();
      if (_paintDirty) {
        _paintDirty = false;
        saveState(true);
      }
    }
  });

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
    // Tự đồng bộ xuống dropdown "Gán nhanh cả tổ" để bấm Áp Dụng Tổ ra đúng ca/OT đang chọn
    const qShift = document.getElementById('rosterQuickShift');
    const qOt = document.getElementById('rosterQuickOt');
    if (qShift) {
      if (['C1', 'C2', 'C3', 'HC', 'OFF', ''].includes(brush)) {
        qShift.value = brush;
      } else if (brush === 'OT_2' || brush === 'OT_4') {
        qShift.value = 'KEEP_OT';
        if (qOt) qOt.value = brush === 'OT_4' ? '4' : '2';
      }
    }
  }

  function onRosterQuickShiftChange() {
    const val = document.getElementById('rosterQuickShift')?.value;
    if (['C1', 'C2', 'C3', 'HC', 'OFF', ''].includes(val)) {
      rosterActiveBrush = val;
      renderRosterBrushBar();
    } else if (val === 'KEEP_OT') {
      const ot = document.getElementById('rosterQuickOt')?.value || '4';
      if (ot === '0') {
        const qOt = document.getElementById('rosterQuickOt');
        if (qOt) qOt.value = '4';
      }
    }
  }

  function renderRosterTargetDaysBar() {
    const bar = document.getElementById('rosterDayPickerBar');
    if (!bar) return;
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    bar.querySelectorAll('.roster-dow-btn').forEach(btn => {
      const dow = Number(btn.getAttribute('data-dow'));
      const mode = rosterTargetDays.get(dow) || 'NONE';
      const dayLabel = dayLabels[dow] || '';
      if (mode === 'NORMAL') {
        btn.textContent = dayLabel;
        btn.className = `roster-dow-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all shadow-2xs ${dow === 0 ? 'bg-rose-500 text-white' : 'bg-blue-600 text-white'}`;
        btn.title = `${dayLabel}: Ca thường (bấm: +2h OT)`;
      } else if (mode === 'OT2') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-95">+2</span>`;
        btn.className = 'roster-dow-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all shadow-2xs bg-amber-500 text-white';
        btn.title = `${dayLabel}: +2h OT (bấm: +4h OT)`;
      } else if (mode === 'OT4') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-95">+4</span>`;
        btn.className = 'roster-dow-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all shadow-2xs bg-orange-600 text-white';
        btn.title = `${dayLabel}: +4h OT (bấm: OFF)`;
      } else if (mode === 'OFF') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-90">OFF</span>`;
        btn.className = 'roster-dow-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all shadow-2xs bg-slate-600 text-white';
        btn.title = `${dayLabel}: OFF (bấm: Bỏ chọn)`;
      } else {
        btn.textContent = dayLabel;
        btn.className = `roster-dow-btn px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${dow === 0 ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/60'}`;
        btn.title = `${dayLabel}: Bỏ chọn (bấm: Chọn ca)`;
      }
    });
  }

  function toggleRosterTargetDay(dow) {
    const cur = rosterTargetDays.get(dow) || 'NONE';
    const next = DAY_MODE_CYCLE[(DAY_MODE_CYCLE.indexOf(cur) + 1) % DAY_MODE_CYCLE.length];
    if (next === 'NONE') rosterTargetDays.delete(dow);
    else rosterTargetDays.set(dow, next);
    renderRosterTargetDaysBar();
  }

  function selectRosterTargetDaysPreset(preset) {
    if (preset === 'none') rosterTargetDays = new Map();
    else rosterTargetDays = new Map([[1, 'NORMAL'], [2, 'NORMAL'], [3, 'NORMAL'], [4, 'NORMAL'], [5, 'NORMAL'], [6, 'NORMAL']]);
    renderRosterTargetDaysBar();
  }

  function computeCellForDayMode(dayMode, shift, defaultOtHours, currentRaw) {
    if (dayMode === 'OFF') return 'OFF';
    if (dayMode === 'OT2' || dayMode === 'OT4') {
      const ot = dayMode === 'OT4' ? 4 : 2;
      if (shift === 'KEEP_OT') {
        const cur = parseRosterCell(currentRaw);
        const base = (cur.shift && cur.shift !== 'OFF' && cur.shift !== 'P') ? cur.shift : 'OT';
        return formatRosterCell(base, ot);
      }
      if (shift === '') return '';
      if (shift === 'OFF' || shift === 'P') return shift;
      return formatRosterCell(shift, ot);
    }
    // NORMAL
    if (shift === 'KEEP_OT') {
      const cur = parseRosterCell(currentRaw);
      if (defaultOtHours > 0) {
        const base = (cur.shift && cur.shift !== 'OFF' && cur.shift !== 'P') ? cur.shift : 'OT';
        return formatRosterCell(base, defaultOtHours);
      }
      return cur.shift === 'OT' ? '' : cur.shift;
    }
    return shift ? formatRosterCell(shift, defaultOtHours) : (defaultOtHours > 0 ? `OT+${defaultOtHours}` : '');
  }

  function updateRosterKpisAndTotals() {
    const todayISO = getTodayISO();
    const allStaff = getStaffList();
    const todayCounts = { C1: 0, C2: 0, C3: 0, HC: 0, OT_NV: 0, OT_H: 0 };
    allStaff.forEach(m => {
      const { shift, ot } = parseRosterCell(getRosterShift(todayISO, m.code));
      if (shift === 'C1') todayCounts.C1++;
      else if (shift === 'C2') todayCounts.C2++;
      else if (shift === 'C3') todayCounts.C3++;
      else if (shift === 'HC') todayCounts.HC++;
      if (ot > 0) {
        todayCounts.OT_NV++;
        todayCounts.OT_H += ot;
      }
    });
    const setKpi = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setKpi('kpiRosterC1', todayCounts.C1);
    setKpi('kpiRosterC2', todayCounts.C2);
    setKpi('kpiRosterC3', todayCounts.C3);
    setKpi('kpiRosterHC', todayCounts.HC);
    setKpi('kpiRosterOtNv', todayCounts.OT_NV);
    setKpi('kpiRosterOtHours', `${Math.round(todayCounts.OT_H * 10) / 10}h`);
  }

  function patchRosterCellDom(dateISO, staffCode) {
    const btn = document.querySelector(`[data-roster-cell="${dateISO}|${staffCode}"]`);
    const raw = getRosterShift(dateISO, staffCode);
    const { shift: sc, ot } = parseRosterCell(raw);
    const info = sc ? SHIFT_MAP[sc] : null;
    if (btn) {
      const baseCls = 'w-full min-h-[34px] px-1 py-0.5 rounded-lg border text-[11px] font-mono font-extrabold leading-tight transition-all cursor-pointer hover:scale-[1.04] active:scale-95';
      const stateCls = info ? info.cellCls : 'border-dashed border-slate-200/80 dark:border-slate-700/60 text-slate-300 dark:text-slate-600 hover:border-blue-400';
      btn.className = `${baseCls} ${stateCls} ${ot > 0 ? 'ring-1 ring-orange-400/80' : ''}`;
      btn.innerHTML = `<span>${info ? info.short : '·'}</span>${ot > 0 ? `<span class="block text-[9px] leading-tight font-extrabold text-orange-600 dark:text-orange-300">+${ot}h</span>` : ''}`;
    }

    // Cập nhật cột tổng Công/OT của đúng dòng nhân viên đó
    const { dates } = getActiveDates();
    const rowSumEl = document.querySelector(`[data-roster-rowsum="${staffCode}"]`);
    if (rowSumEl) {
      let workDays = 0;
      let totalOt = 0;
      dates.forEach(d => {
        const parsed = parseRosterCell(getRosterShift(d.iso, staffCode));
        if (parsed.shift && parsed.shift !== 'OFF' && parsed.shift !== 'P') workDays++;
        totalOt += parsed.ot;
      });
      const otR = Math.round(totalOt * 10) / 10;
      rowSumEl.innerHTML = `<div><span class="font-extrabold text-slate-900 dark:text-white">${workDays}</span><span class="text-[10px] text-slate-400">n</span></div>${otR > 0 ? `<div class="text-[10px] font-extrabold text-orange-600 dark:text-orange-300">⚡${otR}h</div>` : ''}`;
    }

    // Cập nhật tổng quân số + OT của đúng cột ngày đó ở tfoot
    const staff = getFilteredStaff();
    ['C1', 'C2', 'C3', 'HC'].forEach(code => {
      const td = document.querySelector(`[data-roster-colsum="${code}|${dateISO}"]`);
      if (!td) return;
      const cnt = staff.reduce((sum, m) => sum + (parseRosterCell(getRosterShift(dateISO, m.code)).shift === code ? 1 : 0), 0);
      td.textContent = cnt;
      td.className = `px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70 ${cnt > 0 ? '' : 'text-slate-300 dark:text-slate-600'}`;
    });
    const otTd = document.querySelector(`[data-roster-colsum="OT|${dateISO}"]`);
    if (otTd) {
      const h = Math.round(staff.reduce((sum, m) => sum + parseRosterCell(getRosterShift(dateISO, m.code)).ot, 0) * 10) / 10;
      otTd.textContent = h > 0 ? `${h}h` : '0';
      otTd.className = `px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70 ${h > 0 ? 'text-orange-600 dark:text-orange-300' : 'text-slate-300 dark:text-slate-600'}`;
    }
    const grandOtTd = document.getElementById('rosterGrandOtCell');
    if (grandOtTd) {
      let grand = 0;
      dates.forEach(d => {
        staff.forEach(m => { grand += parseRosterCell(getRosterShift(d.iso, m.code)).ot; });
      });
      grandOtTd.textContent = `${Math.round(grand * 10) / 10}h`;
    }
    updateRosterKpisAndTotals();
  }

  function applyBrushToCell(dateISO, staffCode, deferSave = false) {
    if (!isRosterAdmin()) return;
    const raw = getRosterShift(dateISO, staffCode);
    const { shift: curShift, ot: curOt } = parseRosterCell(raw);
    let next = '';

    if (rosterActiveBrush === 'OT_2' || rosterActiveBrush === 'OT_4') {
      const targetOt = rosterActiveBrush === 'OT_4' ? 4 : 2;
      if (curShift === 'OFF' || curShift === 'P' || !curShift) {
        next = curShift === 'OT' && curOt === targetOt ? '' : `OT+${targetOt}`;
      } else {
        const nextOt = curOt === targetOt ? 0 : targetOt;
        next = formatRosterCell(curShift, nextOt);
      }
    } else if (rosterActiveBrush === 'OT_CUSTOM') {
      const inp = prompt(`Nhập số giờ tăng ca (OT) cho ${staffCode} ngày ${dateISO} (nhập 0 để xóa OT):`, curOt > 0 ? String(curOt) : '4');
      if (inp === null) return;
      const val = Number(String(inp).replace(/,/g, '.').trim());
      if (!Number.isFinite(val) || val < 0) {
        alert('Số giờ tăng ca không hợp lệ!');
        return;
      }
      if (val === 0) {
        next = curShift === 'OT' ? '' : curShift;
      } else {
        const base = (curShift && curShift !== 'OFF' && curShift !== 'P') ? curShift : 'OT';
        next = formatRosterCell(base, val);
      }
    } else if (rosterActiveBrush === 'CYCLE') {
      const idx = CYCLE_ORDER.indexOf(curShift);
      const nextShift = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
      next = formatRosterCell(nextShift, (nextShift && nextShift !== 'OFF' && nextShift !== 'P') ? curOt : 0);
    } else if (rosterActiveBrush === '') {
      next = '';
    } else {
      next = (curShift === rosterActiveBrush && curOt === 0) ? '' : formatRosterCell(rosterActiveBrush, 0);
    }

    setRosterShiftValue(dateISO, staffCode, next);
    patchRosterCellDom(dateISO, staffCode);
    if (deferSave) _paintDirty = true;
    else saveState(true);
  }

  function onRosterCellMouseDown(e, dateISO, staffCode) {
    if (!isRosterAdmin()) return;
    if (e && e.button !== 0) return;
    _handledByMouseDown = true;
    if (rosterActiveBrush === 'OT_CUSTOM') {
      applyBrushToCell(dateISO, staffCode, false);
      return;
    }
    _isPaintingRoster = true;
    _paintVisited.clear();
    _paintVisited.add(`${dateISO}|${staffCode}`);
    applyBrushToCell(dateISO, staffCode, true);
  }

  function onRosterCellMouseEnter(dateISO, staffCode) {
    if (!_isPaintingRoster || !isRosterAdmin()) return;
    if (rosterActiveBrush === 'CYCLE' || rosterActiveBrush === 'OT_CUSTOM') return;
    const key = `${dateISO}|${staffCode}`;
    if (_paintVisited.has(key)) return;
    _paintVisited.add(key);
    applyBrushToCell(dateISO, staffCode, true);
  }

  function onRosterCellClick(dateISO, staffCode) {
    if (_handledByMouseDown) {
      _handledByMouseDown = false;
      return;
    }
    applyBrushToCell(dateISO, staffCode, false);
  }

  function quickFillStaffWeek(staffCode) {
    if (!isRosterAdmin()) return;
    const { dates } = getActiveDates();
    const targetMap = rosterTargetDays.size > 0
      ? rosterTargetDays
      : new Map([[1, 'NORMAL'], [2, 'NORMAL'], [3, 'NORMAL'], [4, 'NORMAL'], [5, 'NORMAL'], [6, 'NORMAL']]);

    let shift = 'C1';
    let defaultOt = 0;
    if (rosterActiveBrush === 'OT_2' || rosterActiveBrush === 'OT_4') {
      shift = 'KEEP_OT';
      defaultOt = rosterActiveBrush === 'OT_4' ? 4 : 2;
    } else if (['C1', 'C2', 'C3', 'HC', 'OFF', 'P', ''].includes(rosterActiveBrush)) {
      shift = rosterActiveBrush;
    }

    dates.forEach(d => {
      const dayMode = targetMap.get(d.dow);
      if (!dayMode) return;
      const nextVal = computeCellForDayMode(dayMode, shift, defaultOt, getRosterShift(d.iso, staffCode));
      setRosterShiftValue(d.iso, staffCode, nextVal);
      patchRosterCellDom(d.iso, staffCode);
    });
    saveState(true);
    if (shift === 'KEEP_OT') {
      showToast(`Đã gắn +${defaultOt}h OT cho ${staffCode} theo các ngày đã chọn`, '⚡');
    } else {
      showToast(`Đã điền ${shift ? (SHIFT_MAP[shift]?.label || shift) : 'Xóa trống'} cho ${staffCode}`, '✓');
    }
  }

  function assignGroupShiftForPeriod() {
    if (!isRosterAdmin()) return;
    const group = document.getElementById('rosterQuickGroup')?.value || '';
    const shift = document.getElementById('rosterQuickShift')?.value ?? '';
    const otHours = Number(document.getElementById('rosterQuickOt')?.value || 0);
    if (!group) { showToast('Vui lòng chọn tổ!', '⚠️'); return; }
    if (rosterTargetDays.size === 0) {
      showToast('Hãy bấm chọn ít nhất 1 thứ (T2–CN) muốn áp dụng!', '⚠️');
      return;
    }
    const members = getStaffList().filter(s => s.group === group);
    if (members.length === 0) return;

    const { dates } = getActiveDates();
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const pickedDayNames = [1, 2, 3, 4, 5, 6, 0]
      .filter(d => rosterTargetDays.has(d))
      .map(d => {
        const mode = rosterTargetDays.get(d);
        if (mode === 'OT2') return `${dayLabels[d]}+2`;
        if (mode === 'OT4') return `${dayLabels[d]}+4`;
        if (mode === 'OFF') return `${dayLabels[d]} OFF`;
        return dayLabels[d];
      })
      .join(', ');

    dates.forEach(d => {
      const dayMode = rosterTargetDays.get(d.dow);
      if (!dayMode) return;
      members.forEach(m => {
        const nextVal = computeCellForDayMode(dayMode, shift, otHours, getRosterShift(d.iso, m.code));
        setRosterShiftValue(d.iso, m.code, nextVal);
        patchRosterCellDom(d.iso, m.code);
      });
    });
    saveState(true);
    const label = shift === 'KEEP_OT'
      ? (otHours > 0 ? `gắn +${otHours}h OT (giữ nguyên ca)` : 'xóa OT (giữ nguyên ca)')
      : (shift ? formatRosterCell(shift, otHours) : 'Xóa trống');
    showToast(`Đã áp dụng "${label}" cho tổ ${group} (${members.length} NV · ${pickedDayNames})`, '👥');
  }

  function copyStaffScheduleToGroup(sourceCode) {
    if (!isRosterAdmin()) return;
    const staff = getStaffList();
    const src = staff.find(m => m.code === sourceCode);
    if (!src) return;
    const members = staff.filter(m => m.group === src.group && m.code !== src.code);
    if (members.length === 0) {
      showToast(`Tổ ${src.group} chỉ có 1 người.`, 'ℹ️');
      return;
    }
    const { dates } = getActiveDates();
    dates.forEach(d => {
      const val = getRosterShift(d.iso, src.code);
      members.forEach(m => {
        setRosterShiftValue(d.iso, m.code, val);
        patchRosterCellDom(d.iso, m.code);
      });
    });
    saveState(true);
    showToast(`Đã copy lịch của ${src.name} cho cả tổ ${src.group} (${members.length + 1} NV)!`, '📋');
  }

  async function copyRosterForZalo() {
    const { dates, title } = getActiveDates();
    const staff = getFilteredStaff();
    if (staff.length === 0) {
      showToast('Không có nhân viên nào để copy!', '⚠️');
      return;
    }
    const groupFilter = document.getElementById('rosterFilterGroup')?.value || 'ALL';
    const groups = Array.from(new Set(staff.map(m => m.group)));
    const lines = [];
    lines.push(`📅 LỊCH ĐI CA — ${groupFilter === 'ALL' ? 'TOÀN XƯỞNG CẮT CÁP' : groupFilter.toUpperCase()}`);
    lines.push(`🗓️ ${title}`);

    groups.forEach(g => {
      const members = staff.filter(m => m.group === g);
      lines.push('');
      lines.push(`🏷️ ${g} (${members.length} NV):`);
      members.forEach((m, idx) => {
        let workDays = 0;
        let totalOt = 0;
        const dayParts = [];
        dates.forEach(d => {
          const raw = getRosterShift(d.iso, m.code);
          if (!raw) return;
          const { shift, ot } = parseRosterCell(raw);
          if (shift && shift !== 'OFF' && shift !== 'P') workDays++;
          totalOt += ot;
          const lbl = ot > 0 ? `${shift}+${ot}h` : shift;
          dayParts.push(`${d.dowLabel}:${lbl}`);
        });
        const otR = Math.round(totalOt * 10) / 10;
        const sumStr = workDays > 0 || otR > 0 ? ` (${workDays}n${otR > 0 ? ` · ${otR}h OT` : ''})` : '';
        lines.push(`${idx + 1}. ${m.code} - ${m.name}: ${dayParts.length ? dayParts.join(' | ') : 'Chưa xếp'}${sumStr}`);
      });
    });

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Đã copy lịch đi ca (${groupFilter === 'ALL' ? 'Toàn xưởng' : 'Tổ ' + groupFilter}) — dán vào Zalo được ngay!`, '📋');
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Đã copy lịch đi ca vào clipboard!', '📋');
    }
  }

  function copyOrRotatePrevWeek(rotate = false) {
    if (!isRosterAdmin()) return;
    if (rosterViewMode !== 'week') {
      showToast('Hãy chuyển sang chế độ "Theo Tuần" để copy/xoay từ tuần trước!', 'ℹ️');
      return;
    }
    const prevMon = getMondayOfWeek(rosterWeekOffset - 1);
    const curMon = getMondayOfWeek(rosterWeekOffset);
    const groupFilter = document.getElementById('rosterFilterGroup')?.value || 'ALL';
    const staff = getFilteredStaff();
    let count = 0;

    for (let i = 0; i < 7; i++) {
      const prevISO = toISODate(new Date(prevMon.getFullYear(), prevMon.getMonth(), prevMon.getDate() + i));
      const curISO = toISODate(new Date(curMon.getFullYear(), curMon.getMonth(), curMon.getDate() + i));
      staff.forEach(m => {
        const prevRaw = getRosterShift(prevISO, m.code);
        if (!prevRaw) return;
        const { shift: prevShift, ot: prevOt } = parseRosterCell(prevRaw);
        const nextShift = rotate ? (ROTATE_NEXT[prevShift] ?? prevShift) : prevShift;
        const nextVal = rotate ? formatRosterCell(nextShift, 0) : formatRosterCell(nextShift, prevOt);
        if (nextVal) {
          setRosterShiftValue(curISO, m.code, nextVal);
          patchRosterCellDom(curISO, m.code);
          count++;
        }
      });
    }
    if (count === 0) {
      showToast('Tuần trước chưa có lịch ca nào để sao chép!', 'ℹ️');
      return;
    }
    saveState(true);
    const scopeText = groupFilter === 'ALL' ? 'toàn xưởng' : `tổ ${groupFilter}`;
    showToast(rotate
      ? `Đã xoay ca (C1→C2→C3) từ tuần trước cho ${scopeText} (${count} ô)!`
      : `Đã sao chép lịch từ tuần trước cho ${scopeText} (${count} ô)!`, '🔄');
  }

  function exportRosterExcel() {
    if (typeof XLSX === 'undefined') {
      alert('Chưa tải được thư viện xuất Excel (XLSX). Hãy tải lại trang!');
      return;
    }
    const { dates, title } = getActiveDates();
    const staff = getFilteredStaff();
    const headers = ['Mã NV', 'Họ Tên', 'Tổ', ...dates.map(d => `${d.dowLabel} ${String(d.dayNum).padStart(2, '0')}/${String(d.monthNum).padStart(2, '0')}`), 'Tổng công', 'Tổng giờ OT'];
    const rows = [headers];

    staff.forEach(m => {
      let workDays = 0;
      let totalOt = 0;
      const cols = dates.map(d => {
        const raw = getRosterShift(d.iso, m.code);
        const { shift, ot } = parseRosterCell(raw);
        if (shift && shift !== 'OFF' && shift !== 'P') workDays++;
        totalOt += ot;
        return raw || '';
      });
      rows.push([m.code, m.name, m.group, ...cols, workDays, Math.round(totalOt * 10) / 10]);
    });

    // Dòng tổng nhân sự theo từng ca mỗi ngày
    ['C1', 'C2', 'C3', 'HC', 'OFF', 'P'].forEach(sc => {
      const counts = dates.map(d => staff.reduce((sum, m) => sum + (parseRosterCell(getRosterShift(d.iso, m.code)).shift === sc ? 1 : 0), 0));
      rows.push(['', `Tổng ${SHIFT_MAP[sc].label}`, '', ...counts, '', '']);
    });
    const otTotals = dates.map(d => Math.round(staff.reduce((sum, m) => sum + parseRosterCell(getRosterShift(d.iso, m.code)).ot, 0) * 10) / 10);
    rows.push(['', 'Tổng giờ OT', '', ...otTotals, '', Math.round(otTotals.reduce((a, b) => a + b, 0) * 10) / 10]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'LichDiCa');
    const safeName = title.replace(/[^a-zA-Z0-9_-]+/g, '_');
    XLSX.writeFile(wb, `Lich_Di_Ca_${safeName}.xlsx`);
    showToast('Đã xuất file Excel lịch đi ca (kèm giờ OT)!', '📥');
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
      if (filterSel && filterSel.value !== 'ALL' && Array.from(quickSel.options).some(o => o.value === filterSel.value)) {
        quickSel.value = filterSel.value;
      }
    }
  }

  function onRosterFilterGroupChange() {
    const val = document.getElementById('rosterFilterGroup')?.value || 'ALL';
    if (val !== 'ALL') {
      const quickSel = document.getElementById('rosterQuickGroup');
      if (quickSel && Array.from(quickSel.options).some(o => o.value === val)) {
        quickSel.value = val;
      }
    }
    renderRoster();
  }

  function onRosterQuickGroupChange() {
    const val = document.getElementById('rosterQuickGroup')?.value || '';
    const filterSel = document.getElementById('rosterFilterGroup');
    if (val && filterSel && filterSel.value !== 'ALL' && filterSel.value !== val && Array.from(filterSel.options).some(o => o.value === val)) {
      filterSel.value = val;
      renderRoster();
    }
  }

  function renderRosterBrushBar() {
    const bar = document.getElementById('rosterBrushBar');
    if (!bar) return;
    const brushes = [
      { id: 'CYCLE', label: '👆 Bấm xoay vòng', cls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600' },
      ...ROSTER_SHIFTS.filter(s => s.code !== 'OT').map(s => ({ id: s.code, label: `${s.short} · ${s.label}`, cls: s.cellCls })),
      { id: 'OT_2', label: '⚡ +2h OT', cls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-500/50' },
      { id: 'OT_4', label: '⚡ +4h OT', cls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-900 dark:text-orange-200 border-orange-400 dark:border-orange-500/60' },
      { id: 'OT_CUSTOM', label: '⚡ OT nhập giờ', cls: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-700' },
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
    renderRosterTargetDaysBar();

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

    // KPI hôm nay (đếm số người đi từng ca + tăng ca trong hôm nay)
    const todayISO = getTodayISO();
    const allStaff = getStaffList();
    const todayCounts = { C1: 0, C2: 0, C3: 0, HC: 0, OT_NV: 0, OT_H: 0 };
    allStaff.forEach(m => {
      const { shift, ot } = parseRosterCell(getRosterShift(todayISO, m.code));
      if (shift === 'C1') todayCounts.C1++;
      else if (shift === 'C2') todayCounts.C2++;
      else if (shift === 'C3') todayCounts.C3++;
      else if (shift === 'HC') todayCounts.HC++;
      if (ot > 0) {
        todayCounts.OT_NV++;
        todayCounts.OT_H += ot;
      }
    });
    const setKpi = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setKpi('kpiRosterC1', todayCounts.C1);
    setKpi('kpiRosterC2', todayCounts.C2);
    setKpi('kpiRosterC3', todayCounts.C3);
    setKpi('kpiRosterHC', todayCounts.HC);
    setKpi('kpiRosterOtNv', todayCounts.OT_NV);
    setKpi('kpiRosterOtHours', `${Math.round(todayCounts.OT_H * 10) / 10}h`);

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
          let totalOt = 0;
          const cellsHtml = dates.map(d => {
            const raw = getRosterShift(d.iso, m.code);
            const { shift: sc, ot } = parseRosterCell(raw);
            if (sc && sc !== 'OFF' && sc !== 'P') workDays++;
            totalOt += ot;
            const info = sc ? SHIFT_MAP[sc] : null;
            const clickAttr = admin ? `onmousedown="onRosterCellMouseDown(event, '${d.iso}', '${escapeHtml(m.code)}')" onmouseenter="onRosterCellMouseEnter('${d.iso}', '${escapeHtml(m.code)}')" onclick="onRosterCellClick('${d.iso}', '${escapeHtml(m.code)}')"` : '';
            const cursorCls = admin ? 'cursor-pointer hover:scale-[1.04] active:scale-95 select-none' : 'cursor-default';
            const sunBg = !info && d.isSunday ? 'bg-rose-50/40 dark:bg-rose-950/15' : '';
            const otBadge = ot > 0
              ? `<span class="block text-[9px] leading-tight font-extrabold text-orange-600 dark:text-orange-300">+${ot}h</span>`
              : '';
            return `
              <td class="p-1 text-center border-l border-slate-100 dark:border-slate-800/80 ${d.isToday ? 'bg-blue-50/40 dark:bg-sky-950/20' : sunBg}">
                <button type="button" data-roster-cell="${d.iso}|${escapeHtml(m.code)}" ${clickAttr} class="w-full min-h-[34px] px-1 py-0.5 rounded-lg border text-[11px] font-mono font-extrabold leading-tight transition-all ${cursorCls} ${info ? info.cellCls : 'border-dashed border-slate-200/80 dark:border-slate-700/60 text-slate-300 dark:text-slate-600 hover:border-blue-400'} ${ot > 0 ? 'ring-1 ring-orange-400/80' : ''}" title="${escapeHtml(m.name)} • ${d.dowLabel} ${d.dayNum}/${d.monthNum}${info ? ' • ' + info.label : ''}${ot > 0 ? ' • Tăng ca +' + ot + 'h' : ''}">
                  <span>${info ? info.short : '·'}</span>${otBadge}
                </button>
              </td>
            `;
          }).join('');

          const curUserName = (AppState.currentUser?.name || '').toLowerCase();
          const isMe = curUserName && m.name.toLowerCase() === curUserName;
          const otRounded = Math.round(totalOt * 10) / 10;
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
                  <span class="truncate max-w-[130px] sm:max-w-[175px]" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</span>
                  ${admin ? `<div class="inline-flex items-center gap-1 shrink-0"><button type="button" onclick="quickFillStaffWeek('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[9px] font-bold text-slate-500 dark:text-slate-300 cursor-pointer" title="Điền nhanh theo cọ và các thứ đang chọn">Điền</button><button type="button" onclick="copyStaffScheduleToGroup('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-[9px] font-bold text-indigo-600 dark:text-indigo-300 cursor-pointer" title="Copy nguyên lịch tuần/tháng của người này cho cả tổ ${escapeHtml(m.group)}">Copy→Tổ</button></div>` : ''}
                </div>
              </td>
              ${cellsHtml}
              <td data-roster-rowsum="${escapeHtml(m.code)}" class="px-2 py-1.5 text-center font-mono text-xs border-l border-slate-200 dark:border-slate-700 whitespace-nowrap">
                <div><span class="font-extrabold text-slate-900 dark:text-white">${workDays}</span><span class="text-[10px] text-slate-400">n</span></div>
                ${otRounded > 0 ? `<div class="text-[10px] font-extrabold text-orange-600 dark:text-orange-300">⚡${otRounded}h</div>` : ''}
              </td>
            </tr>
          `;
        });
      });
    }

    // Dòng tổng nhân sự mỗi ca + tổng giờ tăng ca theo từng ngày
    const summaryRows = ['C1', 'C2', 'C3', 'HC'].map(sc => {
      const info = SHIFT_MAP[sc];
      const cells = dates.map(d => {
        const cnt = staff.reduce((sum, m) => sum + (parseRosterCell(getRosterShift(d.iso, m.code)).shift === sc ? 1 : 0), 0);
        return `<td data-roster-colsum="${sc}|${d.iso}" class="px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70 ${cnt > 0 ? '' : 'text-slate-300 dark:text-slate-600'}">${cnt}</td>`;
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
    }).join('') + (() => {
      let grandOt = 0;
      const otCells = dates.map(d => {
        const h = Math.round(staff.reduce((sum, m) => sum + parseRosterCell(getRosterShift(d.iso, m.code)).ot, 0) * 10) / 10;
        grandOt += h;
        return `<td data-roster-colsum="OT|${d.iso}" class="px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70 ${h > 0 ? 'text-orange-600 dark:text-orange-300' : 'text-slate-300 dark:text-slate-600'}">${h > 0 ? h + 'h' : '0'}</td>`;
      }).join('');
      return `
        <tr class="border-t border-orange-200/80 dark:border-orange-800/60 bg-orange-50/70 dark:bg-orange-950/30">
          <td colspan="2" class="sticky left-0 z-10 bg-orange-50/95 dark:bg-orange-950/90 px-3 py-1.5 text-[11px] font-bold text-orange-800 dark:text-orange-200 border-r border-slate-200 dark:border-slate-700">
            <span class="inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono mr-1.5 ${SHIFT_MAP.OT.cellCls}">OT</span>
            <span>Tổng giờ Tăng Ca</span>
          </td>
          ${otCells}
          <td id="rosterGrandOtCell" class="px-2 py-1.5 text-center font-mono text-[11px] font-extrabold text-orange-600 dark:text-orange-300 border-l border-slate-200 dark:border-slate-700">${Math.round(grandOt * 10) / 10}h</td>
        </tr>
      `;
    })();

    container.innerHTML = `
      <table class="w-full text-left border-collapse text-xs">
        <thead class="bg-slate-50 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 sticky top-0 z-20">
          <tr>
            <th class="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 min-w-[74px] w-[74px]">Mã NV</th>
            <th class="sticky left-[74px] z-30 bg-slate-50 dark:bg-slate-900 px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 min-w-[165px]">Họ Tên</th>
            ${headDaysHtml}
            <th class="px-2 py-2.5 text-center border-b border-l border-slate-200 dark:border-slate-700 min-w-[68px]">Công/OT</th>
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
  window.onRosterFilterGroupChange = onRosterFilterGroupChange;
  window.onRosterQuickGroupChange = onRosterQuickGroupChange;
  window.onRosterQuickShiftChange = onRosterQuickShiftChange;
  window.toggleRosterTargetDay = toggleRosterTargetDay;
  window.selectRosterTargetDaysPreset = selectRosterTargetDaysPreset;
  window.onRosterCellMouseDown = onRosterCellMouseDown;
  window.onRosterCellMouseEnter = onRosterCellMouseEnter;
  window.onRosterCellClick = onRosterCellClick;
  window.quickFillStaffWeek = quickFillStaffWeek;
  window.assignGroupShiftForPeriod = assignGroupShiftForPeriod;
  window.copyStaffScheduleToGroup = copyStaffScheduleToGroup;
  window.copyRosterForZalo = copyRosterForZalo;
  window.copyOrRotatePrevWeek = copyOrRotatePrevWeek;
  window.exportRosterExcel = exportRosterExcel;
  window.openStaffEditorModal = openStaffEditorModal;
  window.saveStaffEditorForm = saveStaffEditorForm;
  window.deleteStaffFromModal = deleteStaffFromModal;
})();
