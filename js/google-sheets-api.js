(function () {
  'use strict';

  const READ_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
  const API_ROOT = 'https://sheets.googleapis.com/v4/spreadsheets/';
  let cachedToken = null;
  let pendingAuthorization = null;

  function parseSource(value) {
    let url;
    try {
      url = new URL(value);
    } catch {
      throw new Error('Cần đường dẫn đến tab trong Google Sheets gốc.');
    }

    const match = url.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/);
    if (url.protocol !== 'https:' || url.host !== 'docs.google.com' || !match || match[1] === 'e') {
      throw new Error('Cần đường dẫn đến tab trong Google Sheets gốc thay cho link CSV xuất bản.');
    }

    const gid = new URLSearchParams(url.hash.slice(1)).get('gid') ?? url.searchParams.get('gid');
    if (!/^\d+$/.test(gid ?? '') || !Number.isSafeInteger(Number(gid))) {
      throw new Error('Hãy mở đúng tab trong Google Sheets rồi sao chép đường dẫn có gid.');
    }
    return { spreadsheetId: match[1], sheetId: Number(gid) };
  }

  function invalidateAccessToken(accessToken) {
    if (!accessToken || cachedToken?.value === accessToken) cachedToken = null;
    if (!accessToken) pendingAuthorization = null;
  }

  async function getAccessToken(clientId, { interactive = false } = {}) {
    const id = String(clientId ?? '').trim();
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) {
      throw new Error('Cần OAuth Client ID loại Web application trong Cài đặt.');
    }
    if (cachedToken?.clientId === id && cachedToken.expiresAt > Date.now() + 15_000) {
      return cachedToken.value;
    }
    if (!interactive) throw new Error('Hãy bấm Đồng bộ để kết nối lại với Google.');
    if (pendingAuthorization?.clientId === id) return pendingAuthorization.promise;

    if (window.location.protocol === 'file:') {
      throw new Error('Hãy mở web qua địa chỉ đã đăng ký với Google để kết nối tài khoản.');
    }
    const oauth = window.google?.accounts?.oauth2;
    if (!oauth) throw new Error('Chưa tải được kết nối Google. Hãy thử đồng bộ lại.');

    const request = { clientId: id };
    pendingAuthorization = request;
    request.promise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Đã hết thời gian kết nối Google.')), 120_000);
      function fail(message) {
        clearTimeout(timer);
        reject(new Error(message));
      }

      try {
        const client = oauth.initTokenClient({
          client_id: id,
          scope: READ_SCOPE,
          include_granted_scopes: false,
          callback: (response) => {
            const expiresIn = Number(response?.expires_in);
            if (!response?.access_token || !Number.isFinite(expiresIn) || expiresIn <= 0 ||
                !oauth.hasGrantedAllScopes(response, READ_SCOPE)) {
              fail('Google chưa cấp quyền đọc bảng. Hãy chọn tài khoản có quyền đọc và thử lại.');
              return;
            }
            clearTimeout(timer);
            resolve({ clientId: id, value: response.access_token, expiresAt: Date.now() + expiresIn * 1000 });
          },
          error_callback: (error) => {
            fail(error?.type === 'popup_failed_to_open'
              ? 'Trình duyệt chưa mở được cửa sổ Google. Hãy cho phép cửa sổ bật lên và thử lại.'
              : 'Kết nối Google chưa hoàn tất. Hãy bấm Đồng bộ để thử lại.');
          }
        });
        client.requestAccessToken({ prompt: 'select_account' });
      } catch {
        fail('Không mở được kết nối Google. Kiểm tra OAuth Client ID và địa chỉ web đã đăng ký.');
      }
    }).then((token) => {
      if (pendingAuthorization !== request) throw new Error('Kết nối Google đã thay đổi. Hãy đồng bộ lại.');
      cachedToken = token;
      return token.value;
    }).finally(() => {
      if (pendingAuthorization === request) pendingAuthorization = null;
    });
    return request.promise;
  }

  async function fetchSheetJson(url, accessToken, signal) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal
    });
    if (response.ok) return response.json();
    if (response.status === 401) {
      invalidateAccessToken(accessToken);
      throw new Error('Quyền kết nối Google đã hết hạn. Hãy bấm Đồng bộ để kết nối lại.');
    }
    if (response.status === 403) {
      const body = await response.json().catch(() => null);
      if (body?.error?.details?.some((detail) => detail.reason === 'SERVICE_DISABLED')) {
        throw new Error('Cần bật Google Sheets API trong dự án Google Cloud.');
      }
      throw new Error('Tài khoản Google chưa có quyền đọc bảng.');
    }
    if (response.status === 404) throw new Error('Google không tìm thấy bảng. Hãy kiểm tra đường dẫn và quyền đọc.');
    if (response.status === 429) throw new Error('Đã chạm hạn mức Google Sheets. Hãy thử lại sau một phút.');
    throw new Error(`Google Sheets trả lỗi ${response.status}.`);
  }

  function columnLabel(columnNumber) {
    let label = '';
    for (let remaining = columnNumber; remaining > 0; remaining = Math.floor((remaining - 1) / 26)) {
      label = String.fromCharCode(65 + (remaining - 1) % 26) + label;
    }
    return label;
  }

  async function readRows({ spreadsheetId, sheetId }, accessToken, endColumnIndex) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const endpoint = API_ROOT + encodeURIComponent(spreadsheetId);
      // Resolve the original tab ID on every sync so a renamed tab is still read correctly.
      const fields = encodeURIComponent('sheets(properties(sheetId,title,gridProperties(columnCount)))');
      const metadata = await fetchSheetJson(`${endpoint}?fields=${fields}`, accessToken, controller.signal);
      const tab = metadata.sheets?.find(({ properties }) => properties?.sheetId === sheetId)?.properties;
      if (!tab?.title) throw new Error('Google không tìm thấy tab. Hãy sao chép lại đường dẫn khi đang mở tab cần đọc.');

      const tabTitle = `'${tab.title.replaceAll("'", "''")}'`;
      const sheetColumnCount = tab.gridProperties?.columnCount ?? endColumnIndex;
      const maxColumn = Math.min(endColumnIndex, sheetColumnCount);
      const range = Number.isInteger(maxColumn) && maxColumn > 0 ? `${tabTitle}!A:${columnLabel(maxColumn)}` : tabTitle;
      const url = `${endpoint}/values/${encodeURIComponent(range)}?majorDimension=ROWS&valueRenderOption=FORMATTED_VALUE`;
      const data = await fetchSheetJson(url, accessToken, controller.signal);
      if (data.values !== undefined && !Array.isArray(data.values)) {
        throw new Error('Google Sheets trả dữ liệu không hợp lệ.');
      }
      return (data.values ?? []).map((row) => row.map((value) => String(value ?? '')));
    } catch (error) {
      if (controller.signal.aborted) throw new Error('Hết thời gian chờ Google Sheets. Hãy thử lại.');
      if (error instanceof TypeError || error instanceof SyntaxError) {
        throw new Error('Không đọc được dữ liệu từ Google Sheets. Hãy thử lại.');
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  window.GoogleSheetsApi = { parseSource, getAccessToken, invalidateAccessToken, readRows };
})();
