// ==========================================
// LỊCH ĐI CA NHÂN VIÊN (TUẦN / THÁNG)
// ==========================================
(() => {
  const ROSTER_SHIFTS = [
    { code: 'C1',  label: 'Ca 1',               short: 'C1',  desc: '06:00 – 14:00', cellCls: 'bg-amber-100/90 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-500/50' },
    { code: 'C2',  label: 'Ca 2',               short: 'C2',  desc: '14:00 – 22:00', cellCls: 'bg-blue-100/90 dark:bg-sky-500/25 text-blue-900 dark:text-sky-200 border-blue-300 dark:border-sky-500/50' },
    { code: 'C3',  label: 'Ca 3',               short: 'C3',  desc: '22:00 – 06:00', cellCls: 'bg-purple-100/90 dark:bg-violet-500/25 text-purple-900 dark:text-violet-200 border-purple-300 dark:border-violet-500/50' },
    { code: 'HC',  label: 'Hành chính',         short: 'HC',  desc: '07:30 – 16:30', cellCls: 'bg-emerald-100/90 dark:bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/50' },
    { code: 'OT',  label: 'Tăng ca',            short: 'OT',  desc: 'Tăng ca ngày nghỉ / CN', cellCls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-900 dark:text-orange-200 border-orange-300 dark:border-orange-500/50' },
    { code: 'OFF', label: 'Nghỉ (OFF)',         short: 'OFF', desc: 'Nghỉ định kỳ', cellCls: 'bg-slate-200/80 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600' },
    { code: 'PN',  label: 'Phép năm',           short: 'PN',  offSub: 'PN', desc: 'Nghỉ phép năm (PN)', cellCls: 'bg-pink-100/90 dark:bg-pink-500/25 text-pink-900 dark:text-pink-200 border-pink-300 dark:border-pink-500/50' },
    { code: 'CP',  label: 'Có phép KL',         short: 'CP',  offSub: 'CP', desc: 'Có phép không lương (CP)', cellCls: 'bg-cyan-100/90 dark:bg-cyan-500/25 text-cyan-900 dark:text-cyan-200 border-cyan-300 dark:border-cyan-500/50' },
    { code: 'KP',  label: 'Không phép',         short: 'KP',  offSub: 'KP', desc: 'Nghỉ không phép (KP)', cellCls: 'bg-red-100/90 dark:bg-red-500/25 text-red-900 dark:text-red-200 border-red-300 dark:border-red-500/50' },
    { code: 'BH',  label: 'Bảo hiểm',           short: 'BH',  offSub: 'BH', desc: 'Nghỉ chế độ bảo hiểm (BH)', cellCls: 'bg-indigo-100/90 dark:bg-indigo-500/25 text-indigo-900 dark:text-indigo-200 border-indigo-300 dark:border-indigo-500/50' },
    { code: 'NB',  label: 'Nghỉ bù',            short: 'NB',  offSub: 'NB', desc: 'Nghỉ bù (NB)', cellCls: 'bg-teal-100/90 dark:bg-teal-500/25 text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-500/50' },
    { code: 'P',   label: 'Phép (cũ)',          short: 'P',   desc: 'Nghỉ phép (dữ liệu cũ)', legacy: true, cellCls: 'bg-rose-100/90 dark:bg-rose-500/25 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/50' }
  ];
  const SHIFT_MAP = Object.fromEntries(ROSTER_SHIFTS.map(s => [s.code, s]));
  const OFF_SHIFT_CODES = new Set(['OFF', 'P', 'PN', 'CP', 'KP', 'BH', 'NB']);
  function isOffShift(code) { return OFF_SHIFT_CODES.has(code); }
  const CYCLE_ORDER = ['', 'C1', 'C2', 'C3', 'HC', 'OFF', 'PN', 'CP', 'KP', 'BH', 'NB'];
  const ROTATE_NEXT = { C3: 'C2', C2: 'C1', C1: 'C3', HC: 'HC', OFF: 'OFF', OT: '', P: '', PN: '', CP: '', KP: '', BH: '', NB: '' };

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
    if (isOffShift(cleanShift)) return cleanShift;
    return cleanOt > 0 ? `${cleanShift}+${cleanOt}` : cleanShift;
  }

  let rosterViewMode = 'week'; // 'week' | 'month'
  let rosterWeekOffset = 0;    // 0 = tuần hiện tại
  let rosterMonthOffset = 0;   // 0 = tháng hiện tại
  let rosterActiveBrush = 'PICKER'; // 'PICKER' | 'C1' | 'C2' | 'C3' | 'HC' | 'OFF' | 'PN' | 'CP' | 'KP' | 'BH' | 'NB' | 'OT_2' | 'OT_3' | 'OT_4' | 'OT_CUSTOM' | ''
  const DAY_MODE_CYCLE = ['NONE', 'NORMAL', 'OT2', 'OT4', 'OFF'];
  let rosterTargetDays = new Map([[1, 'NORMAL'], [2, 'NORMAL'], [3, 'NORMAL'], [4, 'NORMAL'], [5, 'NORMAL'], [6, 'NORMAL']]); // Mặc định T2–T7 (1..6), CN = 0
  let _isPaintingRoster = false;
  let _paintDirty = false;
  let _paintVisited = new Set();
  let _handledByMouseDown = false;
  let _rosterSaveTimer = null;
  let _rosterSavePending = false;
  let _pendingRosterRender = false;
  let _rosterSearchTimer = null;
  let _paintTouchedStaff = new Set();
  let _paintTouchedDates = new Set();
  let _lastRenderedStructureKey = '';
  let _lastGroupDropdownSig = '';
  let _rosterCellBtnMap = new Map();
  let _rosterRowSumMap = new Map();
  let _rosterColSumMap = new Map();
  let _rosterGrandOtEl = null;
  let _expandedRosterGroups = new Set(); // Mặc định rỗng -> thu gọn, chỉ hiện Leader của các line có Leader
  let rosterEditMode = false; // Mặc định false (Chỉ xem), bấm "✏️ Sửa lịch" mới mở khóa sắp/sửa

  function formatLeaderDisplayName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return parts[0] || '';
    return `${parts[parts.length - 1]} ${parts[0]}`;
  }

  const SHIFT_SORT_RANK = { C1: 1, C2: 2, C3: 3, HC: 4 };

  function compareStaffByCode(a, b) {
    const ca = String(a?.code || '').trim().toUpperCase();
    const cb = String(b?.code || '').trim().toUpperCase();
    return ca.localeCompare(cb, undefined, { numeric: true, sensitivity: 'base' });
  }

  function getGroupShiftSortRank(groupName, dates, allStaff) {
    const leader = getLineLeaderForGroup(groupName, allStaff);
    if (!leader) return 0; // Nhóm Cắt cáp luôn đứng đầu
    const countShifts = (memberList) => {
      const counts = { C1: 0, C2: 0, C3: 0, HC: 0 };
      memberList.forEach(m => {
        dates.forEach(d => {
          const sc = parseRosterCell(getRosterShift(d.iso, m.code)).shift;
          if (sc in counts) counts[sc]++;
        });
      });
      let bestShift = '';
      let bestCount = 0;
      ['C1', 'C2', 'C3', 'HC'].forEach(sc => {
        if (counts[sc] > bestCount) {
          bestCount = counts[sc];
          bestShift = sc;
        }
      });
      return bestShift ? SHIFT_SORT_RANK[bestShift] : 9;
    };
    const leaderRank = countShifts([leader]);
    if (leaderRank < 9) return leaderRank;
    const groupMembers = allStaff.filter(m => m.group === groupName);
    return countShifts(groupMembers);
  }

  function sortGroupsForPeriod(groups, dates, allStaff) {
    return [...groups].sort((a, b) => {
      const aHasLeader = Boolean(getLineLeaderForGroup(a, allStaff));
      const bHasLeader = Boolean(getLineLeaderForGroup(b, allStaff));
      if (aHasLeader !== bHasLeader) return aHasLeader ? 1 : -1;
      if (aHasLeader && bHasLeader) {
        const ra = getGroupShiftSortRank(a, dates, allStaff);
        const rb = getGroupShiftSortRank(b, dates, allStaff);
        if (ra !== rb) return ra - rb;
      }
      return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    });
  }

  function getLineLeaderForGroup(groupName, allStaff = getStaffList()) {
    const members = allStaff.filter(m => m.group === groupName);
    if (members.length === 0) return null;
    const explicit = members.find(m => m.isLeader === true);
    if (explicit) return explicit;
    // Dữ liệu Firestore cũ chưa có cờ isLeader: tự lấy người đầu tiên của các line có >= 4 NV (Cắt cáp 4, 5, 6)
    const hasAnyFlag = members.some(m => typeof m.isLeader === 'boolean');
    if (!hasAnyFlag && members.length >= 4) return members[0];
    return null;
  }

  function parseSupplyOperatorNames(raw) {
    const seen = new Set();
    const out = [];
    String(raw || '').split(/[,;/]/).forEach(part => {
      const clean = part.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(clean);
    });
    return out;
  }

  function formatSupplyOperatorNames(names) {
    return parseSupplyOperatorNames(Array.isArray(names) ? names.join(', ') : names).join(', ');
  }

  function getGroupSupplyOperatorText(groupName, allStaff = getStaffList()) {
    const leader = getLineLeaderForGroup(groupName, allStaff);
    if (leader && String(leader.supplyOperator || '').trim()) {
      return String(leader.supplyOperator).trim();
    }
    const matched = allStaff.filter(m => m.group === groupName && (!leader || m.id !== leader.id) && m.isSupplyOperator === true);
    return formatSupplyOperatorNames(matched.map(m => m.name));
  }

  function isMemberSupplyOperator(member, allStaff = getStaffList()) {
    if (!member) return false;
    if (member.isSupplyOperator === true) return true;
    const leader = getLineLeaderForGroup(member.group, allStaff);
    if (leader && leader.id === member.id) return false;
    const names = parseSupplyOperatorNames(getGroupSupplyOperatorText(member.group, allStaff));
    if (names.length === 0) return false;
    const fullLower = String(member.name || '').trim().toLowerCase();
    const shortLower = formatLeaderDisplayName(member.name).toLowerCase();
    return names.some(n => {
      const nl = n.toLowerCase();
      return nl === fullLower || (shortLower && nl === shortLower);
    });
  }

  function syncGroupSupplyOperatorFromText(list, groupName, rawText) {
    const cleanText = formatSupplyOperatorNames(parseSupplyOperatorNames(rawText));
    const leader = getLineLeaderForGroup(groupName, list);
    if (leader) {
      if (cleanText) leader.supplyOperator = cleanText;
      else delete leader.supplyOperator;
    }
    const nameSet = new Set(parseSupplyOperatorNames(cleanText).map(s => s.toLowerCase()));
    list.forEach(x => {
      if (!x || x.group !== groupName) return;
      if (leader && x.id === leader.id) {
        delete x.isSupplyOperator;
        return;
      }
      const fullLower = String(x.name || '').trim().toLowerCase();
      const shortLower = formatLeaderDisplayName(x.name).toLowerCase();
      if (nameSet.has(fullLower) || (shortLower && nameSet.has(shortLower))) {
        x.isSupplyOperator = true;
      } else {
        delete x.isSupplyOperator;
      }
    });
  }

  function removeNameFromLeaderSupply(list, groupName, targetName) {
    const leader = getLineLeaderForGroup(groupName, list);
    if (!leader || !String(leader.supplyOperator || '').trim()) return;
    const fullLower = String(targetName || '').trim().toLowerCase();
    const shortLower = formatLeaderDisplayName(targetName).toLowerCase();
    const remaining = parseSupplyOperatorNames(leader.supplyOperator).filter(n => {
      const nl = n.toLowerCase();
      return nl !== fullLower && (!shortLower || nl !== shortLower);
    });
    const nextText = formatSupplyOperatorNames(remaining);
    if (nextText) leader.supplyOperator = nextText;
    else delete leader.supplyOperator;
  }

  function addNameToLeaderSupply(list, groupName, targetName) {
    const cleanTarget = String(targetName || '').trim();
    if (!cleanTarget) return;
    const leader = getLineLeaderForGroup(groupName, list);
    if (!leader) return;
    const curNames = parseSupplyOperatorNames(getGroupSupplyOperatorText(groupName, list));
    const fullLower = cleanTarget.toLowerCase();
    const shortLower = formatLeaderDisplayName(cleanTarget).toLowerCase();
    const exists = curNames.some(n => {
      const nl = n.toLowerCase();
      return nl === fullLower || (shortLower && nl === shortLower);
    });
    if (!exists) curNames.push(cleanTarget);
    const nextText = formatSupplyOperatorNames(curNames);
    if (nextText) leader.supplyOperator = nextText;
    else delete leader.supplyOperator;
  }

  function getLeaderTargetCodesForStaff(staffCode) {
    const allStaff = getStaffList();
    const member = allStaff.find(m => m.code === staffCode);
    if (!member) return { isLeader: false, group: '', codes: [staffCode] };
    const leader = getLineLeaderForGroup(member.group, allStaff);
    if (leader && leader.code === staffCode) {
      const codes = allStaff.filter(m => m.group === member.group).map(m => m.code);
      return { isLeader: true, group: member.group, codes };
    }
    return { isLeader: false, group: member.group, codes: [staffCode] };
  }

  function toggleRosterGroupExpand(groupName) {
    if (_expandedRosterGroups.has(groupName)) _expandedRosterGroups.delete(groupName);
    else _expandedRosterGroups.add(groupName);
    renderRoster();
  }

  function toggleAllRosterGroupsExpand() {
    const allStaff = getStaffList();
    const leaderGroups = Array.from(new Set(allStaff.map(m => m.group).filter(Boolean)))
      .filter(g => Boolean(getLineLeaderForGroup(g, allStaff)));
    const allExpanded = leaderGroups.length > 0 && leaderGroups.every(g => _expandedRosterGroups.has(g));
    if (allExpanded) _expandedRosterGroups.clear();
    else leaderGroups.forEach(g => _expandedRosterGroups.add(g));
    renderRoster();
  }

  function setGroupLeader(staffId) {
    if (!canEditRoster()) return;
    const list = getStaffList();
    const target = list.find(m => m.id === staffId);
    if (!target) return;
    const prevSupply = getGroupSupplyOperatorText(target.group, list);
    list.forEach(m => {
      if (m.group === target.group) {
        m.isLeader = m.id === target.id;
        delete m.supplyOperator;
      }
    });
    delete target.isSupplyOperator;
    if (prevSupply) {
      target.supplyOperator = prevSupply;
      syncGroupSupplyOperatorFromText(list, target.group, prevSupply);
    }
    if (_rosterSaveTimer) {
      clearTimeout(_rosterSaveTimer);
      _rosterSaveTimer = null;
    }
    _rosterSavePending = false;
    saveState();
    showToast(`👑 Đã chọn ${formatLeaderDisplayName(target.name)} (${target.code}) làm Leader của ${target.group}!`, '👑');
  }

  function flushRosterSave() {
    if (_rosterSaveTimer) {
      clearTimeout(_rosterSaveTimer);
      _rosterSaveTimer = null;
    }
    if (!_rosterSavePending) return;
    _rosterSavePending = false;
    saveState(true);
  }

  function scheduleRosterSave(delayMs = 450) {
    _rosterSavePending = true;
    if (_rosterSaveTimer) clearTimeout(_rosterSaveTimer);
    _rosterSaveTimer = setTimeout(flushRosterSave, delayMs);
  }

  function onRosterSearchInput() {
    clearTimeout(_rosterSearchTimer);
    _rosterSearchTimer = setTimeout(() => renderRoster(), 120);
  }

  window.addEventListener('beforeunload', () => {
    if (_rosterSavePending) flushRosterSave();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && _rosterSavePending) flushRosterSave();
  });

  window.addEventListener('mouseup', () => {
    if (_isPaintingRoster) {
      _isPaintingRoster = false;
      _paintVisited.clear();
      if (_paintDirty) {
        _paintDirty = false;
        refreshRosterSummaries(_paintTouchedStaff, _paintTouchedDates);
        _paintTouchedStaff.clear();
        _paintTouchedDates.clear();
        scheduleRosterSave();
      }
      if (_pendingRosterRender) {
        _pendingRosterRender = false;
        renderRoster();
      }
    }
  });

  function isRosterAdmin() {
    return Boolean(typeof AppState !== 'undefined' && AppState.currentUser && AppState.currentUser.role === 'admin');
  }

  function getRosterLeaderGroup() {
    if (typeof AppState === 'undefined' || !AppState.currentUser || AppState.currentUser.role !== 'leader') return '';
    return String(AppState.currentUser.leaderGroup || '').trim();
  }

  function isRosterLeader() {
    return Boolean(getRosterLeaderGroup());
  }

  const SELF_EDIT_ROSTER_MAP = {
    dongtruong: 'AF3003',
    tan2002: 'AF1159'
  };
  const SELF_EDIT_STAFF_CODES = new Set(['AF3003', 'AF1159']);

  function getRosterSelfEditableStaffCode() {
    if (typeof AppState === 'undefined' || !AppState.currentUser) return '';
    if (isRosterAdmin() || isRosterLeader()) return '';
    const uname = String(AppState.currentUser.username || '').trim().toLowerCase();
    if (SELF_EDIT_ROSTER_MAP[uname]) return SELF_EDIT_ROSTER_MAP[uname];
    const curName = String(AppState.currentUser.name || '').trim().toLowerCase();
    if (!curName) return '';
    const matched = getStaffList().find(m =>
      m && SELF_EDIT_STAFF_CODES.has(String(m.code || '').trim().toUpperCase()) &&
      String(m.name || '').trim().toLowerCase() === curName
    );
    return matched ? String(matched.code).trim().toUpperCase() : '';
  }

  function isRosterSelfEditor() {
    return Boolean(getRosterSelfEditableStaffCode());
  }

  function canSelfEditStaff(staffObj) {
    if (!rosterEditMode || !staffObj) return false;
    const selfCode = getRosterSelfEditableStaffCode();
    if (!selfCode) return false;
    return String(staffObj.code || '').trim().toUpperCase() === selfCode;
  }

  function canToggleRosterEdit() {
    return isRosterAdmin() || isRosterLeader() || isRosterSelfEditor();
  }

  function canEditRoster() {
    return isRosterAdmin() && rosterEditMode;
  }

  function canLeaderEditStaff(staffObj) {
    if (!isRosterLeader() || !rosterEditMode || !staffObj) return false;
    return String(staffObj.group || '').trim() === getRosterLeaderGroup();
  }

  function canEditCellForStaff(staffObj) {
    return canEditRoster() || canLeaderEditStaff(staffObj) || canSelfEditStaff(staffObj);
  }

  function syncRosterEditModeUI() {
    const isAdmin = isRosterAdmin();
    const isLeader = isRosterLeader();
    const isSelf = isRosterSelfEditor();
    if (!isAdmin && !isLeader && !isSelf && rosterEditMode) {
      rosterEditMode = false;
    }
    const editing = (isAdmin || isLeader || isSelf) && rosterEditMode;
    const leaderGroup = isLeader ? getRosterLeaderGroup() : '';
    const selfCode = isSelf ? getRosterSelfEditableStaffCode() : '';
    const btn = document.getElementById('btnToggleRosterEdit');
    if (btn) {
      if (!isAdmin && !isLeader && !isSelf) {
        btn.classList.add('hidden');
      } else {
        btn.innerHTML = editing
          ? '<span>✓ Xong (Khóa)</span>'
          : (isLeader
              ? '<span>✏️ Sửa lịch tổ</span>'
              : (isSelf ? '<span>✏️ Sửa lịch của tôi</span>' : '<span>✏️ Sửa lịch</span>'));
        btn.className = editing
          ? 'px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 ring-2 ring-amber-300/80'
          : (isLeader
              ? 'px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5'
              : (isSelf
                  ? 'px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5'
                  : 'px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5'));
        btn.title = editing
          ? 'Lưu và khóa lại chế độ chỉ xem'
          : (isLeader
              ? `Bật chỉnh sửa trạng thái OT / nghỉ cho tổ ${leaderGroup}`
              : (isSelf
                  ? `Bật chỉnh sửa lịch đi ca của bản thân (${selfCode})`
                  : 'Bật chế độ chỉnh sửa để sắp/sửa lịch đi ca'));
      }
    }
    const badge = document.getElementById('rosterEditStatusBadge');
    if (badge) {
      if (!isAdmin && !isLeader && !isSelf) {
        badge.classList.add('hidden');
      } else if (isLeader) {
        badge.textContent = editing ? `✏️ Đang sửa (${leaderGroup})` : `⭐ Tổ ${leaderGroup}`;
        badge.className = editing
          ? 'px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold whitespace-nowrap'
          : 'px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold whitespace-nowrap';
      } else if (isSelf) {
        badge.textContent = editing ? `✏️ Đang sửa (${selfCode})` : `👤 Tự sửa lịch (${selfCode})`;
        badge.className = editing
          ? 'px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold whitespace-nowrap'
          : 'px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold whitespace-nowrap';
      } else {
        badge.textContent = editing ? '✏️ Đang sửa lịch' : '🔒 Chỉ xem';
        badge.className = editing
          ? 'px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold whitespace-nowrap'
          : 'px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold whitespace-nowrap';
      }
    }
    const toolbar = document.getElementById('rosterEditToolbar');
    if (toolbar) toolbar.classList.toggle('hidden', !(isAdmin && rosterEditMode));
    const addBtn = document.getElementById('btnAddRosterStaff');
    if (addBtn) addBtn.classList.toggle('hidden', !(isAdmin && rosterEditMode));
  }

  function toggleRosterEditMode(forceState = null) {
    if (!canToggleRosterEdit()) {
      rosterEditMode = false;
      syncRosterEditModeUI();
      return;
    }
    const next = typeof forceState === 'boolean' ? forceState : !rosterEditMode;
    if (rosterEditMode && !next) {
      closeRosterQuickPopover();
      _isPaintingRoster = false;
      _paintVisited.clear();
      if (_rosterSavePending) flushRosterSave();
    }
    rosterEditMode = next;
    const isLeader = isRosterLeader();
    const leaderGroup = isLeader ? getRosterLeaderGroup() : '';
    const isSelf = isRosterSelfEditor();
    const selfCode = isSelf ? getRosterSelfEditableStaffCode() : '';
    if (next && isLeader && leaderGroup) {
      _expandedRosterGroups.add(leaderGroup);
    }
    syncRosterEditModeUI();
    renderRoster();
    if (typeof forceState !== 'boolean') {
      if (next) {
        showToast(
          isLeader
            ? `✏️ Đã mở chế độ sửa tổ ${leaderGroup} — bấm vào ô nhân viên để đổi tăng ca / nghỉ`
            : (isSelf
                ? `✏️ Đã mở chế độ tự sửa lịch (${selfCode}) — bấm vào các ô của bạn để đổi ca / OT / nghỉ`
                : '✏️ Đã mở chế độ Sửa Lịch — chọn cọ hoặc bấm ô để xếp ca'),
          '✏️'
        );
      } else {
        showToast('🔒 Đã lưu và khóa lại chế độ chỉ xem', '🔒');
      }
    }
  }

  function exitRosterEditModeIfActive() {
    if (!rosterEditMode) return;
    toggleRosterEditMode(false);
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
    AppState.staffList.forEach(m => {
      if (!m || !m.code) return;
      const code = String(m.code).trim().toUpperCase();
      const curName = String(m.name || '').trim();
      if (code === 'AF1156' && curName === 'Toàn Nguyễn') m.name = 'Nguyễn Thanh Toàn';
      if (code === 'AF0345' && curName === 'Phương Trần') m.name = 'Trần Hoàng Phương';
      if (code === 'AF0820' && !m.position) m.position = 'Cable Cutting Operations & Coordination';
      if ((code === 'AF3003' || code === 'AF1159') && !m.position) m.position = 'Cable Cutting Calculation Support';
    });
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
    closeRosterQuickPopover();
    rosterViewMode = mode === 'month' ? 'month' : 'week';
    renderRoster();
  }

  function shiftRosterPeriod(delta) {
    closeRosterQuickPopover();
    if (rosterViewMode === 'month') rosterMonthOffset += delta;
    else rosterWeekOffset += delta;
    renderRoster();
  }

  function resetRosterToCurrent() {
    closeRosterQuickPopover();
    rosterWeekOffset = 0;
    rosterMonthOffset = 0;
    renderRoster();
  }

  function setRosterBrush(brush) {
    closeRosterQuickPopover();
    rosterActiveBrush = brush;
    renderRosterBrushBar();
    // Tự đồng bộ xuống dropdown "Gán nhanh cả tổ" để bấm Áp Dụng Tổ ra đúng ca/OT đang chọn
    const qShift = document.getElementById('rosterQuickShift');
    const qOt = document.getElementById('rosterQuickOt');
    if (qShift) {
      if (['C1', 'C2', 'C3', 'HC', 'OFF', 'PN', 'CP', 'KP', 'BH', 'NB', ''].includes(brush)) {
        qShift.value = brush;
      } else if (brush === 'OT_2' || brush === 'OT_3' || brush === 'OT_4') {
        qShift.value = 'KEEP_OT';
        if (qOt) qOt.value = brush === 'OT_4' ? '4' : (brush === 'OT_3' ? '3' : '2');
      }
    }
  }

  function onRosterQuickShiftChange() {
    const val = document.getElementById('rosterQuickShift')?.value;
    if (['C1', 'C2', 'C3', 'HC', 'OFF', 'PN', 'CP', 'KP', 'BH', 'NB', ''].includes(val)) {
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
      const layoutCls = 'roster-dow-btn inline-flex items-center justify-center rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap select-none';
      if (mode === 'NORMAL') {
        btn.textContent = dayLabel;
        btn.className = `${layoutCls} shadow-2xs ${dow === 0 ? 'bg-rose-500 text-white' : 'bg-blue-600 text-white'}`;
        btn.title = `${dayLabel}: Ca thường (bấm: +2h OT)`;
      } else if (mode === 'OT2') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-95">+2</span>`;
        btn.className = `${layoutCls} shadow-2xs bg-amber-500 text-white`;
        btn.title = `${dayLabel}: +2h OT (bấm: +4h OT)`;
      } else if (mode === 'OT4') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-95">+4</span>`;
        btn.className = `${layoutCls} shadow-2xs bg-orange-600 text-white`;
        btn.title = `${dayLabel}: +4h OT (bấm: OFF)`;
      } else if (mode === 'OFF') {
        btn.innerHTML = `${dayLabel}<span class="ml-0.5 text-[9px] opacity-90">OFF</span>`;
        btn.className = `${layoutCls} shadow-2xs bg-slate-600 text-white`;
        btn.title = `${dayLabel}: OFF (bấm: Bỏ chọn)`;
      } else {
        btn.textContent = dayLabel;
        btn.className = `${layoutCls} ${dow === 0 ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700/60'}`;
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
        const base = (cur.shift && !isOffShift(cur.shift)) ? cur.shift : 'OT';
        return formatRosterCell(base, ot);
      }
      if (shift === '') return '';
      if (isOffShift(shift)) return shift;
      return formatRosterCell(shift, ot);
    }
    // NORMAL
    if (shift === 'KEEP_OT') {
      const cur = parseRosterCell(currentRaw);
      if (defaultOtHours > 0) {
        const base = (cur.shift && !isOffShift(cur.shift)) ? cur.shift : 'OT';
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

  function getRosterCellClass(info, ot, admin) {
    const baseCls = 'roster-cell-btn w-full min-h-[34px] px-1 py-0.5 rounded-lg border text-[11px] font-mono font-extrabold leading-tight';
    const cursorCls = admin ? 'cursor-pointer select-none' : 'cursor-default';
    const stateCls = info
      ? info.cellCls
      : 'border-dashed border-slate-200/80 dark:border-slate-700/60 text-slate-300 dark:text-slate-600 hover:border-blue-400';
    return `${baseCls} ${cursorCls} ${stateCls} ${ot > 0 ? 'ring-1 ring-orange-400/80' : ''}`;
  }

  function getRosterCellInnerHtml(info, ot) {
    if (info && info.offSub) {
      return `<span>OFF</span><span class="block text-[9px] leading-tight font-extrabold opacity-90">${info.offSub}</span>`;
    }
    return `<span>${info ? info.short : '·'}</span>${ot > 0 ? `<span class="block text-[9px] leading-tight font-extrabold text-orange-600 dark:text-orange-300">+${ot}h</span>` : ''}`;
  }

  function applyCellButtonDom(btn, raw, admin) {
    const { shift: sc, ot } = parseRosterCell(raw);
    const info = sc ? SHIFT_MAP[sc] : null;
    btn.className = getRosterCellClass(info, ot, admin);
    btn.innerHTML = getRosterCellInnerHtml(info, ot);
    btn.setAttribute('data-roster-val', raw || '');
    const baseTitle = btn.getAttribute('data-base-title');
    if (baseTitle) {
      btn.title = `${baseTitle}${info ? ' • ' + info.label : ''}${ot > 0 ? ' • Tăng ca +' + ot + 'h' : ''}`;
    }
  }

  function patchRosterCellOnly(dateISO, staffCode) {
    const key = `${dateISO}|${staffCode}`;
    const btn = _rosterCellBtnMap.get(key) || document.querySelector(`[data-roster-cell="${key}"]`);
    if (!btn) return;
    const member = getStaffList().find(x => x.code === staffCode);
    applyCellButtonDom(btn, getRosterShift(dateISO, staffCode), canEditCellForStaff(member));
  }

  function refreshRosterSummaries(affectedStaffCodes = null, affectedDateISOs = null) {
    const { dates } = getActiveDates();
    const staff = getFilteredStaff();

    // Cập nhật tổng Công/OT của các dòng nhân viên bị ảnh hưởng (hoặc toàn bộ dòng đang hiển thị)
    const targetStaffCodes = affectedStaffCodes ? new Set(affectedStaffCodes) : null;
    staff.forEach(m => {
      if (targetStaffCodes && !targetStaffCodes.has(m.code)) return;
      const rowSumEl = _rosterRowSumMap.get(m.code) || document.querySelector(`[data-roster-rowsum="${m.code}"]`);
      if (!rowSumEl) return;
      let workDays = 0;
      let totalOt = 0;
      dates.forEach(d => {
        const parsed = parseRosterCell(getRosterShift(d.iso, m.code));
        if (parsed.shift && !isOffShift(parsed.shift)) workDays++;
        totalOt += parsed.ot;
      });
      const otR = Math.round(totalOt * 10) / 10;
      rowSumEl.innerHTML = `<div><span class="font-extrabold text-slate-900 dark:text-white">${workDays}</span><span class="text-[10px] text-slate-400">n</span></div>${otR > 0 ? `<div class="text-[10px] font-extrabold text-orange-600 dark:text-orange-300">⚡${otR}h</div>` : ''}`;
    });

    // Cập nhật tổng quân số + OT của các cột ngày bị ảnh hưởng (hoặc toàn bộ cột đang hiển thị)
    const targetDates = affectedDateISOs ? new Set(affectedDateISOs) : null;
    const baseColCls = 'px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-l border-slate-200/70 dark:border-slate-700/70';
    const colBorderCls = 'border-t border-slate-200/80 dark:border-slate-700/80';
    const otBorderCls = 'border-t border-orange-200/80 dark:border-orange-800/60';
    dates.forEach(d => {
      if (targetDates && !targetDates.has(d.iso)) return;
      const counts = { C1: 0, C2: 0, C3: 0, HC: 0 };
      let otSum = 0;
      staff.forEach(m => {
        const parsed = parseRosterCell(getRosterShift(d.iso, m.code));
        if (parsed.shift in counts) counts[parsed.shift]++;
        otSum += parsed.ot;
      });
      ['C1', 'C2', 'C3', 'HC'].forEach(code => {
        const key = `${code}|${d.iso}`;
        const td = _rosterColSumMap.get(key) || document.querySelector(`[data-roster-colsum="${key}"]`);
        if (!td) return;
        const cnt = counts[code];
        td.textContent = cnt;
        td.className = `${baseColCls} ${colBorderCls} ${cnt > 0 ? '' : 'text-slate-300 dark:text-slate-600'}`;
      });
      const otKey = `OT|${d.iso}`;
      const otTd = _rosterColSumMap.get(otKey) || document.querySelector(`[data-roster-colsum="${otKey}"]`);
      if (otTd) {
        const h = Math.round(otSum * 10) / 10;
        otTd.textContent = h > 0 ? `${h}h` : '0';
        otTd.className = `${baseColCls} ${otBorderCls} ${h > 0 ? 'text-orange-600 dark:text-orange-300' : 'text-slate-300 dark:text-slate-600'}`;
      }
    });

    const grandOtTd = _rosterGrandOtEl || document.getElementById('rosterGrandOtCell');
    if (grandOtTd) {
      let grand = 0;
      dates.forEach(d => {
        staff.forEach(m => { grand += parseRosterCell(getRosterShift(d.iso, m.code)).ot; });
      });
      grandOtTd.textContent = `${Math.round(grand * 10) / 10}h`;
    }
    // Cập nhật badge số NV khác ca so với Leader của từng line
    const allStaffForDiff = getStaffList();
    document.querySelectorAll('[data-roster-diffbadge]').forEach(el => {
      const gName = el.getAttribute('data-roster-diffbadge');
      const leader = getLineLeaderForGroup(gName, allStaffForDiff);
      if (!leader) {
        el.textContent = '';
        el.classList.add('hidden');
        return;
      }
      const others = allStaffForDiff.filter(m => m.group === gName && m.id !== leader.id);
      const diffCount = others.filter(o => dates.some(d => getRosterShift(d.iso, o.code) !== getRosterShift(d.iso, leader.code))).length;
      if (diffCount > 0) {
        el.textContent = `· ${diffCount} NV khác ca`;
        el.classList.remove('hidden');
      } else {
        el.textContent = '';
        el.classList.add('hidden');
      }
    });
    updateRosterKpisAndTotals();
  }

  function applyBrushToCell(dateISO, staffCode, deferSave = false) {
    if (!canEditRoster()) return;
    const raw = getRosterShift(dateISO, staffCode);
    const { shift: curShift, ot: curOt } = parseRosterCell(raw);
    let next = '';

    if (rosterActiveBrush === 'OT_2' || rosterActiveBrush === 'OT_3' || rosterActiveBrush === 'OT_4') {
      const targetOt = rosterActiveBrush === 'OT_4' ? 4 : (rosterActiveBrush === 'OT_3' ? 3 : 2);
      if (isOffShift(curShift) || !curShift) {
        next = curShift === 'OT' && curOt === targetOt ? '' : `OT+${targetOt}`;
      } else {
        const nextOt = curOt === targetOt ? 0 : targetOt;
        next = formatRosterCell(curShift, nextOt);
      }
    } else if (rosterActiveBrush === 'OT_CUSTOM') {
      const inp = prompt(`Nhập số giờ tăng ca (OT) cho ${staffCode} ngày ${dateISO} (nhập 0 để xóa OT):`, curOt > 0 ? String(curOt) : '3');
      if (inp === null) return;
      const val = Number(String(inp).replace(/,/g, '.').trim());
      if (!Number.isFinite(val) || val < 0) {
        alert('Số giờ tăng ca không hợp lệ!');
        return;
      }
      if (val === 0) {
        next = curShift === 'OT' ? '' : curShift;
      } else {
        const base = (curShift && !isOffShift(curShift)) ? curShift : 'OT';
        next = formatRosterCell(base, val);
      }
    } else if (rosterActiveBrush === '') {
      next = '';
    } else {
      next = (curShift === rosterActiveBrush && curOt === 0) ? '' : formatRosterCell(rosterActiveBrush, 0);
    }

    setRosterShiftValue(dateISO, staffCode, next);
    patchRosterCellOnly(dateISO, staffCode);
    if (deferSave) {
      _paintDirty = true;
      _paintTouchedStaff.add(staffCode);
      _paintTouchedDates.add(dateISO);
    } else {
      refreshRosterSummaries([staffCode], [dateISO]);
      scheduleRosterSave();
    }
  }

  function onRosterCellMouseDown(e, dateISO, staffCode) {
    if (!canEditRoster()) return;
    if (e && e.button !== 0) return;
    if (rosterActiveBrush === 'PICKER') return;
    _handledByMouseDown = true;
    if (rosterActiveBrush === 'OT_CUSTOM') {
      applyBrushToCell(dateISO, staffCode, false);
      setTimeout(() => { _handledByMouseDown = false; }, 0);
      return;
    }
    _isPaintingRoster = true;
    _paintVisited.clear();
    _paintTouchedStaff.clear();
    _paintTouchedDates.clear();
    _paintVisited.add(`${dateISO}|${staffCode}`);
    applyBrushToCell(dateISO, staffCode, true);
  }

  function onRosterCellMouseEnter(dateISO, staffCode) {
    if (!_isPaintingRoster || !canEditRoster()) return;
    if (rosterActiveBrush === 'PICKER' || rosterActiveBrush === 'OT_CUSTOM') return;
    const key = `${dateISO}|${staffCode}`;
    if (_paintVisited.has(key)) return;
    _paintVisited.add(key);
    applyBrushToCell(dateISO, staffCode, true);
  }

  function onRosterCellClick(dateISO, staffCode, btnEl, e) {
    if (_handledByMouseDown) {
      _handledByMouseDown = false;
      return;
    }
    if (rosterActiveBrush === 'PICKER') {
      openRosterQuickPopover(dateISO, staffCode, btnEl, e);
      return;
    }
    applyBrushToCell(dateISO, staffCode, false);
  }

  function quickFillStaffWeek(staffCode) {
    if (!canEditRoster()) return;
    const { dates } = getActiveDates();
    const targetMap = rosterTargetDays.size > 0
      ? rosterTargetDays
      : new Map([[1, 'NORMAL'], [2, 'NORMAL'], [3, 'NORMAL'], [4, 'NORMAL'], [5, 'NORMAL'], [6, 'NORMAL']]);

    let shift = 'C1';
    let defaultOt = 0;
    if (rosterActiveBrush === 'OT_2' || rosterActiveBrush === 'OT_3' || rosterActiveBrush === 'OT_4') {
      shift = 'KEEP_OT';
      defaultOt = rosterActiveBrush === 'OT_4' ? 4 : (rosterActiveBrush === 'OT_3' ? 3 : 2);
    } else if (['C1', 'C2', 'C3', 'HC', 'OFF', 'PN', 'CP', 'KP', 'BH', 'NB', 'P', ''].includes(rosterActiveBrush)) {
      shift = rosterActiveBrush;
    }

    const touchedDates = [];
    dates.forEach(d => {
      const dayMode = targetMap.get(d.dow);
      if (!dayMode) return;
      const nextVal = computeCellForDayMode(dayMode, shift, defaultOt, getRosterShift(d.iso, staffCode));
      setRosterShiftValue(d.iso, staffCode, nextVal);
      patchRosterCellOnly(d.iso, staffCode);
      touchedDates.push(d.iso);
    });
    if (touchedDates.length > 0) {
      refreshRosterSummaries([staffCode], touchedDates);
      scheduleRosterSave();
    }
    const targetText = staffCode;
    if (shift === 'KEEP_OT') {
      showToast(`Đã gắn +${defaultOt}h OT cho ${targetText} theo các ngày đã chọn`, '⚡');
    } else {
      showToast(`Đã điền ${shift ? (SHIFT_MAP[shift]?.label || shift) : 'Xóa trống'} cho ${targetText}`, '✓');
    }
  }

  function assignGroupShiftForPeriod() {
    if (!canEditRoster()) return;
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

    const touchedDates = [];
    const memberCodes = members.map(m => m.code);
    dates.forEach(d => {
      const dayMode = rosterTargetDays.get(d.dow);
      if (!dayMode) return;
      touchedDates.push(d.iso);
      members.forEach(m => {
        const nextVal = computeCellForDayMode(dayMode, shift, otHours, getRosterShift(d.iso, m.code));
        setRosterShiftValue(d.iso, m.code, nextVal);
        patchRosterCellOnly(d.iso, m.code);
      });
    });
    if (touchedDates.length > 0) {
      refreshRosterSummaries(memberCodes, touchedDates);
      scheduleRosterSave();
      renderRoster();
    }
    const label = shift === 'KEEP_OT'
      ? (otHours > 0 ? `gắn +${otHours}h OT (giữ nguyên ca)` : 'xóa OT (giữ nguyên ca)')
      : (shift ? formatRosterCell(shift, otHours) : 'Xóa trống');
    showToast(`Đã áp dụng "${label}" cho tổ ${group} (${members.length} NV · ${pickedDayNames})`, '👥');
  }

  function copyStaffScheduleToGroup(sourceCode) {
    const staff = getStaffList();
    const src = staff.find(m => m.code === sourceCode);
    if (!src) return;
    if (!canEditRoster() && !canLeaderEditStaff(src)) return;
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
        patchRosterCellOnly(d.iso, m.code);
      });
    });
    refreshRosterSummaries(members.map(m => m.code), dates.map(d => d.iso));
    scheduleRosterSave();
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
    const allStaff = getStaffList();
    const groups = sortGroupsForPeriod(Array.from(new Set(staff.map(m => m.group))), dates, allStaff);
    const lines = [];
    lines.push(`📅 LỊCH ĐI CA — ${groupFilter === 'ALL' ? 'TOÀN XƯỞNG CẮT CÁP' : groupFilter.toUpperCase()}`);
    lines.push(`🗓️ ${title}`);

    groups.forEach(g => {
      const rawMembers = staff.filter(m => m.group === g).sort(compareStaffByCode);
      const leader = getLineLeaderForGroup(g, allStaff);
      const members = (leader && rawMembers.some(m => m.id === leader.id))
        ? [leader, ...rawMembers.filter(m => m.id !== leader.id)]
        : rawMembers;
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
          if (shift && !isOffShift(shift)) workDays++;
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
    if (!canEditRoster()) return;
    if (rosterViewMode !== 'week') {
      showToast('Hãy chuyển sang chế độ "Theo Tuần" để copy/xoay từ tuần trước!', 'ℹ️');
      return;
    }
    const prevMon = getMondayOfWeek(rosterWeekOffset - 1);
    const curMon = getMondayOfWeek(rosterWeekOffset);
    const groupFilter = document.getElementById('rosterFilterGroup')?.value || 'ALL';
    const staff = getFilteredStaff();
    let count = 0;
    const touchedStaff = new Set();
    const touchedDates = new Set();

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
          patchRosterCellOnly(curISO, m.code);
          touchedStaff.add(m.code);
          touchedDates.add(curISO);
          count++;
        }
      });
    }
    if (count === 0) {
      showToast('Tuần trước chưa có lịch ca nào để sao chép!', 'ℹ️');
      return;
    }
    refreshRosterSummaries(touchedStaff, touchedDates);
    scheduleRosterSave();
    renderRoster();
    const scopeText = groupFilter === 'ALL' ? 'toàn xưởng' : `tổ ${groupFilter}`;
    showToast(rotate
      ? `Đã xoay ca (C3→C2→C1) từ tuần trước cho ${scopeText} (${count} ô)!`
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

    const allStaff = getStaffList();
    const orderedGroups = sortGroupsForPeriod(Array.from(new Set(staff.map(m => m.group))), dates, allStaff);
    const orderedExportStaff = [];
    orderedGroups.forEach(g => {
      const rawMembers = staff.filter(m => m.group === g).sort(compareStaffByCode);
      const leader = getLineLeaderForGroup(g, allStaff);
      if (leader && rawMembers.some(m => m.id === leader.id)) {
        orderedExportStaff.push(leader, ...rawMembers.filter(m => m.id !== leader.id));
      } else {
        orderedExportStaff.push(...rawMembers);
      }
    });

    orderedExportStaff.forEach(m => {
      let workDays = 0;
      let totalOt = 0;
      const cols = dates.map(d => {
        const raw = getRosterShift(d.iso, m.code);
        const { shift, ot } = parseRosterCell(raw);
        if (shift && !isOffShift(shift)) workDays++;
        totalOt += ot;
        return raw || '';
      });
      rows.push([m.code, m.name, m.group, ...cols, workDays, Math.round(totalOt * 10) / 10]);
    });

    // Dòng tổng nhân sự theo từng ca mỗi ngày
    ['C1', 'C2', 'C3', 'HC', 'OFF', 'PN', 'CP', 'KP', 'BH', 'NB'].forEach(sc => {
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
        const hay = `${m.code} ${m.name} ${m.group} ${m.position || ''} ${m.supplyOperator || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function populateGroupDropdowns() {
    const allStaff = getStaffList();
    const groups = Array.from(new Set(allStaff.map(m => m.group).filter(Boolean)));
    const counts = groups.map(g => allStaff.filter(m => m.group === g).length);
    const groupSig = `${allStaff.length}|${groups.map((g, i) => `${g}:${counts[i]}`).join(',')}`;
    const filterSel = document.getElementById('rosterFilterGroup');
    const quickSel = document.getElementById('rosterQuickGroup');

    if (groupSig !== _lastGroupDropdownSig) {
      _lastGroupDropdownSig = groupSig;
      if (filterSel) {
        const prev = filterSel.value || 'ALL';
        filterSel.innerHTML = '<option value="ALL">-- Tất cả tổ (' + allStaff.length + ' NV) --</option>' +
          groups.map((g, i) => `<option value="${escapeHtml(g)}">${escapeHtml(g)} (${counts[i]} NV)</option>`).join('');
        if (Array.from(filterSel.options).some(o => o.value === prev)) filterSel.value = prev;
      }

      if (quickSel) {
        const prev = quickSel.value;
        quickSel.innerHTML = groups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
        if (prev && Array.from(quickSel.options).some(o => o.value === prev)) quickSel.value = prev;
      }
    }

    if (quickSel && filterSel && filterSel.value !== 'ALL' && Array.from(quickSel.options).some(o => o.value === filterSel.value)) {
      quickSel.value = filterSel.value;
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
    if (bar.dataset.initialized !== '1') {
      const brushes = [
        { id: 'PICKER', label: '🎯 Chọn nhanh 1 chạm', cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 border-blue-300 dark:border-blue-700' },
        ...ROSTER_SHIFTS.filter(s => s.code !== 'OT' && !s.legacy).map(s => ({ id: s.code, label: s.offSub ? `OFF/${s.offSub} · ${s.label}` : `${s.short} · ${s.label}`, cls: s.cellCls })),
        { id: 'OT_2', label: '⚡ +2h OT', cls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-500/50' },
        { id: 'OT_3', label: '⚡ +3h OT', cls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-900 dark:text-orange-200 border-orange-300 dark:border-orange-500/60' },
        { id: 'OT_4', label: '⚡ +4h OT', cls: 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-900 dark:text-orange-200 border-orange-400 dark:border-orange-500/60' },
        { id: 'OT_CUSTOM', label: '⚡ OT nhập giờ', cls: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-700' },
        { id: '', label: '🧹 Tẩy ô', cls: 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800' }
      ];
      bar.innerHTML = brushes.map(b => {
        const baseCls = `roster-brush-btn px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer whitespace-nowrap ${b.cls}`;
        return `
          <button type="button" data-roster-brush="${b.id}" data-base-cls="${baseCls}" onclick="setRosterBrush('${b.id}')" class="${baseCls}">
            ${b.label}
          </button>
        `;
      }).join('');
      bar.dataset.initialized = '1';
    }
    bar.querySelectorAll('[data-roster-brush]').forEach(btn => {
      const active = rosterActiveBrush === btn.getAttribute('data-roster-brush');
      const baseCls = btn.getAttribute('data-base-cls') || '';
      btn.className = `${baseCls} ${active ? 'ring-2 ring-blue-500 scale-[1.03] shadow-sm' : 'opacity-75 hover:opacity-100'}`;
    });
  }

  function renderRoster() {
    if (_isPaintingRoster) {
      _pendingRosterRender = true;
      return;
    }
    const container = document.getElementById('rosterTableContainer');
    if (!container) return;

    syncRosterEditModeUI();
    populateGroupDropdowns();
    renderRosterBrushBar();
    renderRosterTargetDaysBar();

    const canEdit = canEditRoster();
    const { dates, title } = getActiveDates();
    const titleEl = document.getElementById('rosterPeriodTitle');
    if (titleEl) titleEl.textContent = title;

    const btnW = document.getElementById('btnRosterViewWeek');
    const btnM = document.getElementById('btnRosterViewMonth');
    const activeTabCls = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-xs cursor-pointer';
    const idleTabCls = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer';
    if (btnW) btnW.className = rosterViewMode === 'week' ? activeTabCls : idleTabCls;
    if (btnM) btnM.className = rosterViewMode === 'month' ? activeTabCls : idleTabCls;

    const staff = getFilteredStaff();
    const allStaff = getStaffList();
    const kw = (document.getElementById('rosterSearchInput')?.value || '').trim();
    const badgeEl = document.getElementById('badgeRosterCount');
    if (badgeEl) badgeEl.textContent = `${allStaff.length} NV`;

    const leaderGroupsAll = Array.from(new Set(allStaff.map(m => m.group).filter(Boolean)))
      .filter(g => Boolean(getLineLeaderForGroup(g, allStaff)));
    const allLeaderGroupsExpanded = leaderGroupsAll.length > 0 && leaderGroupsAll.every(g => _expandedRosterGroups.has(g));
    const btnExpandAll = document.getElementById('btnRosterToggleExpandAll');
    if (btnExpandAll) {
      btnExpandAll.textContent = allLeaderGroupsExpanded ? '👑 Chỉ hiện Leader' : '👥 Hiện tất cả NV';
    }

    const rawGroups = Array.from(new Set(staff.map(m => m.group)));
    const groupOrder = sortGroupsForPeriod(rawGroups, dates, allStaff);
    const expandedKey = Array.from(_expandedRosterGroups).sort().join(',');
    const roleKey = isRosterAdmin()
      ? 'A'
      : (isRosterLeader()
          ? 'L:' + getRosterLeaderGroup()
          : (isRosterSelfEditor() ? 'S:' + getRosterSelfEditableStaffCode() : 'W'));
    const structureKey = `${rosterViewMode}|${dates[0]?.iso || ''}|${dates.length}|${roleKey}|${rosterEditMode ? 1 : 0}|${kw ? 1 : 0}|${expandedKey}|${groupOrder.join(',')}|${staff.map(m => `${m.id}:${m.code}:${m.name}:${m.group}:${m.position || ''}:${m.supplyOperator || ''}:${m.isSupplyOperator ? 1 : 0}:${m.isLeader === true ? 1 : (m.isLeader === false ? 0 : '')}`).join(',')}`;
    // Fast path: cập nhật in-place các ô thay đổi, không dựng lại cả bảng / không nhảy cuộn
    if (container.firstElementChild && structureKey === _lastRenderedStructureKey && _rosterCellBtnMap.size > 0) {
      const changedStaff = new Set();
      const changedDates = new Set();
      dates.forEach(d => {
        staff.forEach(m => {
          const btn = _rosterCellBtnMap.get(`${d.iso}|${m.code}`);
          if (!btn) return;
          const raw = getRosterShift(d.iso, m.code);
          const prevRaw = btn.getAttribute('data-roster-val') || '';
          if (raw !== prevRaw) {
            applyCellButtonDom(btn, raw, canEditCellForStaff(m));
            changedStaff.add(m.code);
            changedDates.add(d.iso);
          }
        });
      });
      if (changedStaff.size > 0) refreshRosterSummaries(changedStaff, changedDates);
      else updateRosterKpisAndTotals();
      return;
    }

    const prevScrollTop = container.scrollTop;
    const prevScrollLeft = container.scrollLeft;

    updateRosterKpisAndTotals();

    const isMonth = rosterViewMode === 'month';
    const cellW = isMonth ? 'min-w-[44px] w-[44px]' : 'min-w-[64px] sm:min-w-[82px]';

    const headDaysHtml = dates.map(d => `
      <th class="px-1.5 py-2 text-center border-b border-l border-slate-200 dark:border-slate-700/80 ${cellW} ${d.isToday ? 'bg-blue-50/90 dark:bg-sky-900/40 text-blue-700 dark:text-sky-300' : (d.isSunday ? 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300' : '')}">
        <div class="text-[10px] font-bold uppercase">${d.dowLabel}</div>
        <div class="font-mono font-extrabold text-xs">${String(d.dayNum).padStart(2, '0')}/${String(d.monthNum).padStart(2, '0')}</div>
      </th>
    `).join('');

    // Nhóm nhân viên theo Tổ (đã sắp xếp Cắt cáp trên cùng, sau đó Ca 1 → Ca 2 → Ca 3)
    let bodyHtml = '';

    if (staff.length === 0) {
      bodyHtml = `<tr><td colspan="${dates.length + 3}" class="text-center py-8 text-xs text-slate-400">Không có nhân viên phù hợp bộ lọc.</td></tr>`;
    } else {
      groupOrder.forEach((groupName, gIdx) => {
        const members = staff.filter(m => m.group === groupName);
        const isCatCapSpecial = groupName === 'Cắt cáp';
        const leader = getLineLeaderForGroup(groupName, allStaff);
        const hasLeader = Boolean(leader && members.some(m => m.id === leader.id));
        const prevGroupHasLeader = gIdx > 0 ? Boolean(getLineLeaderForGroup(groupOrder[gIdx - 1], allStaff)) : true;
        if (gIdx > 0 && !prevGroupHasLeader && hasLeader) {
          bodyHtml += `
            <tr aria-hidden="true">
              <td colspan="${dates.length + 3}" class="h-3 p-0 bg-slate-200/70 dark:bg-slate-950 border-y border-slate-300/60 dark:border-slate-700/70"></td>
            </tr>
          `;
        }
        const isExpanded = Boolean(kw) || !hasLeader || _expandedRosterGroups.has(groupName);
        const sortedMembers = [...members].sort(compareStaffByCode);
        const orderedMembers = hasLeader
          ? [leader, ...sortedMembers.filter(m => m.id !== leader.id)]
          : sortedMembers;
        const visibleMembers = isExpanded ? orderedMembers : [leader];
        const otherCount = Math.max(0, orderedMembers.length - 1);
        const diffCount = hasLeader
          ? orderedMembers.slice(1).filter(o => dates.some(d => getRosterShift(d.iso, o.code) !== getRosterShift(d.iso, leader.code))).length
          : 0;
        const escapedGroupJs = escapeHtml(groupName).replace(/'/g, '&#39;');

        if (hasLeader) {
          const leaderDisplayName = formatLeaderDisplayName(leader.name);
          bodyHtml += `
            <tr onclick="toggleRosterGroupExpand('${escapedGroupJs}')" class="bg-slate-100 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 cursor-pointer transition-colors">
              <td colspan="${dates.length + 3}" class="px-2.5 sm:px-3 py-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 tracking-wide border-b border-slate-200/90 dark:border-slate-700/80">
                <div class="sticky left-2.5 sm:left-3 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 max-w-[calc(100vw-2.25rem)] sm:max-w-none">
                  <span>🏷️ ${escapeHtml(groupName)}</span>
                  <span class="font-normal text-slate-400">(${orderedMembers.length} người · 👑 Leader: <b class="text-amber-700 dark:text-amber-300" title="${escapeHtml(leader.name)}">${escapeHtml(leaderDisplayName)}</b>)</span>
                  <span class="px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">${isExpanded ? '▼ Ẩn ' + otherCount + ' NV' : '▶ Xem ' + otherCount + ' NV'}</span>
                  <span data-roster-diffbadge="${escapeHtml(groupName)}" class="${diffCount > 0 ? '' : 'hidden'} text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">${diffCount > 0 ? `· ${diffCount} NV khác ca` : ''}</span>
                </div>
              </td>
            </tr>
          `;
        } else {
          bodyHtml += `
            <tr class="bg-slate-100 dark:bg-slate-800">
              <td colspan="${dates.length + 3}" class="px-2.5 sm:px-3 py-1.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 tracking-wide border-b border-slate-200/90 dark:border-slate-700/80">
                <div class="sticky left-2.5 sm:left-3 inline-flex flex-wrap items-center gap-1.5 max-w-[calc(100vw-2.25rem)] sm:max-w-none">
                  <span>🏷️ ${escapeHtml(groupName)}</span>
                  <span class="font-normal text-slate-400">(${members.length} người)</span>
                </div>
              </td>
            </tr>
          `;
        }
        visibleMembers.forEach(m => {
          const isLeaderRow = Boolean(hasLeader && m.id === leader.id);
          const isSubRow = Boolean(hasLeader && m.id !== leader.id);
          const isCatCapLead = isCatCapSpecial && String(m.code || '').trim().toUpperCase() === 'AF0820';
          const showCrown = isLeaderRow || isCatCapLead;
          let workDays = 0;
          let totalOt = 0;
          const canLeaderEditThisRow = canLeaderEditStaff(m);
          const canSelfEditThisRow = canSelfEditStaff(m);
          const canScopedEditThisRow = canLeaderEditThisRow || canSelfEditThisRow;
          const canEditThisRow = canEdit || canScopedEditThisRow;
          const cellsHtml = dates.map(d => {
            const raw = getRosterShift(d.iso, m.code);
            const { shift: sc, ot } = parseRosterCell(raw);
            if (sc && !isOffShift(sc)) workDays++;
            totalOt += ot;
            const info = sc ? SHIFT_MAP[sc] : null;
            const escapedCodeJs = escapeHtml(m.code).replace(/'/g, '&#39;');
            const clickAttr = canEdit
              ? `onmousedown="onRosterCellMouseDown(event, '${d.iso}', '${escapedCodeJs}')" onmouseenter="onRosterCellMouseEnter('${d.iso}', '${escapedCodeJs}')" onclick="onRosterCellClick('${d.iso}', '${escapedCodeJs}', this, event)" oncontextmenu="event.preventDefault(); openRosterQuickPopover('${d.iso}', '${escapedCodeJs}', this, event)"`
              : (canScopedEditThisRow ? `onclick="openRosterQuickPopover('${d.iso}', '${escapedCodeJs}', this, event)"` : '');
            const sunBg = !info && d.isSunday ? 'bg-rose-50/40 dark:bg-rose-950/15' : '';
            const baseTitle = `${m.name}${isLeaderRow ? ' (Line Leader)' : (canLeaderEditThisRow ? ' (Bấm để sửa trạng thái)' : (canSelfEditThisRow ? ' (Bấm để sửa lịch của bạn)' : ''))} • ${d.dowLabel} ${d.dayNum}/${d.monthNum}`;
            const fullTitle = `${baseTitle}${info ? ' • ' + info.label : ''}${ot > 0 ? ' • Tăng ca +' + ot + 'h' : ''}`;
            return `
              <td class="p-1 text-center border-b border-slate-100 dark:border-slate-800/70 border-l border-slate-100 dark:border-slate-800/80 ${d.isToday ? 'bg-blue-50/40 dark:bg-sky-950/20' : sunBg}">
                <button type="button" data-roster-cell="${d.iso}|${escapeHtml(m.code)}" data-roster-val="${escapeHtml(raw)}" data-base-title="${escapeHtml(baseTitle)}" ${clickAttr} class="${getRosterCellClass(info, ot, canEditThisRow)}" title="${escapeHtml(fullTitle)}">${getRosterCellInnerHtml(info, ot)}</button>
              </td>
            `;
          }).join('');

          const curUserName = (AppState.currentUser?.name || '').toLowerCase();
          const isMe = curUserName && m.name.toLowerCase() === curUserName;
          const otRounded = Math.round(totalOt * 10) / 10;
          const stickyBg = showCrown
            ? 'bg-[#fffbeb] dark:bg-slate-900'
            : 'bg-white dark:bg-slate-900';
          const leaderActionWrapCls = (canEdit || canLeaderEditThisRow)
            ? 'inline-flex flex-wrap items-center gap-1 shrink-0 pt-0.5 sm:pt-0'
            : 'hidden sm:inline-flex items-center gap-1 shrink-0';
          const rowActionsHtml = isLeaderRow
            ? `<div class="${leaderActionWrapCls}">
                <button type="button" onclick="toggleRosterGroupExpand('${escapedGroupJs}')" class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-amber-100/90 dark:bg-amber-900/50 hover:bg-amber-200 text-[9px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer" title="${isExpanded ? 'Thu gọn danh sách NV' : 'Mở xem để chỉnh lẻ nhân viên'}">${isExpanded ? '▼ Ẩn' : `▶ +${otherCount} NV`}</button>
                ${canEdit ? `<button type="button" onclick="quickFillStaffWeek('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[9px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer" title="Điền nhanh cho riêng Leader theo cọ đang chọn">Điền</button>` : ''}
                ${(canEdit || canLeaderEditThisRow) ? `<button type="button" onclick="copyStaffScheduleToGroup('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-[9px] font-bold text-indigo-600 dark:text-indigo-300 cursor-pointer" title="Đồng bộ lịch của Leader sang toàn bộ tổ ${escapeHtml(groupName)}">Đồng bộ</button>` : ''}
              </div>`
            : (canEdit ? `<div class="inline-flex flex-wrap items-center gap-1 shrink-0 pt-0.5 sm:pt-0">
                ${isSubRow ? `<button type="button" onclick="setGroupLeader('${escapeHtml(m.id)}')" class="px-1 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 text-[9px] text-amber-700 dark:text-amber-300 cursor-pointer" title="Đặt ${escapeHtml(m.name)} làm Leader của ${escapeHtml(groupName)}">👑</button>` : ''}
                <button type="button" onclick="quickFillStaffWeek('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[9px] font-bold text-slate-500 dark:text-slate-300 cursor-pointer" title="Điền nhanh theo cọ và các thứ đang chọn">Điền</button>
                ${!isSubRow ? `<button type="button" onclick="copyStaffScheduleToGroup('${escapeHtml(m.code)}')" class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-[9px] font-bold text-indigo-600 dark:text-indigo-300 cursor-pointer" title="Copy nguyên lịch tuần/tháng của người này cho cả tổ ${escapeHtml(m.group)}">Copy→Tổ</button>` : ''}
              </div>` : '');
          const displayName = (isLeaderRow || isCatCapSpecial) ? formatLeaderDisplayName(m.name) : m.name;
          const supplyOpText = isLeaderRow ? getGroupSupplyOperatorText(groupName, allStaff) : (isCatCapLead ? String(m.supplyOperator || '').trim() : '');
          const isMemberSupply = !isLeaderRow && !isCatCapSpecial && isMemberSupplyOperator(m, allStaff);
          const roleIcon = isLeaderRow
            ? '<span class="text-[11px]" title="Line Leader">👑</span>'
            : (isCatCapLead
                ? '<span class="text-[11px]" title="Cable Cutting Operations & Coordination">🧭</span>'
                : (isCatCapSpecial
                    ? '<span class="text-[11px]" title="Cable Cutting Calculation Support">🧮</span>'
                    : (isMemberSupply
                        ? '<span class="text-[11px]" title="Cable &amp; Fanout Supply Operator">📦</span>'
                        : '')));
          const supplySubHtml = supplyOpText
            ? `<div class="text-[9.5px] sm:text-[10px] font-medium leading-tight mt-0.5 whitespace-normal sm:whitespace-nowrap w-full sm:max-w-[340px] sm:truncate" title="Cable &amp; Fanout Supply Operator: ${escapeHtml(supplyOpText)}"><span class="text-slate-500 dark:text-slate-400">Cable &amp; Fanout Supply Operator:</span> <span class="block sm:inline font-bold text-[10px] text-teal-700 dark:text-teal-300 mt-0.5 sm:mt-0">${escapeHtml(supplyOpText)}</span></div>`
            : (isMemberSupply && !m.position
                ? `<div class="text-[9.5px] sm:text-[10px] font-medium text-teal-700/90 dark:text-teal-300/85 leading-tight mt-0.5 whitespace-normal sm:whitespace-nowrap sm:truncate w-full sm:max-w-[245px]" title="Cable &amp; Fanout Supply Operator">Cable &amp; Fanout Supply Operator</div>`
                : '');
          bodyHtml += `
            <tr class="${showCrown ? 'bg-amber-50/35 dark:bg-amber-950/15' : ''} hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors ${isMe ? 'ring-1 ring-inset ring-blue-400/60' : ''}">
              <td class="sm:sticky sm:left-0 z-10 sm:z-20 ${stickyBg} px-1.5 sm:px-2.5 py-2 font-mono font-bold text-[11px] text-blue-700 dark:text-sky-300 whitespace-nowrap border-b border-slate-100 dark:border-slate-800/70 border-r border-slate-200/70 dark:border-slate-700/70 min-w-[68px] w-[68px] max-w-[68px] sm:min-w-[92px] sm:w-[92px] sm:max-w-[92px]">
                <div class="flex items-center justify-between gap-1.5">
                  <span>${isSubRow ? '<span class="text-slate-300 dark:text-slate-600 mr-0.5">↳</span>' : ''}${escapeHtml(m.code)}</span>
                  ${canEdit ? `<button type="button" onclick="openStaffEditorModal('${escapeHtml(m.id)}')" class="text-slate-400 hover:text-blue-600 text-[10px] cursor-pointer" title="Sửa nhân viên / Leader">✏️</button>` : ''}
                </div>
              </td>
              <td class="sticky left-0 sm:left-[92px] z-20 ${stickyBg} px-2 sm:px-2.5 py-2 font-semibold text-xs text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800/70 border-r border-slate-200 dark:border-slate-700 shadow-[4px_0_10px_-3px_rgba(15,23,42,0.12)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)] min-w-[136px] w-[142px] max-w-[148px] sm:min-w-[190px] sm:w-auto sm:max-w-none align-top sm:align-middle">
                <div class="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2 min-w-0">
                  <div class="min-w-0 w-full sm:w-auto sm:flex-1">
                    <span class="flex items-center gap-1 w-full sm:max-w-[240px] whitespace-nowrap" title="${escapeHtml(m.name)}${isLeaderRow ? ' (Line Leader)' : (isCatCapLead ? ' (Operations & Coordination)' : '')}">${roleIcon}<span class="truncate">${escapeHtml(displayName)}</span></span>
                    ${m.position ? `<div class="text-[9.5px] sm:text-[10px] font-medium ${isCatCapLead ? 'text-amber-700/90 dark:text-amber-300/85' : 'text-slate-500 dark:text-slate-400'} leading-tight mt-0.5 whitespace-normal sm:whitespace-nowrap sm:truncate w-full sm:max-w-[245px]" title="${escapeHtml(m.position)}">${escapeHtml(m.position)}</div>` : ''}
                    ${supplySubHtml}
                  </div>
                  ${rowActionsHtml}
                </div>
              </td>
              ${cellsHtml}
              <td data-roster-rowsum="${escapeHtml(m.code)}" class="px-2 py-1.5 text-center font-mono text-xs border-b border-slate-100 dark:border-slate-800/70 border-l border-slate-200 dark:border-slate-700 whitespace-nowrap">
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
        return `<td data-roster-colsum="${sc}|${d.iso}" class="px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-t border-slate-200/80 dark:border-slate-700/80 border-l border-slate-200/70 dark:border-slate-700/70 ${cnt > 0 ? '' : 'text-slate-300 dark:text-slate-600'}">${cnt}</td>`;
      }).join('');
      return `
        <tr class="bg-slate-50 dark:bg-slate-900">
          <td colspan="2" class="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 px-2.5 sm:px-3 py-1.5 text-[11px] font-bold border-t border-slate-200/80 dark:border-slate-700/80 border-r border-slate-200 dark:border-slate-700 shadow-[4px_0_10px_-3px_rgba(15,23,42,0.12)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)]">
            <span class="inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono mr-1.5 ${info.cellCls}">${info.short}</span>
            <span>Sỉ số ${info.label}</span>
          </td>
          ${cells}
          <td class="border-t border-slate-200/80 dark:border-slate-700/80 border-l border-slate-200 dark:border-slate-700"></td>
        </tr>
      `;
    }).join('') + (() => {
      let grandOt = 0;
      const otCells = dates.map(d => {
        const h = Math.round(staff.reduce((sum, m) => sum + parseRosterCell(getRosterShift(d.iso, m.code)).ot, 0) * 10) / 10;
        grandOt += h;
        return `<td data-roster-colsum="OT|${d.iso}" class="px-1 py-1.5 text-center font-mono text-[11px] font-extrabold border-t border-orange-200/80 dark:border-orange-800/60 border-l border-slate-200/70 dark:border-slate-700/70 ${h > 0 ? 'text-orange-600 dark:text-orange-300' : 'text-slate-300 dark:text-slate-600'}">${h > 0 ? h + 'h' : '0'}</td>`;
      }).join('');
      return `
        <tr class="bg-orange-50 dark:bg-slate-900">
          <td colspan="2" class="sticky left-0 z-20 bg-orange-50 dark:bg-slate-900 px-2.5 sm:px-3 py-1.5 text-[11px] font-bold text-orange-800 dark:text-orange-200 border-t border-orange-200/80 dark:border-orange-800/60 border-r border-slate-200 dark:border-slate-700 shadow-[4px_0_10px_-3px_rgba(15,23,42,0.12)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)]">
            <span class="inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono mr-1.5 ${SHIFT_MAP.OT.cellCls}">OT</span>
            <span>Tổng giờ Tăng Ca</span>
          </td>
          ${otCells}
          <td id="rosterGrandOtCell" class="px-2 py-1.5 text-center font-mono text-[11px] font-extrabold text-orange-600 dark:text-orange-300 border-t border-orange-200/80 dark:border-orange-800/60 border-l border-slate-200 dark:border-slate-700">${Math.round(grandOt * 10) / 10}h</td>
        </tr>
      `;
    })();

    container.innerHTML = `
      <table class="w-full text-left border-separate border-spacing-0 text-xs">
        <thead class="bg-slate-50 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 sticky top-0 z-20">
          <tr>
            <th class="sm:sticky sm:left-0 z-20 sm:z-30 bg-slate-50 dark:bg-slate-900 px-1.5 sm:px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 min-w-[68px] w-[68px] max-w-[68px] sm:min-w-[92px] sm:w-[92px] sm:max-w-[92px]">Emp ID</th>
            <th class="sticky left-0 sm:left-[92px] z-30 bg-slate-50 dark:bg-slate-900 px-2 sm:px-2.5 py-2.5 border-b border-r border-slate-200 dark:border-slate-700 shadow-[4px_0_10px_-3px_rgba(15,23,42,0.12)] dark:shadow-[4px_0_12px_-3px_rgba(0,0,0,0.45)] min-w-[136px] w-[142px] max-w-[148px] sm:min-w-[190px] sm:w-auto sm:max-w-none">Full Name</th>
            ${headDaysHtml}
            <th class="px-2 py-2.5 text-center border-b border-l border-slate-200 dark:border-slate-700 min-w-[68px]">Công/OT</th>
          </tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
        <tfoot>${summaryRows}</tfoot>
      </table>
    `;
    _lastRenderedStructureKey = structureKey;
    _rosterCellBtnMap = new Map();
    _rosterRowSumMap = new Map();
    _rosterColSumMap = new Map();
    container.querySelectorAll('[data-roster-cell]').forEach(el => {
      _rosterCellBtnMap.set(el.getAttribute('data-roster-cell'), el);
    });
    container.querySelectorAll('[data-roster-rowsum]').forEach(el => {
      _rosterRowSumMap.set(el.getAttribute('data-roster-rowsum'), el);
    });
    container.querySelectorAll('[data-roster-colsum]').forEach(el => {
      _rosterColSumMap.set(el.getAttribute('data-roster-colsum'), el);
    });
    _rosterGrandOtEl = document.getElementById('rosterGrandOtCell');
    container.scrollTop = prevScrollTop;
    container.scrollLeft = prevScrollLeft;
    if (!container.dataset.popoverScrollBound && typeof container.addEventListener === 'function') {
      container.addEventListener('scroll', () => {
        if (_popoverState.open && typeof window.innerWidth === 'number' && window.innerWidth >= 640) {
          closeRosterQuickPopover();
        }
      }, { passive: true });
      container.dataset.popoverScrollBound = '1';
    }
  }

  // ---- QUẢN LÝ NHÂN VIÊN (THÊM / SỬA / XÓA) ----
  function renderStaffSupplyChips() {
    const group = (document.getElementById('inputStaffGroup')?.value || '').trim();
    const editingId = document.getElementById('editStaffId')?.value || '';
    const inputEl = document.getElementById('inputStaffSupplyOperator');
    const clearBtn = document.getElementById('btnClearStaffSupply');
    const chipsBox = document.getElementById('staffSupplyMemberChips');
    const inputVal = (inputEl?.value || '').trim();

    if (clearBtn) clearBtn.classList.toggle('hidden', !inputVal);
    if (!chipsBox) return;

    const selectedSet = new Set(parseSupplyOperatorNames(inputVal).map(s => s.toLowerCase()));
    const candidates = group
      ? getStaffList()
          .filter(m => m && m.group === group && m.id !== editingId)
          .sort(compareStaffByCode)
      : [];

    if (candidates.length === 0) {
      chipsBox.innerHTML = '';
      return;
    }

    chipsBox.innerHTML = candidates.map(m => {
      const fullLower = String(m.name || '').trim().toLowerCase();
      const shortLower = formatLeaderDisplayName(m.name).toLowerCase();
      const active = selectedSet.has(fullLower) || (shortLower && selectedSet.has(shortLower));
      const safeJsName = String(m.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const cls = active
        ? 'bg-teal-600 text-white border-teal-600 shadow-2xs'
        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-teal-200 dark:border-teal-700 hover:bg-teal-100/70 dark:hover:bg-teal-900/40';
      return `<button type="button" onclick="toggleStaffSupplyMemberChip('${escapeHtml(safeJsName)}')" class="px-2 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer transition-colors ${cls}">${active ? '✓ ' : ''}${escapeHtml(m.name)}</button>`;
    }).join('');
  }

  function toggleStaffSupplyMemberChip(memberName) {
    const inputEl = document.getElementById('inputStaffSupplyOperator');
    if (!inputEl) return;
    const cleanTarget = String(memberName || '').trim();
    if (!cleanTarget) return;
    const fullLower = cleanTarget.toLowerCase();
    const shortLower = formatLeaderDisplayName(cleanTarget).toLowerCase();
    const curNames = parseSupplyOperatorNames(inputEl.value);
    const exists = curNames.some(n => {
      const nl = n.toLowerCase();
      return nl === fullLower || (shortLower && nl === shortLower);
    });
    const nextNames = exists
      ? curNames.filter(n => {
          const nl = n.toLowerCase();
          return nl !== fullLower && (!shortLower || nl !== shortLower);
        })
      : [...curNames, cleanTarget];
    inputEl.value = formatSupplyOperatorNames(nextNames);
    renderStaffSupplyChips();
  }

  function clearStaffSupplyOperatorInput() {
    const inputEl = document.getElementById('inputStaffSupplyOperator');
    if (inputEl) inputEl.value = '';
    renderStaffSupplyChips();
  }

  function syncStaffEditorSupplyUI() {
    const isLeader = Boolean(document.getElementById('inputStaffIsLeader')?.checked);
    const code = (document.getElementById('inputStaffCode')?.value || '').trim().toUpperCase();
    const showLeaderBox = isLeader || code === 'AF0820';
    const leaderBox = document.getElementById('boxStaffSupplyForLeader');
    const memberBox = document.getElementById('boxStaffSupplyForMember');
    if (leaderBox) leaderBox.classList.toggle('hidden', !showLeaderBox);
    if (memberBox) memberBox.classList.toggle('hidden', showLeaderBox);
    if (showLeaderBox) renderStaffSupplyChips();
  }

  function openStaffEditorModal(staffId = null) {
    if (!canEditRoster()) return;
    const idEl = document.getElementById('editStaffId');
    const codeEl = document.getElementById('inputStaffCode');
    const nameEl = document.getElementById('inputStaffName');
    const groupEl = document.getElementById('inputStaffGroup');
    const titleEl = document.getElementById('modalStaffTitle');
    const delBtn = document.getElementById('btnDeleteStaff');
    const leaderEl = document.getElementById('inputStaffIsLeader');
    const supplyEl = document.getElementById('inputStaffSupplyOperator');
    const isSupplyEl = document.getElementById('inputStaffIsSupplyOperator');

    if (supplyEl) supplyEl.value = '';
    if (isSupplyEl) isSupplyEl.checked = false;

    if (staffId) {
      const list = getStaffList();
      const m = list.find(x => x.id === staffId);
      if (!m) return;
      if (idEl) idEl.value = m.id;
      if (codeEl) codeEl.value = m.code;
      if (nameEl) nameEl.value = m.name;
      if (groupEl) groupEl.value = m.group;
      const groupLeader = getLineLeaderForGroup(m.group, list);
      const isLeader = Boolean(groupLeader && groupLeader.id === m.id);
      if (leaderEl) leaderEl.checked = isLeader;
      if (isLeader) {
        if (supplyEl) supplyEl.value = getGroupSupplyOperatorText(m.group, list);
      } else if (String(m.code || '').trim().toUpperCase() === 'AF0820') {
        if (supplyEl) supplyEl.value = String(m.supplyOperator || '').trim();
      } else {
        if (isSupplyEl) isSupplyEl.checked = isMemberSupplyOperator(m, list);
        if (supplyEl) supplyEl.value = getGroupSupplyOperatorText(m.group, list);
      }
      if (titleEl) titleEl.textContent = `Sửa Nhân Viên (${m.code})`;
      if (delBtn) delBtn.classList.remove('hidden');
    } else {
      if (idEl) idEl.value = '';
      if (codeEl) codeEl.value = '';
      if (nameEl) nameEl.value = '';
      if (groupEl) groupEl.value = 'Cắt cáp 4';
      if (leaderEl) leaderEl.checked = false;
      if (titleEl) titleEl.textContent = 'Thêm Nhân Viên Mới';
      if (delBtn) delBtn.classList.add('hidden');
    }
    syncStaffEditorSupplyUI();
    openModal('modalStaffEditor');
    setTimeout(() => codeEl?.focus(), 100);
  }

  function saveStaffEditorForm() {
    if (!canEditRoster()) return;
    const id = document.getElementById('editStaffId')?.value || '';
    const code = (document.getElementById('inputStaffCode')?.value || '').trim().toUpperCase();
    const name = (document.getElementById('inputStaffName')?.value || '').trim();
    const group = (document.getElementById('inputStaffGroup')?.value || '').trim() || 'Cắt cáp';
    const isLeaderChecked = Boolean(document.getElementById('inputStaffIsLeader')?.checked);
    const supplyInputRaw = (document.getElementById('inputStaffSupplyOperator')?.value || '').trim();
    const cleanSupplyInput = formatSupplyOperatorNames(parseSupplyOperatorNames(supplyInputRaw));
    const isSupplyChecked = Boolean(document.getElementById('inputStaffIsSupplyOperator')?.checked);

    if (!code || !name) {
      alert('Vui lòng nhập đầy đủ Mã NV và Họ Tên!');
      return;
    }

    const list = getStaffList();
    if (id) {
      const idx = list.findIndex(x => x.id === id);
      if (idx >= 0) {
        const prevItem = list[idx];
        const oldCode = prevItem.code;
        const oldName = prevItem.name;
        const oldGroup = prevItem.group;
        const oldWasLeader = Boolean(getLineLeaderForGroup(oldGroup, list)?.id === prevItem.id);

        if (isLeaderChecked) {
          list.forEach(x => {
            if (x.group === group) {
              x.isLeader = false;
              delete x.supplyOperator;
            }
          });
          const updated = { ...prevItem, code, name, group, isLeader: true };
          delete updated.isSupplyOperator;
          if (cleanSupplyInput) updated.supplyOperator = cleanSupplyInput;
          else delete updated.supplyOperator;
          list[idx] = updated;
          syncGroupSupplyOperatorFromText(list, group, updated.supplyOperator || '');
        } else if (code === 'AF0820') {
          const updated = { ...prevItem, code, name, group, isLeader: false };
          delete updated.isSupplyOperator;
          if (cleanSupplyInput) updated.supplyOperator = cleanSupplyInput;
          else delete updated.supplyOperator;
          list[idx] = updated;
        } else {
          const updated = { ...prevItem, code, name, group, isLeader: false };
          if (oldWasLeader) delete updated.supplyOperator;
          if (oldGroup && oldGroup !== group) removeNameFromLeaderSupply(list, oldGroup, oldName);
          if (oldName && oldName !== name) removeNameFromLeaderSupply(list, group, oldName);
          if (isSupplyChecked) {
            updated.isSupplyOperator = true;
            list[idx] = updated;
            addNameToLeaderSupply(list, group, name);
          } else {
            delete updated.isSupplyOperator;
            list[idx] = updated;
            removeNameFromLeaderSupply(list, group, name);
          }
        }

        // Nếu đổi Mã NV, chuyển dữ liệu lịch sang mã mới
        if (oldCode !== code && AppState.staffRoster) {
          Object.values(AppState.staffRoster).forEach(dayMap => {
            if (dayMap && dayMap[oldCode]) {
              dayMap[code] = dayMap[oldCode];
              delete dayMap[oldCode];
            }
          });
        }
        showToast(`Đã cập nhật nhân viên ${code} (${name})${isLeaderChecked ? ' · 👑 Leader' : (isSupplyChecked ? ' · 📦 Phát cáp' : '')}`, '✓');
      }
    } else {
      if (list.some(x => x.code.toUpperCase() === code)) {
        alert(`Mã nhân viên "${code}" đã tồn tại!`);
        return;
      }
      const newItem = { id: 'nv_' + code + '_' + Date.now(), code, name, group, isLeader: isLeaderChecked };
      if (isLeaderChecked) {
        list.forEach(x => {
          if (x.group === group) {
            x.isLeader = false;
            delete x.supplyOperator;
          }
        });
        if (cleanSupplyInput) newItem.supplyOperator = cleanSupplyInput;
        list.push(newItem);
        syncGroupSupplyOperatorFromText(list, group, newItem.supplyOperator || '');
      } else if (code === 'AF0820') {
        if (cleanSupplyInput) newItem.supplyOperator = cleanSupplyInput;
        list.push(newItem);
      } else {
        if (isSupplyChecked) newItem.isSupplyOperator = true;
        list.push(newItem);
        if (isSupplyChecked) addNameToLeaderSupply(list, group, name);
      }
      showToast(`Đã thêm nhân viên ${code} — ${name}${isLeaderChecked ? ' · 👑 Leader' : (isSupplyChecked ? ' · 📦 Phát cáp' : '')}`, '✓');
    }
    if (_rosterSaveTimer) {
      clearTimeout(_rosterSaveTimer);
      _rosterSaveTimer = null;
    }
    _rosterSavePending = false;
    saveState();
    closeModal('modalStaffEditor');
  }

  async function deleteStaffFromModal() {
    if (!canEditRoster()) return;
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
    removeNameFromLeaderSupply(AppState.staffList, m.group, m.name);
    AppState.staffList = getStaffList().filter(x => x.id !== id);
    if (_rosterSaveTimer) {
      clearTimeout(_rosterSaveTimer);
      _rosterSaveTimer = null;
    }
    _rosterSavePending = false;
    saveState();
    closeModal('modalStaffEditor');
    showToast(`Đã xóa nhân viên ${m.code}`, '🗑️');
  }

  // ---- POPOVER CHỌN NHANH 1 CHẠM TẠI Ô (LEADER & ADMIN) ----
  let _popoverState = { open: false, dateISO: '', staffCode: '', anchorEl: null };
  const POPOVER_WORK_SHIFTS = ['C1', 'C2', 'C3', 'HC'];
  const POPOVER_OFF_SHIFTS = ['OFF', 'PN', 'CP', 'KP', 'BH', 'NB'];
  const POPOVER_OT_PRESETS = [0, 1, 2, 3, 4, 8];

  function highlightPopoverAnchor(el) {
    if (_popoverState.anchorEl && _popoverState.anchorEl.classList) {
      _popoverState.anchorEl.classList.remove('ring-2', 'ring-blue-500', 'z-10');
    }
    _popoverState.anchorEl = el || null;
    if (el && el.classList) {
      el.classList.add('ring-2', 'ring-blue-500', 'z-10');
    }
  }

  function closeRosterQuickPopover() {
    const pop = document.getElementById('rosterQuickPopover');
    const backdrop = document.getElementById('rosterQuickPopoverBackdrop');
    if (pop) pop.classList.add('hidden');
    if (backdrop) backdrop.classList.add('hidden');
    highlightPopoverAnchor(null);
    _popoverState.open = false;
    _popoverState.dateISO = '';
    _popoverState.staffCode = '';
  }

  function positionRosterQuickPopover(anchorEl) {
    const pop = document.getElementById('rosterQuickPopover');
    const backdrop = document.getElementById('rosterQuickPopoverBackdrop');
    if (!pop) return;
    const vw = typeof window !== 'undefined' && Number.isFinite(window.innerWidth) ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' && Number.isFinite(window.innerHeight) ? window.innerHeight : 720;

    if (vw < 640 || !anchorEl || typeof anchorEl.getBoundingClientRect !== 'function') {
      pop.style.left = '12px';
      pop.style.right = '12px';
      pop.style.bottom = '12px';
      pop.style.top = 'auto';
      if (backdrop) backdrop.classList.remove('hidden');
      return;
    }

    if (backdrop) backdrop.classList.add('hidden');
    const rect = anchorEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 320;
    const popH = pop.offsetHeight || 265;
    let left = rect.left + rect.width / 2 - popW / 2;
    let top = rect.bottom + 6;
    if (top + popH > vh - 12) {
      const above = rect.top - popH - 6;
      top = above >= 12 ? above : Math.max(12, vh - popH - 12);
    }
    left = Math.max(12, Math.min(vw - popW - 12, left));
    pop.style.right = 'auto';
    pop.style.bottom = 'auto';
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function renderRosterQuickPopoverContent() {
    const { dateISO, staffCode } = _popoverState;
    const parsed = parseRosterCell(getRosterShift(dateISO, staffCode));
    const { shift, ot } = parsed;
    const shiftBox = document.getElementById('rosterPopoverShiftBtns');
    const otBox = document.getElementById('rosterPopoverOtBtns');
    const offBox = document.getElementById('rosterPopoverOffBtns');
    const customOtInp = document.getElementById('inputRosterPopoverCustomOt');
    const curBadge = document.getElementById('rosterPopoverCurrent');

    if (curBadge) {
      const info = shift ? SHIFT_MAP[shift] : null;
      if (!shift && ot <= 0) {
        curBadge.textContent = 'Trống';
        curBadge.className = 'px-1.5 py-0.5 rounded-md border border-dashed border-slate-300 dark:border-slate-600 text-slate-400 text-[10px] font-mono font-bold shrink-0';
      } else if (info && info.offSub) {
        curBadge.textContent = `OFF/${info.offSub}`;
        curBadge.className = `px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-extrabold shrink-0 ${info.cellCls}`;
      } else {
        curBadge.textContent = `${info ? info.short : shift}${ot > 0 ? `+${ot}h` : ''}`;
        curBadge.className = `px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-extrabold shrink-0 ${info ? info.cellCls : 'bg-orange-100 text-orange-800 border-orange-300'}`;
      }
    }

    if (shiftBox) {
      shiftBox.innerHTML = POPOVER_WORK_SHIFTS.map(code => {
        const info = SHIFT_MAP[code];
        const active = shift === code;
        return `<button type="button" onclick="applyRosterPopoverShift('${code}')" class="px-1.5 py-1.5 rounded-xl border font-bold text-xs cursor-pointer transition-all ${info.cellCls} ${active ? 'ring-2 ring-blue-500 scale-[1.03] shadow-sm' : 'opacity-80 hover:opacity-100'}">${info.short}<span class="block text-[9px] font-medium opacity-80 leading-tight">${info.label}</span></button>`;
      }).join('');
    }
    if (otBox) {
      otBox.innerHTML = POPOVER_OT_PRESETS.map(h => {
        const active = Number(ot) === h;
        const lbl = h === 0 ? '0h' : `+${h}h`;
        const cls = h === 0
          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          : 'bg-orange-100/95 dark:bg-orange-500/25 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-500/50';
        return `<button type="button" onclick="applyRosterPopoverOt(${h})" class="px-1 py-1.5 rounded-xl border font-mono font-extrabold text-[11px] cursor-pointer transition-all ${cls} ${active ? 'ring-2 ring-orange-500 scale-[1.04] shadow-sm' : 'opacity-80 hover:opacity-100'}">${lbl}</button>`;
      }).join('');
    }
    if (offBox) {
      const offShortName = { OFF: 'Nghỉ', PN: 'Phép năm', CP: 'Có phép KL', KP: 'Không phép', BH: 'Bảo hiểm', NB: 'Nghỉ bù' };
      offBox.innerHTML = POPOVER_OFF_SHIFTS.map(code => {
        const info = SHIFT_MAP[code];
        const active = shift === code;
        const topLabel = info.offSub ? `OFF/${info.offSub}` : 'OFF';
        return `<button type="button" onclick="applyRosterPopoverOff('${code}')" class="px-1.5 py-1.5 rounded-xl border font-bold text-[10px] cursor-pointer transition-all text-center leading-tight ${info.cellCls} ${active ? 'ring-2 ring-blue-500 scale-[1.02] shadow-sm' : 'opacity-85 hover:opacity-100'}"><span class="block font-mono font-extrabold text-[11px]">${topLabel}</span><span class="block text-[9px] font-medium opacity-85 truncate">${offShortName[code] || info.label}</span></button>`;
      }).join('');
    }
    if (customOtInp) {
      const valStr = ot > 0 ? String(ot) : '';
      if (document.activeElement !== customOtInp) customOtInp.value = valStr;
    }
  }

  function openRosterQuickPopover(dateISO, staffCode, anchorEl = null) {
    const member = getStaffList().find(x => x.code === staffCode);
    if (!member) return;
    if (!canEditCellForStaff(member)) {
      if (isRosterLeader()) {
        showToast(rosterEditMode
          ? `🔒 Bạn chỉ có quyền sửa nhân viên thuộc tổ ${getRosterLeaderGroup()}!`
          : '🔒 Hãy bấm "✏️ Sửa lịch tổ" trước khi chỉnh sửa!', '🔒');
      } else if (isRosterSelfEditor()) {
        showToast(rosterEditMode
          ? `🔒 Bạn chỉ có quyền sửa lịch của bản thân (${getRosterSelfEditableStaffCode()})!`
          : '🔒 Hãy bấm "✏️ Sửa lịch của tôi" trước khi chỉnh sửa!', '🔒');
      }
      return;
    }
    const pop = document.getElementById('rosterQuickPopover');
    if (!pop) return;

    const resolvedAnchor = anchorEl || _rosterCellBtnMap.get(`${dateISO}|${staffCode}`) || document.querySelector(`[data-roster-cell="${dateISO}|${staffCode}"]`);
    _popoverState = { open: true, dateISO, staffCode, anchorEl: null };
    highlightPopoverAnchor(resolvedAnchor);

    const dParts = String(dateISO || '').split('-');
    const dm = dParts.length === 3 ? `${dParts[2]}/${dParts[1]}` : dateISO;
    const titleEl = document.getElementById('rosterPopoverTitle');
    if (titleEl) titleEl.textContent = `${member.code} · ${formatLeaderDisplayName(member.name)} · ${dm}`;

    renderRosterQuickPopoverContent();
    pop.classList.remove('hidden');
    positionRosterQuickPopover(resolvedAnchor);
  }

  function commitRosterPopoverValue(nextVal, autoClose = false) {
    if (!_popoverState.open) return;
    const { dateISO, staffCode } = _popoverState;
    const member = getStaffList().find(x => x.code === staffCode);
    if (!member || !canEditCellForStaff(member)) {
      showToast('🔒 Không có quyền sửa nhân viên này!', '🔒');
      closeRosterQuickPopover();
      return;
    }
    // Luôn chỉ cập nhật đúng 1 ô của 1 nhân viên (không cascade cả tổ dù là dòng Leader)
    setRosterShiftValue(dateISO, staffCode, nextVal);
    patchRosterCellOnly(dateISO, staffCode);
    refreshRosterSummaries([staffCode], [dateISO]);
    scheduleRosterSave(autoClose ? 150 : 250);
    if (autoClose) {
      closeRosterQuickPopover();
    } else {
      renderRosterQuickPopoverContent();
      highlightPopoverAnchor(_popoverState.anchorEl);
    }
  }

  function applyRosterPopoverShift(code) {
    if (!_popoverState.open) return;
    const cur = parseRosterCell(getRosterShift(_popoverState.dateISO, _popoverState.staffCode));
    const keepOt = isOffShift(cur.shift) ? 0 : cur.ot;
    commitRosterPopoverValue(formatRosterCell(code, keepOt), false);
  }

  function applyRosterPopoverOt(hours) {
    if (!_popoverState.open) return;
    const cur = parseRosterCell(getRosterShift(_popoverState.dateISO, _popoverState.staffCode));
    const h = Number(hours);
    const clean = Number.isFinite(h) && h > 0 ? Math.round(Math.min(16, h) * 10) / 10 : 0;
    let nextVal = '';
    if (clean === 0) {
      nextVal = cur.shift === 'OT' ? '' : cur.shift;
    } else {
      const base = (cur.shift && !isOffShift(cur.shift)) ? cur.shift : '';
      nextVal = formatRosterCell(base, clean);
    }
    commitRosterPopoverValue(nextVal, false);
  }

  function onRosterPopoverCustomOtInput() {
    if (!_popoverState.open) return;
    const inp = document.getElementById('inputRosterPopoverCustomOt');
    const raw = String(inp?.value || '').replace(/,/g, '.').trim();
    if (!raw) {
      applyRosterPopoverOt(0);
      return;
    }
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 0) return;
    applyRosterPopoverOt(val);
  }

  function applyRosterPopoverOff(code) {
    if (!_popoverState.open) return;
    commitRosterPopoverValue(formatRosterCell(code, 0), true);
  }

  function clearRosterPopoverCell() {
    if (!_popoverState.open) return;
    commitRosterPopoverValue('', true);
  }

  document.addEventListener('mousedown', (e) => {
    if (!_popoverState.open) return;
    const pop = document.getElementById('rosterQuickPopover');
    if (pop && pop.contains(e.target)) return;
    if (e.target && typeof e.target.closest === 'function' && e.target.closest('[data-roster-cell]')) return;
    closeRosterQuickPopover();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && _popoverState.open) closeRosterQuickPopover();
  });

  window.renderRoster = renderRoster;
  window.toggleRosterEditMode = toggleRosterEditMode;
  window.canToggleRosterEdit = canToggleRosterEdit;
  window.exitRosterEditModeIfActive = exitRosterEditModeIfActive;
  window.openRosterQuickPopover = openRosterQuickPopover;
  window.openRosterCellEditor = openRosterQuickPopover;
  window.closeRosterQuickPopover = closeRosterQuickPopover;
  window.applyRosterPopoverShift = applyRosterPopoverShift;
  window.applyRosterPopoverOt = applyRosterPopoverOt;
  window.onRosterPopoverCustomOtInput = onRosterPopoverCustomOtInput;
  window.applyRosterPopoverOff = applyRosterPopoverOff;
  window.clearRosterPopoverCell = clearRosterPopoverCell;
  window.toggleRosterGroupExpand = toggleRosterGroupExpand;
  window.toggleAllRosterGroupsExpand = toggleAllRosterGroupsExpand;
  window.setGroupLeader = setGroupLeader;
  window.onRosterSearchInput = onRosterSearchInput;
  window.flushRosterSave = flushRosterSave;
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
  window.syncStaffEditorSupplyUI = syncStaffEditorSupplyUI;
  window.renderStaffSupplyChips = renderStaffSupplyChips;
  window.toggleStaffSupplyMemberChip = toggleStaffSupplyMemberChip;
  window.clearStaffSupplyOperatorInput = clearStaffSupplyOperatorInput;
})();
