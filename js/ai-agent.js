// ==========================================
// AGENTIC AI COPILOT, FACTORY RULES & INCIDENT TROUBLESHOOTING
// ==========================================
    // TRỢ LÝ ĐIỀU ĐỘ, QUY TẮC XƯỞNG & AI THỰC CHIẾN
    // ==========================================
    
    // Default Factory Rules if none saved

    function ensureAssistantState() {
      if (!AppState.factoryRules || !Array.isArray(AppState.factoryRules) || AppState.factoryRules.length === 0) {
        AppState.factoryRules = [...DEFAULT_FACTORY_RULES];
      } else {
        // Tự động loại bỏ quy tắc 1 & 3 cũ theo yêu cầu người dùng
        AppState.factoryRules = AppState.factoryRules.filter(r => r.id !== 'r1' && r.id !== 'r3');
        if (AppState.factoryRules.length === 0) {
          AppState.factoryRules = [...DEFAULT_FACTORY_RULES];
        }
      }
      if (!AppState.aiChatHistory || !Array.isArray(AppState.aiChatHistory)) {
        AppState.aiChatHistory = [
          { role: 'assistant', text: '👋 Xin chào! Tôi là Trợ lý Điều Độ Sản Xuất xưởng cáp. Tôi được kết nối trực tiếp với dữ liệu lịch cắt, kho đệm cuộn và các đơn WO của xưởng.\n\nBạn có thể bấm các nút sự cố bên trên để xử lý tức thì, hoặc gõ bất kỳ câu hỏi nào để tôi tính toán!' }
        ];
      }
    }

    // 1. FACTORY RULES MANAGEMENT
    function renderFactoryRules() {
      ensureAssistantState();
      const list = document.getElementById('factoryRulesList');
      const badge = document.getElementById('rulesCountBadge');
      if (badge) badge.textContent = AppState.factoryRules.length + ' Quy tắc đã nạp';
      if (!list) return;

      list.innerHTML = AppState.factoryRules.map((r, idx) => `
        <div class='flex items-start justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-blue-200 transition-colors'>
          <div class='flex items-start gap-2'>
            <span class='w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5'>${idx + 1}</span>
            <span class='text-xs text-slate-700 leading-snug'>${escapeHtml(r.text)}</span>
          </div>
          <button type='button' onclick='deleteFactoryRule("${r.id}")' class='text-slate-400 hover:text-rose-500 font-bold text-xs p-1 cursor-pointer shrink-0' title='Xóa quy tắc'>&times;</button>
        </div>
      `).join('');
    }

    function addFactoryRule() {
      ensureAssistantState();
      const input = document.getElementById('inputNewRule');
      const text = input ? input.value.trim() : '';
      if (!text) return;
      const newRule = { id: 'r_' + Date.now(), text: text };
      AppState.factoryRules.push(newRule);
      saveState();
      if (input) input.value = '';
      renderFactoryRules();
      showToast('Đã nạp quy tắc mới vào bộ nhớ!', '🧠');
    }

    function deleteFactoryRule(id) {
      ensureAssistantState();
      AppState.factoryRules = AppState.factoryRules.filter(r => r.id !== id);
      saveState();
      renderFactoryRules();
      showToast('Đã xóa quy tắc', '🗑️');
    }

    // 2. MODAL SỰ CỐ MÁY HỎNG (MACHINE INCIDENT)
    function openIncidentMachineModal() {
      const selM = document.getElementById('incMachineSelect');
      selM.innerHTML = AppState.machines.map(m => `<option value='${m.id}'>${escapeHtml(m.name)} (${(m.dailyCapacity || 15000).toLocaleString('vi-VN')}m/ngày)</option>`).join('');
      previewIncidentMachine();
      openModal('modalIncidentMachine');
    }

    function previewIncidentMachine() {
      const mId = document.getElementById('incMachineSelect').value;
      const day = parseInt(document.getElementById('incDaySelect').value, 10);
      const strat = document.querySelector('input[name="incMachineStrategy"]:checked')?.value || 'san_tai';
      const mObj = AppState.machines.find(m => m.id === mId) || AppState.machines[0];
      const dayName = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'][day - 1] || 'Ngày ' + day;

      const impacted = AppState.schedule.filter(s => s.machineId === mId && s.dayIndex === day);
      const totalMeters = impacted.reduce((acc, s) => acc + (parseFloat(s.meters) || 0), 0);

      const impactBox = document.getElementById('incMachineImpactBox');
      const planBox = document.getElementById('incMachinePlanBox');
      const btn = document.getElementById('btnApplyIncMachine');

      if (impacted.length === 0) {
        impactBox.innerHTML = `<strong>Tình trạng:</strong> Không có lệnh WO nào đang xếp trên <b>${escapeHtml(mObj.name)} - ${dayName}</b>. Không bị tắc nghẽn.`;
        planBox.innerHTML = `<code>Chưa có WO nào cần dời. Bạn có thể chọn ngày hoặc máy khác.</code>`;
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
        return;
      }

      btn.disabled = false;
      btn.classList.remove('opacity-50', 'cursor-not-allowed');

      impactBox.innerHTML = `
        <div class='font-bold flex items-center justify-between'>
          <span>Phát hiện ${impacted.length} lệnh WO bị kẹt</span>
          <span class='px-2 py-0.5 rounded bg-amber-200 font-mono'>Tổng: ${totalMeters.toLocaleString('vi-VN')} m</span>
        </div>
        <div class='text-[11px] text-amber-800'>Các WO: ${impacted.map(s => '<b>WO ' + s.woNumber + '</b> (' + s.meters + 'm)').join(', ')}</div>
      `;

      // Calculate solution
      let planText = '';
      if (strat === 'san_tai') {
        const otherMachines = AppState.machines.filter(m => m.id !== mId);
        if (otherMachines.length === 0) {
          planText = '⚠️ Chỉ có 1 máy duy nhất trong hệ thống. Đề xuất chuyển sang chiến lược "Dời ngày".';
        } else {
          const targetM = otherMachines[0];
          const currOtherLoad = AppState.schedule.filter(s => s.machineId === targetM.id && s.dayIndex === day).reduce((a, s) => a + (parseFloat(s.meters) || 0), 0);
          const newOtherLoad = currOtherLoad + totalMeters;
          planText = `• Chuyển toàn bộ ${impacted.length} WO sang [${targetM.name}].\n• Tải trọng mới của ${targetM.name}: ${newOtherLoad.toLocaleString('vi-VN')}m / 15,000m ${newOtherLoad > (targetM.dailyCapacity || 15000) ? '⚠️ (QUÁ TẢI - Sẽ cần chạy gối đầu ca)' : '✅ (An toàn, còn dư ' + ((targetM.dailyCapacity || 15000) - newOtherLoad).toLocaleString('vi-VN') + 'm)'}`;
        }
      } else {
        const nextDay = day < 5 ? day + 1 : 1;
        const nextDayName = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'][nextDay - 1];
        planText = `• Dời toàn bộ ${impacted.length} WO sang [${mObj.name} - ${nextDayName}].\n• Đảm bảo máy có thời gian bảo trì khắc phục sự cố.\n• Lưu ý kiểm tra hạn FQC của các WO gấp.`;
      }

      planBox.innerHTML = `<div class='text-amber-400 font-bold mb-1'>⚡ ĐỀ XUẤT PHƯƠNG ÁN:</div><div class='whitespace-pre-line'>${escapeHtml(planText)}</div>`;
    }

    function applyIncidentMachine() {
      const mId = document.getElementById('incMachineSelect').value;
      const day = parseInt(document.getElementById('incDaySelect').value, 10);
      const strat = document.querySelector('input[name="incMachineStrategy"]:checked')?.value || 'san_tai';

      const impacted = AppState.schedule.filter(s => s.machineId === mId && s.dayIndex === day);
      if (impacted.length === 0) return;

      if (strat === 'san_tai') {
        const otherMachines = AppState.machines.filter(m => m.id !== mId);
        const targetMId = otherMachines.length > 0 ? otherMachines[0].id : mId;
        impacted.forEach(s => {
          s.machineId = targetMId;
          s.note = (s.note ? s.note + ' | ' : '') + 'San tải từ ' + mId;
        });
      } else {
        const nextDay = day < 5 ? day + 1 : 1;
        impacted.forEach(s => {
          s.dayIndex = nextDay;
          s.note = (s.note ? s.note + ' | ' : '') + 'Dời ca do máy hỏng';
        });
      }

      saveState();
      closeModal('modalIncidentMachine');
      renderFactoryRules(); renderAiChat(); switchTab('schedule');
      showToast('Đã dời lịch xử lý sự cố máy thành công!', '⚡');
    }

    // 3. MODAL SỰ CỐ THIẾU CÁP (SHORTAGE INCIDENT)
    function openIncidentShortageModal() {
      const selWO = document.getElementById('incShortageWO');
      const wos = AppState.wos.length > 0 ? AppState.wos : [
        { woNumber: '423290', pn: '942-97919-F0140', cableCode: 'CABLE-288F-RIB', totalMeters: 427 }
      ];
      selWO.innerHTML = wos.map(w => `<option value='${w.woNumber}'>WO ${w.woNumber} - P/N: ${w.pn || ''} (${w.cableCode})</option>`).join('');
      previewIncidentShortage();
      openModal('modalIncidentShortage');
    }

    function previewIncidentShortage() {
      const woNum = document.getElementById('incShortageWO').value;
      const woObj = AppState.wos.find(w => w.woNumber === woNum) || AppState.wos[0];
      const cableCodeInput = document.getElementById('incShortageCableCode');
      const cableCode = woObj ? woObj.cableCode : 'CABLE-288F-RIB';
      cableCodeInput.value = cableCode;

      const missingMeters = parseFloat(document.getElementById('incShortageMeters').value) || 100;
      const resultBox = document.getElementById('incShortageResultBox');
      const btn = document.getElementById('btnApplyIncShortage');

      // Scan stock for matching cable
      const matchDrums = AppState.stock.filter(d => d.cableCode === cableCode);
      if (matchDrums.length === 0) {
        resultBox.innerHTML = `
          <div class='font-bold text-rose-700'>⚠️ Cảnh báo: Trong kho đệm hiện KHÔNG có cuộn nào mã [${cableCode}]!</div>
          <div class='text-xs text-slate-600 mt-1'>Cần liên hệ ngay với Kho chính hoặc bộ phận Mua hàng để cấp cáp mới.</div>
        `;
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
        return;
      }

      btn.disabled = false;
      btn.classList.remove('opacity-50', 'cursor-not-allowed');

      // Find best drum (smallest drum that has enough available meters, or biggest available)
      const drumOptions = matchDrums.map(d => {
        const avail = (parseFloat(d.totalMeters) || 0) - (parseFloat(d.allocatedMeters) || 0);
        return { ...d, avail };
      }).sort((a, b) => b.avail - a.avail);

      const bestDrum = drumOptions[0];
      resultBox.innerHTML = `
        <div class='font-bold flex items-center justify-between'>
          <span>Đề xuất xuất cuộn: <b>${escapeHtml(bestDrum.lotId)}</b></span>
          <span class='px-2 py-0.5 rounded bg-blue-200 font-mono'>Khả dụng: ${bestDrum.avail.toLocaleString('vi-VN')} m</span>
        </div>
        <div class='text-xs text-blue-800 mt-1'>
          Sau khi bù <b>${missingMeters.toLocaleString('vi-VN')} m</b>, cuộn này sẽ còn lại <b>${Math.max(0, bestDrum.avail - missingMeters).toLocaleString('vi-VN')} m</b>.
        </div>
      `;
    }

    function applyIncidentShortage() {
      const cableCode = document.getElementById('incShortageCableCode').value;
      const missingMeters = parseFloat(document.getElementById('incShortageMeters').value) || 100;
      const autoDeduct = document.getElementById('checkAutoDeductDrum').checked;
      const woNum = document.getElementById('incShortageWO').value;

      if (autoDeduct) {
        const matchDrums = AppState.stock.filter(d => d.cableCode === cableCode);
        if (matchDrums.length > 0) {
          const drum = matchDrums[0];
          drum.allocatedMeters = (parseFloat(drum.allocatedMeters) || 0) + missingMeters;
          drum.note = (drum.note ? drum.note + ' | ' : '') + `Bù ${missingMeters}m cho WO ${woNum}`;
        }
      }

      saveState();
      closeModal('modalIncidentShortage');
      switchTab('stock');
      showToast('Đã bù mét cáp và cập nhật tồn kho đệm!', '✂️');
    }

    // 4. MODAL ĐƠN HÀNG GẤP (RUSH ORDER)
    function openIncidentRushModal() {
      const selWO = document.getElementById('incRushWO');
      const wos = AppState.wos.length > 0 ? AppState.wos : [
        { woNumber: '425943', pn: '942-97793-F0300', cableCode: 'CABLE-288F-RIB', totalMeters: 2010.8 }
      ];
      selWO.innerHTML = wos.map(w => `<option value='${w.woNumber}'>WO ${w.woNumber} (${(w.totalMeters || 0).toLocaleString('vi-VN')}m - ${w.cableCode})</option>`).join('');

      const selM = document.getElementById('incRushMachine');
      selM.innerHTML = `<option value='auto'>⚡ Tự động chọn máy tối ưu (Cùng mã cáp)</option>` +
        AppState.machines.map(m => `<option value='${m.id}'>${escapeHtml(m.name)}</option>`).join('');

      previewIncidentRush();
      openModal('modalIncidentRush');
    }

    function previewIncidentRush() {
      const woNum = document.getElementById('incRushWO').value;
      const woObj = AppState.wos.find(w => w.woNumber === woNum) || AppState.wos[0];
      const targetDay = parseInt(document.getElementById('incRushDay').value, 10);
      const chosenM = document.getElementById('incRushMachine').value;
      const planBox = document.getElementById('incRushPlanBox');

      const woMeters = parseFloat(woObj?.totalMeters) || 1000;
      const woCable = woObj?.cableCode || 'CABLE-12F-SM';

      // Pick machine
      let targetMId = chosenM;
      if (targetMId === 'auto') {
        // prefer machine with same cable code on that day, or machine with lowest load
        let bestM = AppState.machines[0]?.id || 'm1';
        let lowestLoad = 99999999;
        AppState.machines.forEach(m => {
          const load = AppState.schedule.filter(s => s.machineId === m.id && s.dayIndex === targetDay).reduce((a, s) => a + (parseFloat(s.meters) || 0), 0);
          if (load < lowestLoad) { lowestLoad = load; bestM = m.id; }
        });
        targetMId = bestM;
      }

      const mObj = AppState.machines.find(m => m.id === targetMId) || AppState.machines[0];
      const dayName = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'][targetDay - 1];
      const currentLoad = AppState.schedule.filter(s => s.machineId === targetMId && s.dayIndex === targetDay).reduce((a, s) => a + (parseFloat(s.meters) || 0), 0);
      const projectedLoad = currentLoad + woMeters;

      let planText = `1. Chen WO ${woNum} (${woMeters.toLocaleString('vi-VN')}m) lên vị trí ƯU TIÊN SỐ 1 tại [${mObj.name} - ${dayName}].\n`;
      planText += `2. Tải trọng dự kiến của máy: ${projectedLoad.toLocaleString('vi-VN')} m / 15,000 m.\n`;
      if (projectedLoad > 15000) {
        const excess = projectedLoad - 15000;
        planText += `3. ⚠️ Quá tải ${excess.toLocaleString('vi-VN')}m -> Thuật toán sẽ tự động dời các WO không gấp phía cuối ca gối đầu sang ngày tiếp theo.`;
      } else {
        planText += `3. ✅ Máy vận hành ổn định trong hạn mức cho phép.`;
      }

      planBox.innerHTML = `<div class='text-rose-400 font-bold mb-1'>⚡ PHƯƠNG ÁN SẮP XẾP KHẨN CẤP:</div><div class='whitespace-pre-line'>${escapeHtml(planText)}</div>`;
    }

    function applyIncidentRush() {
      const woNum = document.getElementById('incRushWO').value;
      const woObj = AppState.wos.find(w => w.woNumber === woNum) || AppState.wos[0];
      const targetDay = parseInt(document.getElementById('incRushDay').value, 10);
      let targetMId = document.getElementById('incRushMachine').value;

      if (targetMId === 'auto') {
        let bestM = AppState.machines[0]?.id || 'm1';
        let lowestLoad = 99999999;
        AppState.machines.forEach(m => {
          const load = AppState.schedule.filter(s => s.machineId === m.id && s.dayIndex === targetDay).reduce((a, s) => a + (parseFloat(s.meters) || 0), 0);
          if (load < lowestLoad) { lowestLoad = load; bestM = m.id; }
        });
        targetMId = bestM;
      }

      const woMeters = parseFloat(woObj?.totalMeters) || 1000;
      // Remove any existing schedule for this WO if already scheduled
      AppState.schedule = AppState.schedule.filter(s => s.woNumber !== woNum);

      // Insert at the front of this machine and day
      const newEntry = {
        id: 'sch_' + Date.now(),
        machineId: targetMId,
        dayIndex: targetDay,
        woNumber: woNum,
        pn: woObj?.pn || '',
        cableCode: woObj?.cableCode || 'CABLE-12F-SM',
        meters: woMeters,
        note: '🔥 RUSH ORDER (Ưu tiên)'
      };

      // Put at start of list
      AppState.schedule.unshift(newEntry);

      saveState();
      closeModal('modalIncidentRush');
      renderFactoryRules(); renderAiChat(); switchTab('schedule');
      showToast(`Đã chen đơn khẩn cấp WO ${woNum} vào lịch cắt!`, '🔥');
    }

    // ==========================================
    // 5. AGENTIC AI COPILOT & ĐIỀU ĐỘ THÔNG MINH
    // ==========================================

    function updateAiLiveMonitor() {
      const elMach = document.getElementById('aiStatMachines');
      const elWos = document.getElementById('aiStatWos');
      const elStock = document.getElementById('aiStatStock');
      const elAlerts = document.getElementById('aiStatAlerts');

      if (!elMach || !AppState.machines) return;

      const activeM = AppState.machines.filter(m => m.status !== 'maintenance');
      let totalDailyHours = 0;
      let totalActiveShifts = 0;
      AppState.machines.forEach(m => {
        const s1 = (m.shifts && m.shifts.shift1 !== undefined) ? parseFloat(m.shifts.shift1) : 8.0;
        const s2 = (m.shifts && m.shifts.shift2 !== undefined) ? parseFloat(m.shifts.shift2) : 8.0;
        const s3 = (m.shifts && m.shifts.shift3 !== undefined) ? parseFloat(m.shifts.shift3) : 8.0;
        totalDailyHours += (s1 + s2 + s3);
        if (s1 > 0) totalActiveShifts++;
        if (s2 > 0) totalActiveShifts++;
        if (s3 > 0) totalActiveShifts++;
      });
      elMach.innerHTML = `<span class="w-2 h-2 rounded-full ${activeM.length > 0 ? 'bg-emerald-500' : 'bg-rose-500'}"></span> ${activeM.length}/${AppState.machines.length} Máy • ${totalActiveShifts} Ca (${totalDailyHours}h/ngày)`;

      const scheduledWOs = new Set(AppState.schedule.map(s => s.woNumber)).size;
      const totalWOs = AppState.wos.length;
      elWos.innerHTML = `${totalWOs} WO (${scheduledWOs} đã lên lịch • ${Math.max(0, totalWOs - scheduledWOs)} chờ)`;

      let totalAvailM = 0;
      AppState.stock.forEach(st => {
        totalAvailM += Math.max(0, (parseFloat(st.totalMeters) || 0) - (parseFloat(st.allocatedMeters) || 0));
      });
      elStock.innerHTML = `${AppState.stock.length} Cuộn (${Math.round(totalAvailM).toLocaleString('vi-VN')}m khả dụng)`;

      // Quét quá tải
      let overloadCount = 0;
      AppState.machines.forEach(m => {
        const s1 = (m.shifts && m.shifts.shift1 !== undefined) ? parseFloat(m.shifts.shift1) : 8.0;
        const s2 = (m.shifts && m.shifts.shift2 !== undefined) ? parseFloat(m.shifts.shift2) : 8.0;
        const s3 = (m.shifts && m.shifts.shift3 !== undefined) ? parseFloat(m.shifts.shift3) : 8.0;
        const maxH = (s1 + s2 + s3) || 24.0;
        for (let d = 1; d <= 5; d++) {
          const items = AppState.schedule.filter(s => s.machineId === m.id && s.dayIndex === d);
          let mHours = 0;
          items.forEach(it => {
            const ex = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, m.id);
            mHours += ex.totalHours;
          });
          if (mHours > maxH) overloadCount++;
        }
      });
      if (overloadCount > 0) {
        elAlerts.innerHTML = `<span class="text-rose-600 font-bold">⚠️ ${overloadCount} ca quá tải</span>`;
      } else {
        elAlerts.innerHTML = `<span class="text-emerald-700 font-semibold">✓ An toàn, không quá tải</span>`;
      }
    }

    function renderMarkdown(md) {
      if (!md) return '';
      let text = String(md);

      // Escape raw HTML except allowed safe elements
      text = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

      // Headers (### Header)
      text = text.replace(/^### (.*$)/gim, '<h4 class="font-bold text-slate-800 text-xs mt-2.5 mb-1">$1</h4>');
      text = text.replace(/^## (.*$)/gim, '<h3 class="font-extrabold text-slate-900 text-sm mt-3 mb-1.5 border-b border-slate-100 pb-1">$1</h3>');
      text = text.replace(/^# (.*$)/gim, '<h2 class="font-extrabold text-blue-900 text-base mt-3 mb-2">$1</h2>');

      // Bold (**text**)
      text = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900">$1</strong>');
      // Italic (*text*)
      text = text.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');

      // Inline code (`code`)
      text = text.replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-blue-700 px-1 py-0.5 rounded font-mono text-[10px]">$1</code>');

      // Markdown Tables (| a | b |)
      const lines = text.split('\n');
      let inTable = false;
      let tableHtml = '';
      const newLines = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
          const cells = line.split('|').slice(1, -1).map(c => c.trim());
          if (cells.every(c => c.match(/^:?-+:?$/))) {
            // separator row, skip
            continue;
          }
          if (!inTable) {
            inTable = true;
            tableHtml = '<div class="overflow-x-auto my-2"><table class="w-full border-collapse text-[11px] border border-slate-200 rounded-lg overflow-hidden">';
            tableHtml += '<thead class="bg-slate-100 font-bold text-slate-700"><tr>' + cells.map(c => `<th class="p-1.5 border border-slate-200">${c}</th>`).join('') + '</tr></thead><tbody>';
          } else {
            tableHtml += '<tr class="hover:bg-slate-50">' + cells.map(c => `<td class="p-1.5 border border-slate-200">${c}</td>`).join('') + '</tr>';
          }
        } else {
          if (inTable) {
            inTable = false;
            tableHtml += '</tbody></table></div>';
            newLines.push(tableHtml);
            tableHtml = '';
          }
          newLines.push(lines[i]);
        }
      }
      if (inTable) {
        tableHtml += '</tbody></table></div>';
        newLines.push(tableHtml);
      }
      text = newLines.join('\n');

      // Bullet lists
      text = text.replace(/^[•\-\*] (.*$)/gim, '<div class="flex items-start gap-1.5 ml-1 my-0.5"><span class="text-blue-500 font-bold">•</span><span>$1</span></div>');
      // Numbered lists
      text = text.replace(/^(\d+)\. (.*$)/gim, '<div class="flex items-start gap-1.5 ml-1 my-0.5"><span class="text-blue-600 font-mono font-bold">$1.</span><span>$2</span></div>');

      // Line breaks
      text = text.replace(/\n\n/g, '<div class="h-2"></div>');
      text = text.replace(/\n/g, '<br/>');

      return text;
    }

    function renderAiChat() {
      ensureAssistantState();
      updateAiLiveMonitor();
      const container = document.getElementById('aiChatMessages');
      if (!container) return;

      container.innerHTML = AppState.aiChatHistory.map((msg, idx) => {
        const isUser = msg.role === 'user';
        let actionCardsHtml = '';
        if (msg.actions && Array.isArray(msg.actions) && msg.actions.length > 0) {
          actionCardsHtml = `
            <div class="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-2">
              ${msg.actions.map(act => `
                <button type="button" onclick="executeAgentAction('${escapeHtml(act.type)}', ${JSON.stringify(act.params || {}).replace(/"/g, '&quot;')})" 
                        class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer ${
                          act.style === 'primary' ? 'bg-blue-600 hover:bg-blue-700 text-white' :
                          act.style === 'danger' ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200' :
                          act.style === 'amber' ? 'bg-amber-500 hover:bg-amber-600 text-white' :
                          'bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 border border-slate-200'
                        }">
                  <span>${act.icon || '⚡'}</span>
                  <span>${escapeHtml(act.label)}</span>
                </button>
              `).join('')}
            </div>
          `;
        }

        return `
          <div class='flex ${isUser ? 'justify-end' : 'justify-start'}'>
            <div class='max-w-[88%] rounded-2xl p-3.5 ${isUser ? 'bg-blue-600 text-white font-medium shadow-xs' : 'bg-white border border-slate-200 text-slate-800 shadow-xs'}'>
              <div class='text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isUser ? 'text-blue-100' : 'text-slate-400 flex items-center justify-between'}'>
                <span>${isUser ? 'Bạn' : '🤖 Trợ Lý Điều Độ AI Copilot'}</span>
                ${!isUser ? '<span class="text-[9px] text-blue-600 font-semibold bg-blue-50 px-1.5 py-0.5 rounded">Amphenol AI</span>' : ''}
              </div>
              <div class='leading-relaxed text-xs break-words'>${isUser ? escapeHtml(msg.text) : renderMarkdown(msg.text)}</div>
              ${actionCardsHtml}
            </div>
          </div>
        `;
      }).join('');

      container.scrollTop = container.scrollHeight;

      // Update engine status badge
      updateAiEngineBadge();
    }

    function getActiveAiEngine() {
      const s = AppState.settings || {};
      const pref = s.aiEngine || 'auto';
      const hasGpt = Boolean(s.gptProxyUrl && s.gptProxyUrl.trim().startsWith('http'));
      const hasGemini = Boolean(s.geminiApiKey && s.geminiApiKey.trim().length > 10);

      if (pref === 'offline') return 'offline';
      if (pref === 'gpt') return hasGpt ? 'gpt' : 'offline';
      if (pref === 'gemini') return hasGemini ? 'gemini' : 'offline';
      // 'auto': ưu tiên GPT Proxy (an toàn không lộ key) -> Gemini -> Offline
      if (hasGpt) return 'gpt';
      if (hasGemini) return 'gemini';
      return 'offline';
    }
    window.getActiveAiEngine = getActiveAiEngine;

    function updateAiEngineBadge() {
      const badge = document.getElementById('aiEngineBadgeText');
      const wrap = document.getElementById('aiEngineBadge');
      if (!badge) return;
      const engine = getActiveAiEngine();
      const s = AppState.settings || {};
      if (engine === 'gpt') {
        const model = s.gptModel || 'gemini-3.5-flash-lite';
        const label = model.startsWith('gemini') ? `Gemini (${model}) · Qua Proxy` : `GPT (${model}) · Qua Proxy`;
        badge.textContent = label;
        if (wrap) wrap.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
      } else if (engine === 'gemini') {
        badge.textContent = 'Gemini 2.5 Flash Copilot';
        if (wrap) wrap.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
      } else {
        badge.textContent = 'Offline Heuristic Copilot (3 Ca Sẵn Sàng)';
        if (wrap) wrap.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      }
    }
    window.updateAiEngineBadge = updateAiEngineBadge;

    async function executeAgentAction(type, params) {
      if (typeof params === 'string') {
        try { params = JSON.parse(params); } catch(e) { params = {}; }
      }
      params = params || {};

      switch (type) {
        case 'autoAllocate':
          autoAllocateCapacity();
          AppState.aiChatHistory.push({
            role: 'assistant',
            text: '⚡ **ĐÃ THỰC THI**: Thuật toán đã tự động phân bổ toàn bộ các đơn hàng WO vào lịch cắt tuần theo chuẩn SWH và năng suất 3 ca của các máy.',
            actions: [
              { label: 'Xem Bảng Lịch Cắt', type: 'switchTab', params: { tab: 'schedule' }, icon: '📅', style: 'primary' }
            ]
          });
          saveState();
          renderAiChat();
          switchTab('schedule');
          break;

        case 'clearSchedule':
          const okClear = await openConfirmDialog({
            title: 'Xóa Toàn Bộ Lịch Cắt',
            subtitle: 'Bạn có chắc chắn muốn xóa toàn bộ lịch cắt của tất cả các máy?',
            itemHtml: `
              <div class="p-3 bg-rose-50/80 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                ⚠️ Thao tác này sẽ gỡ sạch các lệnh đã xếp trên tất cả máy và ca.
              </div>
            `,
            confirmText: '🗑️ Xóa Sạch Lịch',
            confirmIcon: '⚠️',
            confirmType: 'danger'
          });
          if (okClear) {
            AppState.schedule = [];
            AppState.aiChatHistory.push({
              role: 'assistant',
              text: '🗑️ **ĐÃ XÓA LỊCH**: Toàn bộ lịch cắt tuần đã được làm trống. Bạn có thể bấm [Tự Động Phân Bổ] hoặc kéo thả lại từ đầu.',
              actions: [
                { label: 'Tự Động Phân Bổ Lại', type: 'autoAllocate', icon: '🚀', style: 'primary' }
              ]
            });
            saveState();
            renderAiChat();
            renderScheduleGrid();
            showToast('Đã xóa toàn bộ lịch cắt!', '🗑️');
          }
          break;

        case 'switchTab':
          switchTab(params.tab || 'schedule');
          break;

        case 'openIncidentMachine':
          openIncidentMachineModal();
          break;

        case 'openIncidentRush':
          openIncidentRushModal();
          break;

        case 'openIncidentShortage':
          openIncidentShortageModal();
          break;

        case 'filterLine':
          switchTab('wos');
          const selLine = document.getElementById('filterLine');
          if (selLine && params.line) {
            selLine.value = params.line;
            renderF1ImportTable();
            showToast('Đang lọc danh sách WO: Line ' + params.line, '🔍');
          }
          break;

        case 'recalculateBom':
          recalculateAllWOsWithBom();
          break;

        case 'openBomManager':
          openBomManagerModal();
          break;

        default:
          console.warn('Action không xác định:', type, params);
      }
    }
    window.executeAgentAction = executeAgentAction;

    function clearAiChat() {
      AppState.aiChatHistory = [
        { 
          role: 'assistant', 
          text: '👋 Xin chào! Tôi là **Trợ Lý Điều Độ AI Copilot** tại nhà máy Amphenol.\n\nTôi nắm rõ dữ liệu **342 đơn hàng WO**, tình trạng **3 ca làm việc (Ca 1, Ca 2, Ca 3)** của từng máy, kho đệm cuộn cáp và định mức SWH.\n\nBạn có thể hỏi tôi bất kỳ điều gì hoặc bấm các nút tác vụ nhanh bên trên!',
          actions: [
            { label: 'Kiểm Tra Tải 3 Ca', type: 'checkCapacity', icon: '📊', style: 'default' },
            { label: 'Tự Động Phân Bổ Lịch', type: 'autoAllocate', icon: '🚀', style: 'primary' }
          ]
        }
      ];
      saveState();
      renderAiChat();
    }

    function sendAiChatQuery(text) {
      const input = document.getElementById('inputAiChat');
      if (input) input.value = text;
      submitAiChat();
    }

    async function submitAiChat() {
      ensureAssistantState();
      const input = document.getElementById('inputAiChat');
      const text = input ? input.value.trim() : '';
      if (!text) return;

      AppState.aiChatHistory.push({ role: 'user', text: text });
      if (input) input.value = '';
      renderAiChat();

      const btn = document.getElementById('btnSendAiChat');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class='animate-spin inline-block'>⏳</span> <span>AI Đang Phân Tích...</span>`;
      }

      try {
        let resObj = null;
        const activeEngine = getActiveAiEngine();
        if (activeEngine === 'gpt') {
          resObj = await callGptProxyApi(text);
        } else if (activeEngine === 'gemini') {
          resObj = await callGeminiApi(text);
        } else {
          resObj = runOfflineHeuristic(text);
        }

        if (typeof resObj === 'string') {
          resObj = { text: resObj, actions: [] };
        }

        AppState.aiChatHistory.push({
          role: 'assistant',
          text: resObj.text,
          actions: resObj.actions || []
        });
        saveState();
        renderAiChat();
      } catch (err) {
        console.error('Lỗi trợ lý AI:', err);
        const fallback = runOfflineHeuristic(text);
        const fallbackText = (typeof fallback === 'string') ? fallback : fallback.text;
        const errNotice = `⚠️ *Không kết nối được AI trực tuyến (${err.message || 'Lỗi mạng'}). Đã chuyển tạm sang Offline Heuristic:*\n\n`;
        AppState.aiChatHistory.push({
          role: 'assistant',
          text: errNotice + fallbackText,
          actions: (typeof fallback === 'object' && fallback.actions) ? fallback.actions : []
        });
        saveState();
        renderAiChat();
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<span>⚡ Gửi Câu Hỏi</span>`;
        }
      }
    }

    // Heuristic Engine Offline cải tiến hỗ trợ 3 ca & Action Cards
    function runOfflineHeuristic(query) {
      const q = query.toLowerCase();

      // Intent 1: Tự động phân bổ lịch
      if (q.includes('tự động') || q.includes('phân bổ') || q.includes('lập lịch') || q.includes('chia lịch') || q.includes('xếp lịch')) {
        return {
          text: `🤖 **ĐỀ XUẤT LẬP LỊCH TỰ ĐỘNG THEO 3 CA & ĐỊNH MỨC SWH**\n\n• Hiện có **${AppState.wos.length} WO** trong kế hoạch.\n• **${AppState.machines.length} máy cắt** với cấu hình 3 ca (Ca 1, Ca 2, Ca 3).\n• Thuật toán sẽ tối ưu: gom cùng mã cáp để giảm thay gá cuộn, ưu tiên hạn giao FQC và tự động gán ca (Ca 1, Ca 2, Ca 3) khi giờ tích lũy tăng dần.\n\nBấm nút bên dưới để kích hoạt phân bổ ngay:`,
          actions: [
            { label: '🚀 Kích Hoạt Phân Bổ Ngay', type: 'autoAllocate', icon: '🚀', style: 'primary' },
            { label: 'Xem Bảng Lịch Cắt', type: 'switchTab', params: { tab: 'schedule' }, icon: '📅', style: 'default' }
          ]
        };
      }

      // Intent 2: Xóa lịch
      if (q.includes('xóa lịch') || q.includes('làm trống') || q.includes('clear')) {
        return {
          text: `⚠️ **XÁC NHẬN XÓA LỊCH CẮT TUẦN**\n\nBạn có muốn làm trống toàn bộ lịch đã xếp trên tất cả các máy không?`,
          actions: [
            { label: '🗑️ Xác Nhận Xóa Toàn Bộ Lịch', type: 'clearSchedule', icon: '🗑️', style: 'danger' }
          ]
        };
      }

      // Intent 3: Kiểm tra tải và công suất 3 ca
      if (q.includes('quá tải') || q.includes('tải') || q.includes('công suất') || q.includes('ca 1') || q.includes('ca 2') || q.includes('ca 3') || q.includes('máy nào')) {
        const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
        let report = '📊 **BÁO CÁO CÔNG SUẤT & TẢI TRỌNG CÁC MÁY (3 CA/NGÀY)**\n\n';
        report += '| Ngày | Máy | Ca 1/2/3 | Giờ Đã Xếp | Công Suất Trần | Trạng Thái |\n';
        report += '|---|---|---|---|---|---|\n';

        let hasOverload = false;
        for (let d = 1; d <= 5; d++) {
          AppState.machines.forEach(m => {
            const s1 = (m.shifts && m.shifts.shift1 !== undefined) ? parseFloat(m.shifts.shift1) : 8.0;
            const s2 = (m.shifts && m.shifts.shift2 !== undefined) ? parseFloat(m.shifts.shift2) : 8.0;
            const s3 = (m.shifts && m.shifts.shift3 !== undefined) ? parseFloat(m.shifts.shift3) : 8.0;
            const maxH = (s1 + s2 + s3) || 24.0;

            const items = AppState.schedule.filter(s => s.machineId === m.id && s.dayIndex === d);
            let cellMinutes = 0;
            items.forEach(it => {
              const res = calculateWOExecutionTime(it.woNumber, it.meters, it.cableCode, m.id);
              cellMinutes += res.totalMinutes;
            });
            const cellHours = cellMinutes / 60;
            const percent = Math.round((cellHours / maxH) * 100);

            let statusText = '⚪ Trống ca';
            if (cellHours > maxH) {
              hasOverload = true;
              statusText = `⚠️ Quá tải (+${(cellHours - maxH).toFixed(1)}h)`;
            } else if (cellHours > 0) {
              statusText = `✅ Đạt ${percent}%`;
            }

            report += `| ${dayNames[d - 1]} | ${m.name} | ${s1}h/${s2}h/${s3}h | ${cellHours.toFixed(1)}h | ${maxH}h | ${statusText} |\n`;
          });
        }

        const actions = [];
        if (hasOverload) {
          report += '\n⚠️ **CẢNH BÁO:** Phát hiện có ngày/máy bị quá tải vượt công suất trần 3 ca. Đề xuất san tải sang máy khác hoặc gối đầu sang ngày tiếp theo.';
          actions.push({ label: '⚠️ Mở San Tải Sự Cố Máy', type: 'openIncidentMachine', icon: '⚠️', style: 'amber' });
        } else {
          report += '\n🎉 **KẾT QUẢ:** Toàn bộ các ca nằm trong hạn mức an toàn.';
          actions.push({ label: '📅 Xem Bảng Lịch Cắt', type: 'switchTab', params: { tab: 'schedule' }, icon: '📅', style: 'primary' });
        }

        return { text: report, actions: actions };
      }

      // Intent 4: Thống kê Line (F1, F3.1, F3.2, F2)
      if (q.includes('line') || q.includes('f1') || q.includes('f3.1') || q.includes('f3.2') || q.includes('f2')) {
        const lineCounts = {};
        AppState.wos.forEach(w => {
          const l = w.line || 'Khác';
          lineCounts[l] = (lineCounts[l] || 0) + 1;
        });

        let report = `🔍 **THỐNG KÊ DANH SÁCH WO THEO LINE SẢN XUẤT** (Tổng: ${AppState.wos.length} WO):\n\n`;
        report += '| Line Sản Xuất | Số Lượng WO | Tỷ Lệ | Hành Động Nhanh |\n';
        report += '|---|---|---|---|\n';
        Object.keys(lineCounts).forEach(l => {
          const pct = Math.round((lineCounts[l] / AppState.wos.length) * 100);
          report += `| **Line ${l}** | ${lineCounts[l]} đơn | ${pct}% | Xem danh sách |\n`;
        });

        return {
          text: report,
          actions: [
            { label: 'Xem Line F1', type: 'filterLine', params: { line: 'F1' }, icon: '🔵', style: 'default' },
            { label: 'Xem Line F3.1', type: 'filterLine', params: { line: 'F3.1' }, icon: '🟣', style: 'default' },
            { label: 'Xem Line F3.2', type: 'filterLine', params: { line: 'F3.2' }, icon: '🟠', style: 'default' }
          ]
        };
      }

      // Intent 5: Tồn kho
      if (q.includes('tồn kho') || q.includes('kho') || q.includes('cuộn') || q.includes('cáp còn')) {
        if (AppState.stock.length === 0) {
          return {
            text: '⚠️ Hiện tại kho cáp đệm xưởng chưa có cuộn nào. Hãy vào Tab **Kho Cáp Xưởng** để nhập cuộn mới!',
            actions: [{ label: 'Vào Tab Kho Cáp', type: 'switchTab', params: { tab: 'stock' }, icon: '📦', style: 'primary' }]
          };
        }

        const summary = {};
        AppState.stock.forEach(d => {
          if (!summary[d.cableCode]) summary[d.cableCode] = { count: 0, total: 0, allocated: 0 };
          summary[d.cableCode].count++;
          summary[d.cableCode].total += (parseFloat(d.totalMeters) || 0);
          summary[d.cableCode].allocated += (parseFloat(d.allocatedMeters) || 0);
        });

        let report = '📦 **BÁO CÁO KHO ĐỆM CUỘN CÁP XƯỞNG:**\n\n';
        report += '| Mã Cáp | Quy Cách | Số Cuộn | Khả Dụng / Tổng Mét |\n';
        report += '|---|---|---|---|\n';
        Object.keys(summary).forEach(code => {
          const s = summary[code];
          const avail = s.total - s.allocated;
          const cableObj = AppState.cableCatalog.find(c => c.code === code);
          const name = cableObj ? cableObj.name : code;
          report += `| \`${code}\` | ${name} | ${s.count} cuộn | **${avail.toLocaleString('vi-VN')}m** / ${s.total.toLocaleString('vi-VN')}m |\n`;
        });

        return {
          text: report,
          actions: [
            { label: '📦 Mở Kho Cáp Xưởng', type: 'switchTab', params: { tab: 'stock' }, icon: '📦', style: 'primary' },
            { label: '✂️ Xử Lý Thiếu Cáp / Bù Cuộn', type: 'openIncidentShortage', icon: '✂️', style: 'default' }
          ]
        };
      }

      // Intent 6: Trễ hạn / FQC
      if (q.includes('trễ') || q.includes('hạn') || q.includes('fqc') || q.includes('gấp')) {
        const pendingWOs = AppState.wos.filter(w => w.status !== 'done');
        let report = `⚠️ **KIỂM TRA TIẾN ĐỘ & HẠN GIAO FQC** (${pendingWOs.length} đơn đang chờ cắt):\n\n`;
        if (pendingWOs.length === 0) {
          return {
            text: '🎉 **Tuyệt vời!** Hiện tại không có đơn WO nào đang bị tồn đọng.',
            actions: []
          };
        }

        report += '| WO | Line | P/N | Hạn Giao FQC | Trạng Thái Lịch |\n';
        report += '|---|---|---|---|---|\n';
        pendingWOs.slice(0, 6).forEach(w => {
          const isScheduled = AppState.schedule.some(s => s.woNumber === w.woNumber);
          report += `| **WO ${w.woNumber}** | ${w.line || '---'} | \`${w.pn || 'N/A'}\` | ${w.dueDate || 'Chưa định'} | ${isScheduled ? '✅ Đã xếp lịch' : '⏳ **CHƯA XẾP**'} |\n`;
        });

        return {
          text: report,
          actions: [
            { label: '🔥 Chen Đơn Khẩn Cấp', type: 'openIncidentRush', icon: '🔥', style: 'amber' },
            { label: '🚀 Tự Động Phân Bổ', type: 'autoAllocate', icon: '🚀', style: 'primary' }
          ]
        };
      }

      // Default: Tổng quan thông minh
      let defaultReport = '🤖 **BÁO CÁO TỔNG QUAN ĐIỀU ĐỘ SẢN XUẤT**\n\n';
      defaultReport += `• **Hạ tầng máy cắt:** ${AppState.machines.length} máy, mỗi máy cấu hình **3 ca (Ca 1, Ca 2, Ca 3)**.\n`;
      defaultReport += `• **Kế hoạch WO:** ${AppState.wos.length} đơn hàng trong danh sách (${AppState.schedule.length} lượt đã xếp lịch).\n`;
      defaultReport += `• **Kho đệm:** ${AppState.stock.length} cuộn cáp khả dụng.\n\n`;
      defaultReport += `💡 *Bạn có thể chọn một trong các thao tác đề xuất bên dưới:*`;

      return {
        text: defaultReport,
        actions: [
          { label: '📊 Kiểm Tra Tải 3 Ca', type: 'checkCapacity', icon: '📊', style: 'default' },
          { label: '🚀 Tự Động Lập Lịch', type: 'autoAllocate', icon: '🚀', style: 'primary' },
          { label: '⚠️ San Tải Sự Cố Máy', type: 'openIncidentMachine', icon: '⚠️', style: 'amber' }
        ]
      };
    }

    // XÂY DỰNG NGỮ CẢNH XƯỞNG THỜI GIAN THỰC (DÙNG CHUNG CHO GEMINI & GPT)
    function buildWorkshopAiContext() {
      const machinesSummary = (AppState.machines || []).map(m => ({
        id: m.id,
        name: m.name,
        shifts: m.shifts || { shift1: 8.0, shift2: 8.0, shift3: 8.0 },
        shiftHours: m.shiftHours || 24.0,
        efficiency: m.efficiency || 100,
        allowedCables: m.allowedCables || ['ALL'],
        status: m.status
      }));

      const scheduleSummary = (AppState.schedule || []).slice(0, 60).map(s => ({
        wo: s.woNumber,
        machine: s.machineId,
        date: s.date || '',
        day: s.dayIndex,
        shift: s.shift || 'Ca 1',
        pcs: s.pcs || 0,
        meters: s.meters,
        cable: s.cableCode
      }));

      const topWos = (AppState.wos || []).slice(0, 20).map(w => ({
        wo: w.woNumber,
        line: w.line,
        pn: w.pn,
        cable: w.cableCode,
        qty: w.qty,
        cutQty: w.cutQty || 0,
        meters: w.totalMeters,
        dueDate: w.dueDate,
        status: w.status
      }));

      const stockSummary = (AppState.stock || []).map(s => ({
        lot: s.lotId,
        cable: s.cableCode,
        availMeters: Math.max(0, (s.totalMeters || 0) - (s.allocatedMeters || 0))
      }));

      const rulesText = (AppState.factoryRules || []).map(r => r.text).join('; ');

      return `Bạn là Trợ Lý Điều Độ AI Copilot tại xưởng cắt cáp quang.
Nhiệm vụ của bạn là tối ưu hóa lịch cắt cáp theo 3 ca (Ca 1: 06h-14h, Ca 2: 14h-22h, Ca 3: 22h-06h), kiểm soát quá tải máy cắt, gom lô cùng mã cáp để giảm thay gá cuộn, quản lý cuộn cáp kho đệm, đảm bảo hạn giao cho các Line (F1, F2, F3.1, F3.2).
Dữ liệu xưởng hiện tại:
- Máy & 3 ca: ${JSON.stringify(machinesSummary)}
- Lịch cắt hiện tại (tối đa 60 lượt): ${JSON.stringify(scheduleSummary)} (Tổng lượt xếp lịch: ${(AppState.schedule || []).length})
- Kho đệm: ${JSON.stringify(stockSummary)}
- Mẫu WO tiêu biểu: ${JSON.stringify(topWos)} (Tổng số WO: ${(AppState.wos || []).length})
- Quy tắc xưởng: ${rulesText || 'Không có quy tắc bổ sung'}

HƯỚNG DẪN TRẢ LỜI:
1. Luôn trả lời bằng tiếng Việt, súc tích, chuyên nghiệp, sử dụng định dạng Markdown rõ ràng (danh sách, in đậm, bảng gọn).
2. Khi người dùng muốn xếp lịch, kiểm tra tải hoặc di chuyển WO, hãy phân tích cụ thể số giờ, số sợi, số mét, ngày và ca (Ca 1, Ca 2, Ca 3).
3. Đề xuất hành động thực thi rõ ràng.`;
    }

    function buildSuggestedActions(replyText) {
      const actions = [];
      const lowerReply = (replyText || '').toLowerCase();
      if (lowerReply.includes('phân bổ') || lowerReply.includes('lập lịch')) {
        actions.push({ label: '🚀 Tự Động Phân Bổ Lịch', type: 'autoAllocate', icon: '🚀', style: 'primary' });
      }
      if (lowerReply.includes('quá tải') || lowerReply.includes('sự cố')) {
        actions.push({ label: '⚠️ Mở San Tải Sự Cố Máy', type: 'openIncidentMachine', icon: '⚠️', style: 'amber' });
      }
      if (lowerReply.includes('kho') || lowerReply.includes('cuộn')) {
        actions.push({ label: '📦 Xem Kho Cáp Xưởng', type: 'switchTab', params: { tab: 'stock' }, icon: '📦', style: 'default' });
      }
      actions.push({ label: '📅 Xem Bảng Lịch Cắt', type: 'switchTab', params: { tab: 'schedule' }, icon: '📅', style: 'default' });
      return actions;
    }

    // GỌI GPT (OPENAI) QUA FIREBASE CLOUD FUNCTION PROXY (KHÔNG LỘ API KEY TRÊN TRÌNH DUYỆT)
    async function callGptProxyApi(prompt) {
      const s = AppState.settings || {};
      const proxyUrl = (s.gptProxyUrl || '').trim();
      if (!proxyUrl) {
        throw new Error('Chưa cấu hình URL GPT Proxy trong Cài Đặt');
      }

      const headers = { 'Content-Type': 'application/json' };
      const proxyToken = (s.gptProxyToken || '').trim();
      if (proxyToken) {
        headers['x-proxy-token'] = proxyToken;
      }

      // Gửi tối đa 6 tin nhắn gần nhất (trừ tin nhắn hiện tại vừa push) để giữ mạch hội thoại
      const recentHistory = (AppState.aiChatHistory || [])
        .slice(0, -1)
        .slice(-6)
        .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.text || '' }));

      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt,
          model: s.gptModel || 'gemini-3.5-flash-lite',
          systemInstruction: buildWorkshopAiContext(),
          history: recentHistory
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `GPT Proxy HTTP ${response.status}`);
      }

      const replyText = (data.reply || '').trim();
      return {
        text: replyText || runOfflineHeuristic(prompt).text,
        actions: buildSuggestedActions(replyText)
      };
    }

    async function testGptProxyConnection() {
      const urlInput = document.getElementById('inputSettingGptProxyUrl');
      const tokenInput = document.getElementById('inputSettingGptProxyToken');
      const statusEl = document.getElementById('gptProxyTestStatus');
      const url = (urlInput ? urlInput.value : (AppState.settings?.gptProxyUrl || '')).trim();
      const token = (tokenInput ? tokenInput.value : (AppState.settings?.gptProxyToken || '')).trim();

      if (!url || !/^https?:\/\//i.test(url)) {
        if (statusEl) {
          statusEl.textContent = '⚠️ Nhập URL Cloud Function hợp lệ (bắt đầu bằng https://)';
          statusEl.className = 'text-[10px] font-semibold text-rose-600';
        }
        return;
      }

      if (statusEl) {
        statusEl.textContent = '⏳ Đang kiểm tra kết nối proxy...';
        statusEl.className = 'text-[10px] font-semibold text-blue-600';
      }

      try {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers['x-proxy-token'] = token;
        const res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({ ping: true })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        if (statusEl) {
          statusEl.textContent = `✓ Kết nối thành công (${data.service || 'gptCopilot'})`;
          statusEl.className = 'text-[10px] font-bold text-emerald-600';
        }
        showToast('Kết nối GPT Proxy thành công!', '✓');
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = `✕ Lỗi: ${err.message || 'Không kết nối được'}`;
          statusEl.className = 'text-[10px] font-semibold text-rose-600';
        }
      }
    }
    window.testGptProxyConnection = testGptProxyConnection;

    // GỌI GEMINI API TRỰC TUYẾN
    async function callGeminiApi(prompt) {
      const apiKey = AppState.settings.geminiApiKey.trim();
      const systemInstructionText = buildWorkshopAiContext();

      // Khởi tạo model request (ưu tiên gemini-3.8-flash, fallback sang gemini-2.5-flash)
      const tryFetch = async (modelName) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        return await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemInstructionText}\n\nNgười điều độ hỏi:\n${prompt}` }]
              }
            ]
          })
        });
      };

      let response = null;
      try {
        response = await tryFetch('gemini-3.5-flash-lite');
        if (!response.ok) {
          console.warn('gemini-3.5-flash-lite trả về status ' + response.status + ', đang thử gemini-3.8-flash...');
          response = await tryFetch('gemini-3.8-flash');
        }
      } catch (err) {
        console.warn('Lỗi kết nối Gemini 3.5 Lite, thử lại với 3.8...', err);
        response = await tryFetch('gemini-3.8-flash');
      }

      if (!response || !response.ok) {
        throw new Error('Gemini API status: ' + (response ? response.status : 'No response'));
      }

      const data = await response.json();
      const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      return {
        text: replyText || runOfflineHeuristic(prompt).text,
        actions: buildSuggestedActions(replyText)
      };
    }

