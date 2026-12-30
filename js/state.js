// ==========================================
// APP STATE & CLOUD FIRESTORE SYNCHRONIZATION
// ==========================================
    const DEFAULT_STAFF_LIST = [
      { id: 'nv_AF0820', code: 'AF0820', name: 'Ngô Minh Quân', group: 'Cắt cáp', position: 'Cable Cutting Operations & Coordination' },
      { id: 'nv_AF1159', code: 'AF1159', name: 'Phan Minh Tân', group: 'Cắt cáp', position: 'Cable Cutting Calculation Support' },
      { id: 'nv_AF3003', code: 'AF3003', name: 'Trương Thanh Đông', group: 'Cắt cáp', position: 'Cable Cutting Calculation Support' },
      { id: 'nv_AF1156', code: 'AF1156', name: 'Nguyễn Thanh Toàn', group: 'Cắt cáp 4', isLeader: true },
      { id: 'nv_AF1978', code: 'AF1978', name: 'Huỳnh Nguyễn Phát Huy', group: 'Cắt cáp 4' },
      { id: 'nv_AF2010', code: 'AF2010', name: 'Huỳnh Ngọc Phú Hưng', group: 'Cắt cáp 4' },
      { id: 'nv_AF2544', code: 'AF2544', name: 'Phạm Văn Phường', group: 'Cắt cáp 4' },
      { id: 'nv_AF2556', code: 'AF2556', name: 'Tăng Nguyễn Hoàng Phúc', group: 'Cắt cáp 4' },
      { id: 'nv_AF2924', code: 'AF2924', name: 'Nguyễn Minh Thành', group: 'Cắt cáp 4' },
      { id: 'nv_AF3024', code: 'AF3024', name: 'Trần Thanh Phong', group: 'Cắt cáp 4' },
      { id: 'nv_AF3025', code: 'AF3025', name: 'Trần Nguyễn Hoài Ân', group: 'Cắt cáp 4' },
      { id: 'nv_AF3026', code: 'AF3026', name: 'Phạm Huy Hùng', group: 'Cắt cáp 4' },
      { id: 'nv_AF1429', code: 'AF1429', name: 'Hồ Anh Duy', group: 'Cắt cáp 5', isLeader: true },
      { id: 'nv_AF1667', code: 'AF1667', name: 'Trần Quốc Bảo', group: 'Cắt cáp 5' },
      { id: 'nv_AF2473', code: 'AF2473', name: 'Đỗ Anh Phát', group: 'Cắt cáp 5' },
      { id: 'nv_AF2896', code: 'AF2896', name: 'Trần Tấn Đạt', group: 'Cắt cáp 5' },
      { id: 'nv_AF2940', code: 'AF2940', name: 'Đỗ Minh Hiếu', group: 'Cắt cáp 5' },
      { id: 'nv_AF3004', code: 'AF3004', name: 'Nguyễn Hoàng Phúc', group: 'Cắt cáp 5' },
      { id: 'nv_AF3032', code: 'AF3032', name: 'Nguyễn Đình Thành', group: 'Cắt cáp 5' },
      { id: 'nv_AF3133', code: 'AF3133', name: 'Nguyễn Quốc Vinh', group: 'Cắt cáp 5' },
      { id: 'nv_AF3143', code: 'AF3143', name: 'Ngô Trường Giang', group: 'Cắt cáp 5' },
      { id: 'nv_AF0345', code: 'AF0345', name: 'Trần Hoàng Phương', group: 'Cắt cáp 6', isLeader: true },
      { id: 'nv_AF1284', code: 'AF1284', name: 'Nguyễn Nhựt Bảo', group: 'Cắt cáp 6' },
      { id: 'nv_AF2011', code: 'AF2011', name: 'Lê Quốc Thịnh', group: 'Cắt cáp 6' },
      { id: 'nv_AF2472', code: 'AF2472', name: 'Trương Tấn Pháp', group: 'Cắt cáp 6' },
      { id: 'nv_AF2697', code: 'AF2697', name: 'Đặng Anh Nhựt', group: 'Cắt cáp 6' },
      { id: 'nv_AF2892', code: 'AF2892', name: 'Phạm Trường An', group: 'Cắt cáp 6' },
      { id: 'nv_AF2944', code: 'AF2944', name: 'Nguyễn Văn Trường', group: 'Cắt cáp 6' },
      { id: 'nv_AF3023', code: 'AF3023', name: 'Nguyễn Ngọc Toàn', group: 'Cắt cáp 6' },
      { id: 'nv_AF3125', code: 'AF3125', name: 'Nguyễn Hoàng Bảo', group: 'Cắt cáp 6' }
    ];
    window.DEFAULT_STAFF_LIST = DEFAULT_STAFF_LIST;

    let AppState = {
      cableCatalog: [
        { id: 'cc_1', code: 'CABLE-12F-SM', name: 'Cáp 12F Singlemode G657A1', fibers: 12, standard: 'SM G657A1', jacket: 'LSZH' },
        { id: 'cc_2', code: 'CABLE-24F-OM4', name: 'Cáp 24F Multimode OM4 3.0mm', fibers: 24, standard: 'OM4', jacket: 'LSZH' },
        { id: 'cc_3', code: 'CABLE-288F-RIB', name: 'Cáp 288F Ribbon LSZH Trunk', fibers: 288, standard: 'SM G657A1', jacket: 'LSZH' },
        { id: 'cc_4', code: 'CABLE-2F-ZIP', name: 'Cáp 2F Zipcord 2.0mm', fibers: 2, standard: 'SM G657A1', jacket: 'OFNR' }
      ],
      stock: [
        { id: 'st_1', lotId: 'DRUM-2026-001', cableCode: 'CABLE-12F-SM', totalMeters: 50000, allocatedMeters: 22000, date: '2026-10-26', note: 'Cuộn cáp 12F nhận từ kho' },
        { id: 'st_2', lotId: 'DRUM-2026-002', cableCode: 'CABLE-24F-OM4', totalMeters: 20000, allocatedMeters: 0, date: '2026-10-26', note: 'Cuộn cáp 24F OM4' }
      ],
      stockWoBomList: [],
      stockTrash: [],
      staffList: JSON.parse(JSON.stringify(DEFAULT_STAFF_LIST)),
      staffRoster: {},
      wos: [
        { id: 'wo_1', woNumber: '423289', pn: '942-97918-F0156', cableCode: 'CABLE-12F-SM', length: 10, qty: 1000, totalMeters: 10000, cutMeters: 10000, status: 'done', dueDate: '2026-10-27', customer: 'Amphenol', desc: 'JUMPER 12F MPO', line: 'F1' },
        { id: 'wo_2', woNumber: '423290', pn: '942-97919-F0140', cableCode: 'CABLE-288F-RIB', length: 42.7, qty: 10, totalMeters: 427, cutMeters: 0, status: 'pending', dueDate: '2026-10-28', customer: 'ORACLE AMERICA, INC.', desc: 'PIGTAIL, MPO/APC(M) 36x, 288F', line: 'F3.1' },
        { id: 'wo_3', woNumber: '425554', pn: '942-96027-F0010', cableCode: 'CABLE-12F-SM', length: 3, qty: 1000, totalMeters: 3000, cutMeters: 0, status: 'pending', dueDate: '2026-10-29', customer: 'Amphenol', desc: 'JUMPER,16F MPO', line: 'F3.1' },
        { id: 'wo_4', woNumber: '425943', pn: '942-97793-F0300', cableCode: 'CABLE-288F-RIB', length: 91.4, qty: 22, totalMeters: 2010.8, cutMeters: 0, status: 'pending', dueDate: '2026-10-30', customer: 'ORACLE', desc: 'Jumper MPO 192F', line: 'F3.1' }
      ],
      machines: [
        { id: 'm1', name: 'Máy Cắt Cáp Tự Động 01', shifts: { shift1: 8.0, shift2: 8.0, shift3: 8.0 }, shiftHours: 24.0, dailyCapacity: 15000, efficiency: 100, allowedCables: ['ALL'], customRule: '', status: 'running', note: 'Máy cắt tự động chính' },
        { id: 'm2', name: 'Máy Cắt Cáp Tự Động 02', shifts: { shift1: 8.0, shift2: 8.0, shift3: 8.0 }, shiftHours: 24.0, dailyCapacity: 15000, efficiency: 100, allowedCables: ['ALL'], customRule: '', status: 'running', note: 'Máy cắt tự động phụ' }
      ],
      schedule: [
        { id: 'sch_1', machineId: 'm1', dayIndex: 1, shift: 'Ca 1', woNumber: '423289', pn: '942-97918-F0156', cableCode: 'CABLE-12F-SM', meters: 10000, note: 'Đã cắt xong ca 1' },
        { id: 'sch_2', machineId: 'm1', dayIndex: 1, shift: 'Ca 2', woNumber: '423290', pn: '942-97919-F0140', cableCode: 'CABLE-288F-RIB', meters: 427, note: 'Gối đầu (Dùng chung cuộn cáp)' }
      ],
      settings: {
        sheetWO: 'https://docs.google.com/spreadsheets/d/1WD1_Cxdyfvq2FTxfFKw7zfdoxYPkrixx7Bx-F64fOmg/gviz/tq?tqx=out:csv&gid=748285831',
        sheetCutProgress: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRfxHoZdN5l7T8MRBrbp47VhZ0LhnKFbKkLCf3xlw0mEC5esR0PvO_onEvD6SFZs1-pL_FHepnHMvqB/pub?gid=1656936658&single=true&output=csv',
        sheetsOAuthClientId: '',
        sheetCutProgressApi: '',
        aiEngine: 'auto',
        geminiApiKey: '',
        gptProxyUrl: '',
        gptModel: 'gemini-3.5-flash-lite',
        gptProxyToken: '',
        cloudinaryCloudName: '',
        cloudinaryUploadPreset: 'kdpgvmqp',
        cloudinaryFolder: 'web-cat-cap/nhan-cap',
        pinEnabled: false,
        pinValue: '123456',
        autoSyncEnabled: false,
        autoSyncIntervalSec: 300,
        autoSyncOnStartup: false,
        autoBackupEnabled: false,
        autoBackupIntervalHours: 12,
        firebaseEnabled: true,
        firebaseConfig: {
          apiKey: "AIzaSyBikxvFKozy7lM-JYKburIfMv4AMo8M_g0",
          authDomain: "web-cat-cap.firebaseapp.com",
          projectId: "web-cat-cap",
          storageBucket: "web-cat-cap.firebasestorage.app",
          messagingSenderId: "679914415572",
          appId: "1:679914415572:web:8aa84a736cb9a5f58c2241",
          measurementId: "G-PBS3GZVWR8"
        }
      },
      f1SheetData: null,
      bomData: { ...DEFAULT_BOM_DATA },
      currentUser: null,
      accounts: [],
      collapsedMachines: {},
      collapsedShifts: {}
    };

    
    function ensureAppDefaults(seedCutProgress) {
      if (!AppState.bomData || typeof AppState.bomData !== 'object' || Object.keys(AppState.bomData).length === 0) {
        try {
          const cachedBom = localStorage.getItem('cached_bom_data');
          if (cachedBom) {
            const parsedBom = JSON.parse(cachedBom);
            if (parsedBom && Object.keys(parsedBom).length > 0) AppState.bomData = parsedBom;
            else AppState.bomData = { ...DEFAULT_BOM_DATA };
          } else {
            AppState.bomData = { ...DEFAULT_BOM_DATA };
          }
        } catch (e) {
          AppState.bomData = { ...DEFAULT_BOM_DATA };
        }
      }
      if (AppState.cableCatalog && Array.isArray(AppState.cableCatalog)) {
        const existingCodes = new Set(AppState.cableCatalog.map(c => c.code.toUpperCase()));
        DEFAULT_BOM_CABLES.forEach(bc => {
          if (!existingCodes.has(bc.code.toUpperCase())) {
            AppState.cableCatalog.push({ ...bc });
            existingCodes.add(bc.code.toUpperCase());
          }
        });
      }
      if (!Array.isArray(AppState.machines)) {
        AppState.machines = [
          { id: 'm1', name: 'Máy Cắt Cáp Tự Động 01', shifts: { shift1: 8.0, shift2: 8.0, shift3: 8.0 }, shiftHours: 24.0, dailyCapacity: 15000, efficiency: 100, allowedCables: ['ALL'], customRule: '', status: 'running', note: 'Máy cắt tự động chính' },
          { id: 'm2', name: 'Máy Cắt Cáp Tự Động 02', shifts: { shift1: 8.0, shift2: 8.0, shift3: 8.0 }, shiftHours: 24.0, dailyCapacity: 15000, efficiency: 100, allowedCables: ['ALL'], customRule: '', status: 'running', note: 'Máy cắt tự động phụ' }
        ];
      }
      AppState.machines.forEach(m => {
        if (!m.shifts || typeof m.shifts !== 'object') {
          m.shifts = { shift1: 8.0, shift2: 8.0, shift3: 8.0 };
          m.shiftHours = 24.0;
        } else {
          if (m.shifts.shift1 === undefined) m.shifts.shift1 = 8.0;
          if (m.shifts.shift2 === undefined) m.shifts.shift2 = 8.0;
          if (m.shifts.shift3 === undefined) m.shifts.shift3 = 8.0;
          m.shiftHours = (parseFloat(m.shifts.shift1) || 0) + (parseFloat(m.shifts.shift2) || 0) + (parseFloat(m.shifts.shift3) || 0);
        }
        if (m.efficiency === undefined || m.efficiency === null) m.efficiency = 100;
        if (!m.allowedCables || !Array.isArray(m.allowedCables) || m.allowedCables.length === 0) m.allowedCables = ['ALL'];
        if (m.customRule === undefined) m.customRule = '';
      });
      if (!Array.isArray(AppState.stock)) {
        AppState.stock = [
          { id: 'st_1', lotId: 'DRUM-2026-001', cableCode: 'CABLE-12F-SM', totalMeters: 50000, allocatedMeters: 22000, date: '2026-10-26', note: 'Cuộn cáp 12F nhận từ kho' },
          { id: 'st_2', lotId: 'DRUM-2026-002', cableCode: 'CABLE-24F-OM4', totalMeters: 20000, allocatedMeters: 0, date: '2026-10-26', note: 'Cuộn cáp 24F OM4' }
        ];
      }
      if (!Array.isArray(AppState.stockWoBomList)) {
        AppState.stockWoBomList = [];
      }
      if (!Array.isArray(AppState.stockTrash)) {
        AppState.stockTrash = [];
      }
      if (!Array.isArray(AppState.staffList) || AppState.staffList.length === 0) {
        AppState.staffList = JSON.parse(JSON.stringify(DEFAULT_STAFF_LIST));
      }
      if (!AppState.staffRoster || typeof AppState.staffRoster !== 'object' || Array.isArray(AppState.staffRoster)) {
        AppState.staffRoster = {};
      }
      if (!Array.isArray(AppState.wos)) {
        AppState.wos = [
          { id: 'wo_1', woNumber: '423289', pn: '942-97918-F0156', cableCode: 'CABLE-12F-SM', length: 10, qty: 1000, totalMeters: 10000, cutMeters: 10000, status: 'done', dueDate: '2026-10-27', customer: 'Amphenol', desc: 'JUMPER 12F MPO', line: 'F1' },
          { id: 'wo_2', woNumber: '423290', pn: '942-97919-F0140', cableCode: 'CABLE-288F-RIB', length: 42.7, qty: 10, totalMeters: 427, cutMeters: 0, status: 'pending', dueDate: '2026-10-28', customer: 'ORACLE AMERICA, INC.', desc: 'PIGTAIL, MPO/APC(M) 36x, 288F', line: 'F3.1' },
          { id: 'wo_3', woNumber: '425554', pn: '942-96027-F0010', cableCode: 'CABLE-12F-SM', length: 3, qty: 1000, totalMeters: 3000, cutMeters: 0, status: 'pending', dueDate: '2026-10-29', customer: 'Amphenol', desc: 'JUMPER,16F MPO', line: 'F3.1' },
          { id: 'wo_4', woNumber: '425943', pn: '942-97793-F0300', cableCode: 'CABLE-288F-RIB', length: 91.4, qty: 22, totalMeters: 2010.8, cutMeters: 0, status: 'pending', dueDate: '2026-10-30', customer: 'ORACLE', desc: 'Jumper MPO 192F', line: 'F3.1' }
        ];
      }
      if (!AppState.schedule || !Array.isArray(AppState.schedule)) {
        AppState.schedule = [
          { id: 'sch_1', machineId: 'm1', dayIndex: 1, shift: 'Ca 1', woNumber: '423289', pn: '942-97918-F0156', cableCode: 'CABLE-12F-SM', meters: 10000, note: 'Đã cắt xong ca 1' },
          { id: 'sch_2', machineId: 'm1', dayIndex: 1, shift: 'Ca 2', woNumber: '423290', pn: '942-97919-F0140', cableCode: 'CABLE-288F-RIB', meters: 427, note: 'Gối đầu (Dùng chung cuộn cáp)' }
        ];
      }
      if (!AppState.settings) AppState.settings = {};
      if (typeof AppState.settings.firebaseEnabled !== 'boolean') AppState.settings.firebaseEnabled = true;
      if (!AppState.settings.firebaseConfig || !AppState.settings.firebaseConfig.projectId) {
        AppState.settings.firebaseConfig = {
          apiKey: "AIzaSyBikxvFKozy7lM-JYKburIfMv4AMo8M_g0",
          authDomain: "web-cat-cap.firebaseapp.com",
          projectId: "web-cat-cap",
          storageBucket: "web-cat-cap.firebasestorage.app",
          messagingSenderId: "679914415572",
          appId: "1:679914415572:web:8aa84a736cb9a5f58c2241",
          measurementId: "G-PBS3GZVWR8"
        };
      }
      if (!AppState.settings.sheetCutProgress) {
        AppState.settings.sheetCutProgress = DEFAULT_CUT_PROGRESS_URL;
      }
      if (seedCutProgress && typeof applyCutProgressToWos === 'function') {
        applyCutProgressToWos(DEFAULT_CUT_PROGRESS_DATA);
      }
    }
function loadState() {
      let hasSavedWos = false;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            if (Array.isArray(parsed.cableCatalog)) AppState.cableCatalog = parsed.cableCatalog;
            if (Array.isArray(parsed.stock)) AppState.stock = parsed.stock;
            if (Array.isArray(parsed.stockWoBomList)) AppState.stockWoBomList = parsed.stockWoBomList;
            if (Array.isArray(parsed.stockTrash)) AppState.stockTrash = parsed.stockTrash;
            if (Array.isArray(parsed.staffList) && parsed.staffList.length > 0) AppState.staffList = parsed.staffList;
            if (parsed.staffRoster && typeof parsed.staffRoster === 'object' && !Array.isArray(parsed.staffRoster)) AppState.staffRoster = parsed.staffRoster;
            if (Array.isArray(parsed.wos)) {
              AppState.wos = parsed.wos;
              hasSavedWos = true;
            }
            if (typeof parsed.lastSheetSyncTime === 'string') AppState.lastSheetSyncTime = parsed.lastSheetSyncTime;
            if (typeof parsed.lastCutProgressSyncTime === 'string') AppState.lastCutProgressSyncTime = parsed.lastCutProgressSyncTime;
            if (parsed.schedule && Array.isArray(parsed.schedule)) AppState.schedule = parsed.schedule;
            if (parsed.settings) AppState.settings = { ...AppState.settings, ...parsed.settings };
            if (!AppState.settings.sheetCutProgress) { AppState.settings.sheetCutProgress = DEFAULT_CUT_PROGRESS_URL; }
            const NEW_PLAN_URL = 'https://docs.google.com/spreadsheets/d/1WD1_Cxdyfvq2FTxfFKw7zfdoxYPkrixx7Bx-F64fOmg/gviz/tq?tqx=out:csv&gid=748285831';
            if (!AppState.settings.sheetWO || AppState.settings.sheetWO.includes('1ulvF7FM4EJg9ZDjQnw53NoZNB3QH4rkR4A4yyhza2dw') || AppState.settings.sheetWO.includes('814263317')) {
              AppState.settings.sheetWO = NEW_PLAN_URL;
            }
            if (!AppState.settings.firebaseConfig || !AppState.settings.firebaseConfig.projectId) {
              AppState.settings.firebaseConfig = {
                apiKey: "AIzaSyBikxvFKozy7lM-JYKburIfMv4AMo8M_g0",
                authDomain: "web-cat-cap.firebaseapp.com",
                projectId: "web-cat-cap",
                storageBucket: "web-cat-cap.firebasestorage.app",
                messagingSenderId: "679914415572",
                appId: "1:679914415572:web:8aa84a736cb9a5f58c2241",
                measurementId: "G-PBS3GZVWR8"
              };
            }
            if (Array.isArray(parsed.machines)) AppState.machines = parsed.machines;
            if (parsed.cableRates && typeof parsed.cableRates === 'object') AppState.cableRates = parsed.cableRates;
            if (parsed.factoryRules && Array.isArray(parsed.factoryRules)) AppState.factoryRules = parsed.factoryRules;
            if (parsed.aiChatHistory && Array.isArray(parsed.aiChatHistory)) AppState.aiChatHistory = parsed.aiChatHistory;
            if (parsed.collapsedMachines && typeof parsed.collapsedMachines === 'object') AppState.collapsedMachines = parsed.collapsedMachines;
          }
        }
      } catch (e) { console.warn('Lỗi đọc localStorage:', e); }
      // Luôn đặt lại trạng thái hiển thị lịch ca về Hôm Nay khi nạp dữ liệu
      delete AppState.selectedDayIndex;
      delete AppState.weekOffset;
      ensureAppDefaults(!hasSavedWos);
      if (typeof ensureCableRates === 'function') ensureCableRates();
      if (typeof ensureAssistantState === 'function') ensureAssistantState();
      if (typeof checkPinLock === 'function') checkPinLock();
      if (typeof initFirebaseFirestore === 'function') initFirebaseFirestore();
    }
    let isSavingState = false;
    function saveLocalState() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState)); } catch (e) { console.error('Lỗi lưu state:', e); }
    }

    function saveState(skipRender = false) {
      if (isSavingState) return;
      isSavingState = true;
      try {
        saveLocalState();
        if (typeof syncToFirestore === 'function') syncToFirestore();
        if (!skipRender && typeof renderAll === 'function') renderAll();
      } finally {
        isSavingState = false;
      }
    }
    window.saveState = saveState;
    window.saveToStorage = saveState;

    function openBackupModal() {
      if (typeof renderAutoBackupList === 'function') renderAutoBackupList();
      openModal('modalBackup');
    }
    function downloadBackupJSON() {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(AppState, null, 2));
      const dlAnchor = document.createElement('a'); dlAnchor.setAttribute('href', dataStr); dlAnchor.setAttribute('download', `ke_hoach_cat_cap_${new Date().toISOString().split('T')[0]}.json`);
      dlAnchor.click(); showToast('Đã tải file sao lưu về máy!', '📥');
    }
    document.getElementById('fileRestoreInput')?.addEventListener('change', function(e) {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = function(evt) {
        try { const p = JSON.parse(evt.target.result); if (p && (p.stock || p.wos)) { AppState = p; saveState(); closeModal('modalBackup'); showToast('Khôi phục thành công!', '🎉'); } else alert('File không hợp lệ!'); } catch (err) { alert('Lỗi đọc file: ' + err.message); }
      }; reader.readAsText(file);
    });

    // ==========================================
    // AUTO-BACKUP TỰ ĐỘNG (Firebase Firestore + localStorage fallback)
    // ==========================================
    const AUTO_BACKUP_COLLECTION = 'ccp_auto_backups';
    const AUTO_BACKUP_MAX_SLOTS = 5;
    let autoBackupInProgress = false;
    let autoBackupStartupTimer = null;
    let autoBackupTimerGeneration = 0;

    // --- Lấy Firestore db đang dùng (dùng chung với app) ---
    function _getBackupDb() {
      return firestoreDb;
    }

    // --- Lấy danh sách backup (Firestore nếu có, fallback localStorage) ---
    async function getAutoBackups() {
      const db = _getBackupDb();
      const fbEnabled = AppState.settings && AppState.settings.firebaseEnabled;
      if (db && fbEnabled) {
        try {
          const snap = await db.collection(AUTO_BACKUP_COLLECTION)
            .orderBy('timestamp', 'asc').limit(10).get();
          return snap.docs.map(function(d) { return Object.assign({ docId: d.id }, d.data()); });
        } catch (e) {
          console.warn('[AutoBackup] Firestore lỗi, fallback localStorage:', e.message);
        }
      }
      // Fallback: localStorage
      const result = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('ab_ccp_')) {
          try {
            const val = JSON.parse(localStorage.getItem(key));
            if (val && val.timestamp) result.push(Object.assign({ docId: key }, val));
          } catch (e) {}
        }
      }
      return result.sort(function(a, b) { return new Date(a.timestamp) - new Date(b.timestamp); });
    }
    window.getAutoBackups = getAutoBackups;

    // --- Thực hiện backup ---
    async function performAutoBackup(automatic = false) {
      if (autoBackupInProgress || !AppState.machines?.length) return;
      const db = _getBackupDb();
      const useCloud = Boolean(db && AppState.settings?.firebaseEnabled);
      if (useCloud && automatic && typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (useCloud && !workshopServerReady) {
        if (!automatic && typeof showToast === 'function') {
          showToast('Đang chờ tải dữ liệu xưởng từ Firestore. Hãy thử sao lưu lại sau.', '⚠️');
        }
        return;
      }

      autoBackupInProgress = true;
      try {
        const ts = new Date();
        const label = ts.toLocaleDateString('vi-VN') + ' ' + ts.toLocaleTimeString('vi-VN');
        const snapshot = useCloud
          ? {
              ...getSyncableAppState(),
              settings: pickSharedSettings(AppState.settings),
              accounts: Array.isArray(AppState.accounts) ? AppState.accounts : []
            }
          : AppState;
        const backupData = {
          timestamp: ts.toISOString(),
          label: label,
          scheduleCount: AppState.schedule ? AppState.schedule.length : 0,
          machineCount: AppState.machines ? AppState.machines.length : 0,
          data: JSON.stringify(snapshot)
        };

        if (useCloud) {
          const backups = db.collection(AUTO_BACKUP_COLLECTION);
          let docId = 'bk_' + ts.getTime();
          if (automatic) {
            const configuredMs = Math.round(Number(AppState.settings.autoBackupIntervalHours) * 3_600_000);
            const intervalMs = Number.isSafeInteger(configuredMs) && configuredMs > 0 ? configuredMs : 43_200_000;
            const slot = Math.floor(ts.getTime() / intervalMs);
            docId = `bk_auto_${intervalMs}_${slot}`;
            const backupRef = backups.doc(docId);
            const created = await db.runTransaction(async transaction => {
              const existing = await transaction.get(backupRef);
              if (existing.exists) return false;
              transaction.set(backupRef, backupData);
              return true;
            });
            if (!created) return;
          } else {
            await backups.doc(docId).set(backupData);
          }
          // Dọn bản cũ: giữ tối đa MAX_SLOTS
          const allSnap = await backups.orderBy('timestamp', 'asc').get();
          if (allSnap.size > AUTO_BACKUP_MAX_SLOTS) {
            const toDelete = allSnap.docs.slice(0, allSnap.size - AUTO_BACKUP_MAX_SLOTS);
            const batch = db.batch();
            toDelete.forEach(function(d) { batch.delete(d.ref); });
            await batch.commit();
          }
          if (typeof showToast === 'function') showToast('☁️ Đã backup lên Firebase lúc ' + label, '💾');
          console.log('[AutoBackup] Firestore OK:', docId);
        } else {
          // Fallback localStorage
          const existing = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('ab_ccp_')) existing.push(k);
          }
          existing.sort();
          if (existing.length >= AUTO_BACKUP_MAX_SLOTS) {
            localStorage.removeItem(existing[0]);
          }
          localStorage.setItem('ab_ccp_' + ts.getTime(), JSON.stringify(backupData));
          if (typeof showToast === 'function') showToast('💾 Đã backup tự động lúc ' + label, '💾');
          console.log('[AutoBackup] LocalStorage OK');
        }
        if (typeof renderAutoBackupList === 'function') renderAutoBackupList();
      } catch (e) {
        console.error('[AutoBackup] Lỗi backup:', e);
        if (typeof showToast === 'function') showToast('⚠️ Backup thất bại: ' + e.message, '❌');
      } finally {
        autoBackupInProgress = false;
      }
    }
    window.performAutoBackup = performAutoBackup;

    // --- Khôi phục từ backup ---
    async function restoreFromAutoBackup(docId) {
      try {
        if (!confirm('Khôi phục bản backup này?\nDữ liệu hiện tại sẽ bị thay thế!')) return;
        let slot = null;
        const db = _getBackupDb();
        const isLocal = docId.startsWith('ab_ccp_');
        const useCloud = Boolean(db && AppState.settings?.firebaseEnabled && !isLocal);
        if (useCloud) {
          if (!workshopServerReady) {
            alert('Đang chờ tải dữ liệu xưởng từ Firestore. Hãy thử khôi phục lại sau.');
            return;
          }
          const doc = await db.collection(AUTO_BACKUP_COLLECTION).doc(docId).get();
          if (doc.exists) slot = doc.data();
        } else {
          const raw = localStorage.getItem(docId);
          if (raw) slot = JSON.parse(raw);
        }
        if (!slot || !slot.data) { alert('Không tìm thấy dữ liệu backup!'); return; }
        const p = JSON.parse(slot.data);
        if (!p || ![p.machines, p.wos, p.schedule].some(Array.isArray)) {
          alert('Bản sao lưu không chứa dữ liệu xưởng hợp lệ.');
          return;
        }

        const previousSettings = AppState.settings;
        if (useCloud) {
          Object.assign(AppState, readWorkshopData(p));
          AppState.settings = { ...previousSettings, ...pickSharedSettings(p.settings) };
        } else {
          AppState = {
            ...AppState,
            ...p,
            accounts: AppState.accounts,
            currentUser: AppState.currentUser,
            settings: { ...previousSettings, ...p.settings }
          };
        }
        if (previousSettings?.sheetsOAuthClientId !== AppState.settings.sheetsOAuthClientId) {
          window.GoogleSheetsApi?.invalidateAccessToken();
        }
        saveState();
        await saveSharedWorkshopSettings(previousSettings);
        if (typeof setupAutoSyncTimer === 'function') setupAutoSyncTimer();
        setupAutoBackupTimer();
        closeModal('modalBackup');
        if (typeof showToast === 'function') showToast('🎉 Đã khôi phục backup ' + slot.label + '!', '🎉');
      } catch (e) {
        console.error('[AutoBackup] Lỗi restore:', e);
        alert('Lỗi khôi phục: ' + e.message);
      }
    }
    window.restoreFromAutoBackup = restoreFromAutoBackup;

    // --- Xóa 1 bản backup ---
    async function deleteAutoBackup(docId) {
      if (!confirm('Xóa bản backup này?')) return;
      try {
        const db = _getBackupDb();
        const fbEnabled = AppState.settings && AppState.settings.firebaseEnabled;
        if (db && fbEnabled) {
          await db.collection(AUTO_BACKUP_COLLECTION).doc(docId).delete();
        } else {
          localStorage.removeItem(docId);
        }
        if (typeof renderAutoBackupList === 'function') renderAutoBackupList();
      } catch (e) {
        console.error('[AutoBackup] Lỗi xóa:', e);
      }
    }
    window.deleteAutoBackup = deleteAutoBackup;

    // --- Render danh sách backup vào modal ---
    async function renderAutoBackupList() {
      const container = document.getElementById('autoBackupList');
      if (!container) return;
      const fbEnabled = AppState.settings && AppState.settings.firebaseEnabled;
      const srcLabel = (fbEnabled && _getBackupDb()) ? '☁️ Firebase' : '💻 LocalStorage';
      container.innerHTML = '<div class="text-[10px] text-slate-400 text-center py-2 italic">Đang tải từ ' + srcLabel + '...</div>';
      try {
        const backups = (await getAutoBackups()).reverse();
        if (backups.length === 0) {
          container.innerHTML = '<div class="text-xs text-slate-400 dark:text-slate-500 italic text-center py-6">Chưa có bản backup nào.<br><span class="text-[10px]">Nhấn "+ Backup Ngay" để tạo bản đầu tiên.</span></div>';
          return;
        }
        container.innerHTML = backups.map(function(b) {
          const srcIcon = b.docId && b.docId.startsWith('bk_') ? '☁️' : '💻';
          return '<div class="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 gap-2">' +
            '<div class="min-w-0 flex-1">' +
              '<div class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">' + srcIcon + ' ' + b.label + '</div>' +
              '<div class="text-[10px] text-slate-500 dark:text-slate-400 font-mono">' + b.machineCount + ' máy • ' + b.scheduleCount + ' lịch</div>' +
            '</div>' +
            '<div class="flex items-center gap-1 shrink-0">' +
              '<button type="button" onclick="restoreFromAutoBackup(\'' + b.docId + '\')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer transition-colors">↩ Khôi phục</button>' +
              '<button type="button" onclick="deleteAutoBackup(\'' + b.docId + '\')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-rose-50 dark:bg-slate-700 hover:dark:bg-rose-950/40 text-slate-500 hover:text-rose-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600 cursor-pointer transition-colors">🗑</button>' +
            '</div>' +
          '</div>';
        }).join('');
      } catch (e) {
        container.innerHTML = '<div class="text-xs text-rose-500 text-center py-4">Lỗi tải danh sách: ' + e.message + '</div>';
      }
    }
    window.renderAutoBackupList = renderAutoBackupList;

    // --- Khởi động timer ---
    function setupAutoBackupTimer() {
      const generation = ++autoBackupTimerGeneration;
      clearTimeout(autoBackupStartupTimer);
      autoBackupStartupTimer = null;
      if (window._autoBackupInterval) {
        clearInterval(window._autoBackupInterval);
        window._autoBackupInterval = null;
      }
      const enabled = !!(AppState.settings && AppState.settings.autoBackupEnabled);
      const hours = parseFloat((AppState.settings && AppState.settings.autoBackupIntervalHours) || 12);
      if (!enabled || hours <= 0) {
        console.log('[AutoBackup] Tắt backup tự động');
        return;
      }
      const ms = hours * 3600 * 1000;
      console.log('[AutoBackup] Bật backup tự động mỗi ' + hours + 'h lên Firebase');
      window._autoBackupInterval = setInterval(function() {
        if (document.hidden) return;
        if (document.querySelector('.sortable-chosen')) return;
        performAutoBackup(true);
      }, ms);
      // Backup ngay lần đầu nếu hôm nay chưa có
      const scheduleStartupBackup = () => {
        if (generation !== autoBackupTimerGeneration) return;
        autoBackupStartupTimer = setTimeout(() => {
          autoBackupStartupTimer = null;
          performAutoBackup(true);
        }, 4000);
      };
      getAutoBackups().then(function(backups) {
        const today = new Date().toDateString();
        const hasToday = backups.some(function(b) { return new Date(b.timestamp).toDateString() === today; });
        if (!hasToday) scheduleStartupBackup();
      }).catch(scheduleStartupBackup);
    }
    window.setupAutoBackupTimer = setupAutoBackupTimer;

    // ==========================================
    // ĐỒNG BỘ ĐÁM MÂY FIREBASE FIRESTORE (REAL-TIME)
    // ==========================================
    let firestoreDb = null;
    let firestoreUnsubscribe = null;
    let isRemoteUpdate = false;
    let workshopServerReady = false;
    let workshopStateBaseline;
    let workshopHasSharedSettings = false;
    let pendingWorkshopWrites = [];
    let workshopPendingStorageKey;
    let workshopWriteInFlight = false;
    let workshopRetryTimer;
    let workshopConnectionVersion = 0;

    const WORKSHOP_FIELDS = [
      'stock', 'stockWoBomList', 'stockTrash', 'staffList', 'staffRoster', 'cableCatalog', 'wos', 'schedule', 'machines', 'factoryRules', 'cableRates',
      'lastSheetSyncTime', 'lastCutProgressSyncTime'
    ];
    const SHARED_SETTINGS_TYPES = {
      sheetWO: 'string',
      sheetCutProgress: 'string',
      sheetsOAuthClientId: 'string',
      sheetCutProgressApi: 'string',
      autoSyncEnabled: 'boolean',
      autoSyncIntervalSec: 'number',
      autoSyncOnStartup: 'boolean',
      autoBackupEnabled: 'boolean',
      autoBackupIntervalHours: 'number',
      aiEngine: 'string',
      gptProxyUrl: 'string',
      gptModel: 'string',
      cloudinaryCloudName: 'string',
      cloudinaryUploadPreset: 'string',
      cloudinaryFolder: 'string'
    };

    function pickSharedSettings(settings) {
      const result = {};
      for (const [key, type] of Object.entries(SHARED_SETTINGS_TYPES)) {
        const value = settings?.[key];
        if (typeof value !== type) continue;
        if (type === 'number' && (!Number.isFinite(value) || value < 0)) continue;
        result[key] = value;
      }
      return result;
    }

    function readWorkshopData(data) {
      const result = {};
      for (const key of WORKSHOP_FIELDS) {
        const value = data[key];
        if ((key === 'cableRates' || key === 'staffRoster') ? value && typeof value === 'object' && !Array.isArray(value)
          : key.startsWith('last') ? typeof value === 'string' : Array.isArray(value)) {
          result[key] = value;
        }
      }
      return result;
    }

    function captureWorkshopData() {
      return JSON.parse(JSON.stringify(readWorkshopData(AppState)));
    }

    function updateWorkshopSettingsEffects(previous, startup = false) {
      const current = AppState.settings;
      if (previous.sheetsOAuthClientId !== current.sheetsOAuthClientId) {
        window.GoogleSheetsApi?.invalidateAccessToken();
      }

      if (startup || previous.autoSyncEnabled !== current.autoSyncEnabled ||
          previous.autoSyncIntervalSec !== current.autoSyncIntervalSec) {
        if (typeof setupAutoSyncTimer === 'function') setupAutoSyncTimer();
      }
      if (startup || previous.autoBackupEnabled !== current.autoBackupEnabled ||
          previous.autoBackupIntervalHours !== current.autoBackupIntervalHours) {
        if (typeof setupAutoBackupTimer === 'function') setupAutoBackupTimer();
      }
      if (startup && current.autoSyncOnStartup && typeof syncGoogleSheet === 'function') {
        setTimeout(() => syncGoogleSheet(false), 800);
      }
    }

    function mergeWorkshopWrites(serverData, writes) {
      const updated = { ...serverData };
      const patch = {};
      let settings = pickSharedSettings(updated.sharedSettings);
      for (const write of writes) {
        if (write.fields) {
          const updatedFields = window.WorkshopSync.applyChanges(updated, write.fields);
          Object.assign(updated, updatedFields);
          Object.assign(patch, updatedFields);
        }
        if (write.settings) {
          const next = { ...write.settings.seed, ...settings, ...write.settings.edits };
          if (Object.keys(next).some(key => settings[key] !== next[key])) patch.sharedSettings = next;
          settings = next;
        }
      }
      return patch;
    }

    function setWorkshopStatus(message, color) {
      const status = document.getElementById('dbSyncStatusText');
      const dot = document.getElementById('dbSyncStatusDot');
      if (status) status.textContent = message;
      if (dot) dot.className = 'inline-block w-2 h-2 rounded-full ' + color;
    }

    function rememberWorkshopWrites() {
      try {
        if (pendingWorkshopWrites.length) {
          sessionStorage.setItem(workshopPendingStorageKey, JSON.stringify(pendingWorkshopWrites));
        } else {
          sessionStorage.removeItem(workshopPendingStorageKey);
        }
      } catch (error) {}
    }

    function enqueueWorkshopWrite(write) {
      pendingWorkshopWrites.push(write);
      rememberWorkshopWrites();
      flushWorkshopWrites();
    }

    function flushWorkshopWrites(initialize = false) {
      const db = firestoreDb;
      const version = workshopConnectionVersion;
      if (!db || !workshopServerReady || workshopWriteInFlight ||
          (!initialize && pendingWorkshopWrites.length === 0)) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setWorkshopStatus('Firestore: Còn thay đổi chưa lên mây', 'bg-amber-500');
        return;
      }

      const writes = pendingWorkshopWrites.slice();
      const fallback = captureWorkshopData();
      const docRef = db.collection('cutting_workshop').doc('app_state');
      workshopWriteInFlight = true;
      clearTimeout(workshopRetryTimer);
      setWorkshopStatus('Firestore: Đang lưu thay đổi…', 'bg-amber-500');

      db.runTransaction(async transaction => {
        const snapshot = await transaction.get(docRef);
        const initial = snapshot.exists ? snapshot.data() : fallback;
        const patch = mergeWorkshopWrites(initial, writes);
        const data = snapshot.exists ? patch : { ...initial, ...patch };
        if (Object.keys(data).length === 0) return;
        const payload = { ...data, updatedAt: new Date().toISOString() };
        if (snapshot.exists) transaction.update(docRef, payload);
        else transaction.set(docRef, payload);
      }).then(() => {
        if (version !== workshopConnectionVersion) return;
        pendingWorkshopWrites.splice(0, writes.length);
        rememberWorkshopWrites();
        workshopWriteInFlight = false;
        if (pendingWorkshopWrites.length) flushWorkshopWrites();
        else setWorkshopStatus('Firestore: Real-time ✓', 'bg-emerald-500 animate-pulse');
      }).catch(error => {
        if (version !== workshopConnectionVersion) return;
        workshopWriteInFlight = false;
        console.warn('Không lưu được thay đổi Firestore:', error);
        setWorkshopStatus('Firestore: Còn thay đổi chưa lên mây', 'bg-amber-500');
        if (error.code !== 'permission-denied' && error.code !== 'unauthenticated') {
          workshopRetryTimer = setTimeout(() => flushWorkshopWrites(initialize), 5000);
        }
      });
    }

    function saveSharedWorkshopSettings(previousSettings, editedSettings = AppState.settings) {
      const edited = pickSharedSettings(editedSettings);
      const previous = pickSharedSettings(previousSettings);
      const active = pickSharedSettings(AppState.settings);
      const edits = Object.fromEntries(Object.entries(edited).filter(([key, value]) => value !== previous[key]));
      Object.assign(AppState.settings, edits);
      if (firestoreDb && (!workshopHasSharedSettings || Object.keys(edits).length > 0)) {
        enqueueWorkshopWrite({ settings: { seed: edited, edits } });
      }
      updateWorkshopSettingsEffects(active);
    }

    function applyWorkshopSnapshot(doc) {
      if (doc.metadata?.hasPendingWrites) return;
      if (doc.metadata?.fromCache) {
        if (workshopServerReady && !workshopWriteInFlight) {
          setWorkshopStatus('Firestore: Đang dùng dữ liệu đã lưu', 'bg-amber-500');
        }
        return;
      }
      const first = !workshopServerReady;
      workshopServerReady = true;
      const server = doc.exists ? doc.data() : {};
      const previousSettings = pickSharedSettings(AppState.settings);
      workshopHasSharedSettings = Object.keys(pickSharedSettings(server.sharedSettings)).length > 0;
      const effective = { ...server, ...mergeWorkshopWrites(server, pendingWorkshopWrites) };

      isRemoteUpdate = true;
      try {
        Object.assign(AppState, readWorkshopData(effective));
        Object.assign(AppState.settings, pickSharedSettings(effective.sharedSettings));
        if (typeof renderAll === 'function') renderAll();
        workshopStateBaseline = captureWorkshopData();
        saveLocalState();
      } finally {
        isRemoteUpdate = false;
      }
      if (!workshopWriteInFlight && pendingWorkshopWrites.length === 0) {
        setWorkshopStatus('Firestore: Real-time ✓', 'bg-emerald-500 animate-pulse');
      }
      updateWorkshopSettingsEffects(previousSettings, first);
      flushWorkshopWrites(!doc.exists);
    }

    window.addEventListener('online', () => flushWorkshopWrites());

    function initFirebaseFirestore() {
      const fbConfig = AppState.settings?.firebaseConfig;
      const isEnabled = AppState.settings?.firebaseEnabled;
      const statusEl = document.getElementById('dbSyncStatusText');
      const dotEl = document.getElementById('dbSyncStatusDot');

      if (!isEnabled || !fbConfig || !fbConfig.projectId) {
        if (firestoreUnsubscribe) { firestoreUnsubscribe(); firestoreUnsubscribe = null; }
        if (window.firestoreBomUnsubscribe) { window.firestoreBomUnsubscribe(); window.firestoreBomUnsubscribe = null; }
        if (window.firestoreAccountsUnsubscribe) { window.firestoreAccountsUnsubscribe(); window.firestoreAccountsUnsubscribe = null; }
        clearTimeout(workshopRetryTimer);
        workshopConnectionVersion++;
        firestoreDb = null;
        workshopServerReady = false;
        workshopHasSharedSettings = false;
        workshopWriteInFlight = false;
        pendingWorkshopWrites = [];
        workshopPendingStorageKey = null;
        if (statusEl) statusEl.textContent = 'Offline LocalStorage';
        if (dotEl) dotEl.className = 'inline-block w-2 h-2 rounded-full bg-slate-400';
        return;
      }

      try {
        if (typeof firebase === 'undefined') {
          console.warn('Firebase SDK chưa được tải');
          return;
        }

        const defaultApp = firebase.apps?.find(app => app.name === '[DEFAULT]');
        const selectedApp = firebase.apps?.find(app => app.options?.projectId === fbConfig.projectId);
        const app = selectedApp || (defaultApp
          ? firebase.initializeApp(fbConfig, 'workshop-' + fbConfig.projectId)
          : firebase.initializeApp(fbConfig));
        const db = app.firestore();
        if (db === firestoreDb && firestoreUnsubscribe) return;

        clearTimeout(workshopRetryTimer);
        const version = ++workshopConnectionVersion;
        firestoreDb = db;
        workshopServerReady = false;
        workshopHasSharedSettings = false;
        workshopWriteInFlight = false;
        pendingWorkshopWrites = [];
        workshopPendingStorageKey = STORAGE_KEY + ':pending:' + fbConfig.projectId;
        try {
          const storedWrites = JSON.parse(sessionStorage.getItem(workshopPendingStorageKey));
          if (Array.isArray(storedWrites)) pendingWorkshopWrites = storedWrites;
        } catch (error) {}
        workshopStateBaseline = captureWorkshopData();

        try {
          firestoreDb.enablePersistence({ synchronizeTabs: true }).catch(err => {
            console.warn('Firestore persistence warning:', err.code);
          });
        } catch (e) {}

        if (statusEl) statusEl.textContent = 'Firestore: Đang kết nối...';
        if (dotEl) dotEl.className = 'inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse';

        const docRef = firestoreDb.collection('cutting_workshop').doc('app_state');
        const bomDocRef = firestoreDb.collection('cutting_workshop').doc('bom_catalog');
        const accountsDocRef = firestoreDb.collection('cutting_workshop').doc('accounts');

        if (firestoreUnsubscribe) firestoreUnsubscribe();
        if (window.firestoreBomUnsubscribe) window.firestoreBomUnsubscribe();
        if (window.firestoreAccountsUnsubscribe) window.firestoreAccountsUnsubscribe();

        window.firestoreAccountsUnsubscribe = accountsDocRef.onSnapshot({ includeMetadataChanges: true }, accDoc => {
          if (accDoc.exists && accDoc.data() && Array.isArray(accDoc.data().accounts)) {
            let cloudAccounts = accDoc.data().accounts;
            let needsCloudFix = false;
            cloudAccounts.forEach(acc => {
              const cleaned = (typeof sanitizeMojibakeName === 'function') 
                ? sanitizeMojibakeName(acc.name, acc.role, acc.username) 
                : (acc.username === 'admin' ? 'Quản Lý Xưởng' : (acc.username === 'operator' ? 'Operator Xưởng Cắt' : acc.name));
              if (cleaned !== acc.name) {
                acc.name = cleaned;
                needsCloudFix = true;
              }
            });
            AppState.accounts = cloudAccounts;
            try { localStorage.setItem('cutting_accounts', JSON.stringify(AppState.accounts)); } catch (e) {}
            if (needsCloudFix && !accDoc.metadata?.fromCache) {
              accountsDocRef.set({
                updatedAt: new Date().toISOString(),
                accounts: cloudAccounts
              }, { merge: true }).catch(err => console.warn('Lỗi ghi đè accounts sạch lên Firestore:', err));
            }
            if (AppState.currentUser) {
              const fresh = AppState.accounts.find(a => (a.username || '').toLowerCase() === (AppState.currentUser.username || '').toLowerCase());
              if (fresh) {
                if (fresh.status === 'locked') {
                  logoutUser();
                  showToast('Tài khoản của bạn đã bị Admin khóa.', '⚠️');
                } else {
                  let changed = false;
                  if (fresh.role !== AppState.currentUser.role) {
                    AppState.currentUser.role = fresh.role;
                    changed = true;
                  }
                  const freshGroup = fresh.role === 'leader' ? String(fresh.leaderGroup || '').trim() : '';
                  if (freshGroup !== (AppState.currentUser.leaderGroup || '')) {
                    AppState.currentUser.leaderGroup = freshGroup;
                    changed = true;
                  }
                  const safeFreshName = (typeof sanitizeMojibakeName === 'function') 
                    ? sanitizeMojibakeName(fresh.name, fresh.role, fresh.username)
                    : fresh.name;
                  if (safeFreshName && safeFreshName !== AppState.currentUser.name) {
                    AppState.currentUser.name = safeFreshName;
                    changed = true;
                  }
                  if (changed) {
                    try { localStorage.setItem('cutting_current_user', JSON.stringify(AppState.currentUser)); } catch (e) {}
                    applyUserRole(AppState.currentUser);
                    if (typeof renderRoster === 'function') renderRoster();
                  }
                }
              }
            }
            if (document.getElementById('modalAccountManager') && !document.getElementById('modalAccountManager').classList.contains('hidden')) {
              renderAccountListTable();
            }
          } else {
            if (accDoc.metadata?.fromCache) return;
            const fallbackAccounts = (AppState.accounts && AppState.accounts.length)
              ? AppState.accounts
              : ((typeof DEFAULT_ACCOUNTS !== 'undefined') ? DEFAULT_ACCOUNTS : [
                  { username: 'admin', name: 'Quản Lý Xưởng', password: '123', role: 'admin', status: 'active', createdAt: '2026-01-01' },
                  { username: 'operator', name: 'Operator Xưởng Cắt', password: '123', role: 'worker', status: 'active', createdAt: '2026-01-01' }
                ]);
            firestoreDb.runTransaction(async transaction => {
              const snap = await transaction.get(accountsDocRef);
              if (snap.exists && Array.isArray(snap.data()?.accounts)) return;
              transaction.set(accountsDocRef, {
                updatedAt: new Date().toISOString(),
                accounts: fallbackAccounts
              }, { merge: true });
            }).catch(e => console.warn('Không thể tạo accounts doc:', e));
          }
        }, err => console.warn('Lỗi đồng bộ accounts:', err));

        window.firestoreBomUnsubscribe = bomDocRef.onSnapshot({ includeMetadataChanges: true }, bomDoc => {
          if (bomDoc.exists && bomDoc.data() && bomDoc.data().items) {
            AppState.bomData = bomDoc.data().items;
            try { localStorage.setItem('cached_bom_data', JSON.stringify(AppState.bomData)); } catch (e) {}
            updateBomBadges();
            renderAll();
          } else {
            if (bomDoc.metadata?.fromCache) return;
            const fallbackItems = AppState.bomData || DEFAULT_BOM_DATA;
            firestoreDb.runTransaction(async transaction => {
              const snap = await transaction.get(bomDocRef);
              if (snap.exists && snap.data()?.items) return;
              transaction.set(bomDocRef, {
                updatedAt: new Date().toISOString(),
                totalCount: Object.keys(fallbackItems).length,
                items: fallbackItems
              }, { merge: true });
            }).catch(e => console.warn('Không thể tạo bom_catalog:', e));
          }
        }, err => console.warn('Lỗi đồng bộ bom_catalog:', err));

        firestoreUnsubscribe = docRef.onSnapshot({ includeMetadataChanges: true }, doc => {
          if (version === workshopConnectionVersion) applyWorkshopSnapshot(doc);
        }, err => {
          if (version !== workshopConnectionVersion) return;
          console.error('Firestore snapshot error:', err);
          if (statusEl) statusEl.textContent = 'Firestore: Lỗi kết nối';
          if (dotEl) dotEl.className = 'inline-block w-2 h-2 rounded-full bg-rose-500';
        });

      } catch (err) {
        console.error('Lỗi khởi tạo Firebase:', err);
        if (statusEl) statusEl.textContent = 'Firestore: Lỗi cấu hình';
        if (dotEl) dotEl.className = 'inline-block w-2 h-2 rounded-full bg-rose-500';
      }
    }

    function getSyncableAppState() {
      return {
        ...readWorkshopData(AppState),
        updatedAt: new Date().toISOString()
      };
    }

    function syncToFirestore() {
      if (!firestoreDb || isRemoteUpdate) return;
      const current = captureWorkshopData();
      const fields = window.WorkshopSync.changes(workshopStateBaseline, current);
      workshopStateBaseline = current;
      if (Object.keys(fields).length === 0) return;
      enqueueWorkshopWrite({ fields });
    }

    function toggleFirebaseConfigFields(enabled) {
      const box = document.getElementById('firebaseConfigBox');
      if (box) {
        if (enabled) box.classList.remove('opacity-50', 'pointer-events-none');
        else box.classList.add('opacity-50', 'pointer-events-none');
      }
    }

    function parseFirebaseConfigPaste() {
      const text = (document.getElementById('inputFirebaseSnippet')?.value || '').trim();
      if (!text) {
        alert('Vui lòng dán đoạn mã cấu hình từ Firebase Console vào ô trước!');
        return;
      }
      try {
        const apiKeyMatch = text.match(/apiKey\s*:\s*["']([^"']+)["']/i);
        const projectIdMatch = text.match(/projectId\s*:\s*["']([^"']+)["']/i);
        const authDomainMatch = text.match(/authDomain\s*:\s*["']([^"']+)["']/i);
        const storageBucketMatch = text.match(/storageBucket\s*:\s*["']([^"']+)["']/i);
        const messagingSenderIdMatch = text.match(/messagingSenderId\s*:\s*["']([^"']+)["']/i);
        const appIdMatch = text.match(/appId\s*:\s*["']([^"']+)["']/i);

        if (projectIdMatch && projectIdMatch[1]) document.getElementById('inputFbProjectId').value = projectIdMatch[1];
        if (apiKeyMatch && apiKeyMatch[1]) document.getElementById('inputFbApiKey').value = apiKeyMatch[1];

        if (!AppState.settings.firebaseConfig) AppState.settings.firebaseConfig = {};
        if (apiKeyMatch) AppState.settings.firebaseConfig.apiKey = apiKeyMatch[1];
        if (projectIdMatch) AppState.settings.firebaseConfig.projectId = projectIdMatch[1];
        if (authDomainMatch) AppState.settings.firebaseConfig.authDomain = authDomainMatch[1];
        if (storageBucketMatch) AppState.settings.firebaseConfig.storageBucket = storageBucketMatch[1];
        if (messagingSenderIdMatch) AppState.settings.firebaseConfig.messagingSenderId = messagingSenderIdMatch[1];
        if (appIdMatch) AppState.settings.firebaseConfig.appId = appIdMatch[1];

        showToast('Đã trích xuất cấu hình Firebase thành công!', '⚡');
      } catch (err) {
        alert('Lỗi trích xuất: ' + err.message);
      }
    }

    async function testAndPushFirestore() {
      const pid = document.getElementById('inputFbProjectId').value.trim();
      const akey = document.getElementById('inputFbApiKey').value.trim();
      const statusLbl = document.getElementById('fbTestStatus');

      if (!pid || !akey) {
        alert('Vui lòng nhập hoặc dán Project ID và API Key trước!');
        return;
      }

      if (!AppState.settings.firebaseConfig) AppState.settings.firebaseConfig = {};
      AppState.settings.firebaseConfig.projectId = pid;
      AppState.settings.firebaseConfig.apiKey = akey;
      AppState.settings.firebaseEnabled = true;
      document.getElementById('checkFirebaseEnabled').checked = true;

      if (statusLbl) statusLbl.textContent = '⏳ Đang kết nối thử nghiệm...';

      try {
        const data = getSyncableAppState();
        initFirebaseFirestore();
        const db = firestoreDb;
        if (!db) throw new Error('Không khởi tạo được kết nối Firebase.');
        await db.collection('cutting_workshop').doc('app_state').set(data, { merge: true });

        saveState();
        if (statusLbl) statusLbl.innerHTML = '<span class="text-emerald-600 font-bold">✓ Đã kết nối & đẩy dữ liệu thành công!</span>';
        showToast('Đã kết nối Firestore và đẩy toàn bộ dữ liệu lên đám mây!', '🚀');
      } catch (err) {
        console.error('Lỗi test Firestore:', err);
        if (statusLbl) statusLbl.innerHTML = `<span class="text-rose-600 font-bold">Lỗi: ${err.message}</span>`;
        alert('Kết nối thất bại: ' + err.message + '\n\nHãy đảm bảo bạn đã tạo Firestore Database trên Firebase Console và cấu hình Rules cho phép đọc/ghi.');
      }
    }

    
