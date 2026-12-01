/**
 * HOJA 叫貨系統 — Google Apps Script 後台（v1.0）
 * 搭配試算表「HOJA 叫貨資料庫」，兩張工作表：
 *   「叫貨紀錄」：每次送出的叫貨單一列（時間戳、店別、廠商、叫貨人、品項 JSON、品項數、預估金額）
 *   「par設定」 ：每店每廠商每品項的基準庫存量（store, vendor, item, unit, par）
 *
 * 部署步驟（詳見同目錄 README-部署.md）：
 *   1. 新建試算表「HOJA 叫貨資料庫」→ 擴充功能 → Apps Script → 貼上本檔案。
 *   2. 專案設定 → 指令碼屬性：新增 ORDER_PIN（店長管理密碼，自行設定，勿寫進程式碼）。
 *   3. 執行 setupSheet() 建表頭；把 order-data.json 的內容貼進 SEED_JSON（見 setupSeed 註解）後執行 setupSeed()。
 *   4. 部署 → 新增部署 → 網頁應用程式：執行身分＝我、存取權＝所有人 → 取得 /exec 網址，
 *      填回三個叫貨頁面的 EXEC_URL。
 *
 * 介面（比照每日結帳工具 v3 風格）：
 *   GET  ?type=par&store=一店            → { ok:true, par:[{vendor,vendorName,item,unit,par}...] }（免 pin，員工流程要用）
 *   GET  ?pin=<ORDER_PIN>                → { ok:true, auth:true, orders:[...最近 200 筆叫貨紀錄...] }
 *   GET  （無 pin）                      → { ok:true, auth:false }
 *   POST {type:"order", store, vendor, vendorName, orderedBy, items:[{item,unit,qty,price}], estTotal}
 *                                        → 免 pin（廚房員工每日流程），附加一列到「叫貨紀錄」
 *   POST {type:"par", pin, store, rows:[{vendor,item,unit,par}]} → 驗 pin，同店+廠商+品項覆蓋更新 par
 *   GET/POST 皆支援 ?callback= JSONP（前端跨網域讀取用）。
 */
var ORDER_SHEET = "叫貨紀錄";
var PAR_SHEET = "par設定";
var ORDER_HEADERS = ["submittedAt", "store", "vendor", "vendorName", "orderedBy", "itemsJSON", "itemCount", "estTotal"];
var PAR_HEADERS = ["store", "vendor", "item", "unit", "par"];
var ORDER_TEXT_COLS = [0]; /* submittedAt 以純文字寫入 */

function getSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
  }
  return sh;
}

/** 初次設定：建立兩張工作表與表頭（可重複執行，不會清資料） */
function setupSheet() {
  getSheet_(ORDER_SHEET, ORDER_HEADERS);
  getSheet_(PAR_SHEET, PAR_HEADERS);
}

/**
 * 種子資料：把本機 order-data.json 的 stores 內容貼到 SEED_JSON（物件），執行一次。
 * 格式： { "一店": { "vendors": [ { "code":"PM", "items":[{"item":"...","unit":"lb","par":10}, ...] }, ... ] }, ... }
 * 已存在的（店+廠商+品項）列會更新 par，不會重複新增。
 */
var SEED_JSON = null; /* ← 部署時貼上 order-data.json 的 stores 物件 */
function setupSeed() {
  if (!SEED_JSON) throw new Error("SEED_JSON 尚未填入：請先把 order-data.json 的 stores 物件貼到 Code.gs 的 SEED_JSON。");
  var sh = getSheet_(PAR_SHEET, PAR_HEADERS);
  var rows = [];
  Object.keys(SEED_JSON).forEach(function(store) {
    (SEED_JSON[store].vendors || []).forEach(function(v) {
      (v.items || []).forEach(function(it) {
        rows.push({ store: store, vendor: v.code || v.name || "", item: it.item, unit: it.unit || "", par: it.par });
      });
    });
  });
  upsertPar_(sh, rows);
  return rows.length;
}

function writeRow_(sh, rowIdx, row, textCols) {
  (textCols || []).forEach(function(c) {
    sh.getRange(rowIdx, c + 1).setNumberFormat("@");
  });
  sh.getRange(rowIdx, 1, 1, row.length).setValues([row]);
}

/* par 覆蓋更新：key = store + vendor + item */
function upsertPar_(sh, rows) {
  var last = sh.getLastRow();
  var index = {};
  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 3).getValues();
    for (var i = 0; i < keys.length; i++) {
      index[String(keys[i][0]) + "|" + String(keys[i][1]) + "|" + String(keys[i][2])] = i + 2;
    }
  }
  rows.forEach(function(r) {
    var key = r.store + "|" + r.vendor + "|" + r.item;
    var row = [r.store, r.vendor, r.item, r.unit || "", r.par];
    if (index[key]) writeRow_(sh, index[key], row, []);
    else { last = last + 1; writeRow_(sh, last, row, []); index[key] = last; }
  });
}

function readPar_(store) {
  var sh = getSheet_(PAR_SHEET, PAR_HEADERS);
  var last = sh.getLastRow();
  var out = [];
  if (last > 1) {
    var values = sh.getRange(2, 1, last - 1, PAR_HEADERS.length).getValues();
    values.forEach(function(r) {
      if (store && String(r[0]) !== String(store)) return;
      out.push({ store: r[0], vendor: r[1], item: r[2], unit: r[3], par: r[4] });
    });
  }
  return out;
}

function readOrders_(limit) {
  var sh = getSheet_(ORDER_SHEET, ORDER_HEADERS);
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var last = sh.getLastRow();
  var out = [];
  if (last > 1) {
    var start = Math.max(2, last - (limit || 200) + 1);
    var values = sh.getRange(start, 1, last - start + 1, ORDER_HEADERS.length).getValues();
    values.forEach(function(r) {
      var o = {};
      ORDER_HEADERS.forEach(function(h, i) {
        var v = r[i];
        if (v instanceof Date) v = Utilities.formatDate(v, tz, "yyyy-MM-dd HH:mm:ss");
        o[h] = v;
      });
      try { o.items = JSON.parse(o.itemsJSON || "[]"); } catch (err) { o.items = []; }
      out.push(o);
    });
    out.reverse(); /* 最新在前 */
  }
  return out;
}

function jsonOut_(obj, e) {
  var json = JSON.stringify(obj);
  var cb = (e && e.parameter && e.parameter.callback) || "";
  if (cb) {
    return ContentService.createTextOutput(cb + "(" + json + ")")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.type === "par") {
    return jsonOut_({ ok: true, par: readPar_(p.store || "") }, e);
  }
  var expected = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  var authed = !!expected && p.pin === expected;
  var payload = { ok: true, auth: authed };
  if (authed) payload.orders = readOrders_(200);
  return jsonOut_(payload, e);
}

function doPost(e) {
  var rec = JSON.parse(e.postData.contents);
  if (rec.type === "order") {
    /* 員工叫貨免 pin（比照結帳工具開店點算）；店長功能才驗 pin */
    if (!rec.store || !rec.vendor || !rec.orderedBy || !rec.items || !rec.items.length) {
      return jsonOut_({ ok: false, error: "missing_fields" }, e);
    }
    var sh = getSheet_(ORDER_SHEET, ORDER_HEADERS);
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    var now = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss");
    var est = rec.estTotal;
    if (est === null || est === undefined) {
      est = rec.items.reduce(function(s, it) {
        return s + ((Number(it.price) || 0) * (Number(it.qty) || 0));
      }, 0);
      est = Math.round(est * 100) / 100;
    }
    var row = [now, rec.store, rec.vendor, rec.vendorName || "", rec.orderedBy,
               JSON.stringify(rec.items), rec.items.length, est];
    writeRow_(sh, sh.getLastRow() + 1, row, ORDER_TEXT_COLS);
    return jsonOut_({ ok: true }, e);
  }
  if (rec.type === "par") {
    var expected = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
    if (!expected || rec.pin !== expected) {
      return jsonOut_({ ok: false, error: "auth" }, e);
    }
    if (!rec.store || !rec.rows || !rec.rows.length) {
      return jsonOut_({ ok: false, error: "missing_fields" }, e);
    }
    var psh = getSheet_(PAR_SHEET, PAR_HEADERS);
    var rows = rec.rows.map(function(r) {
      return { store: rec.store, vendor: r.vendor || "", item: r.item, unit: r.unit || "", par: r.par };
    });
    upsertPar_(psh, rows);
    return jsonOut_({ ok: true, updated: rows.length }, e);
  }
  return jsonOut_({ ok: false, error: "unknown_type" }, e);
}
