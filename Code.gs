/**
 * HOJA 叫貨系統 — Google Apps Script 後台（v3.9，含總公司倉庫模組；v3.9：品項編輯／刪除可辨識廠商（2026-12-26 Erica 核准）——同店同名品項掛在兩家廠商時，item_edit／item_delete 帶 vendor 只動該廠商那一列，未帶則回 vendor_required 拒絕；沒有同名時行為與 v3.8 相同；v3.8：損耗表（2026-12-17 Erica 指示＋同日裁決：損耗＝器具破損、只需文字紀錄）——新增「損耗紀錄」分頁（store, date, text, by, submittedAt）、POST waste_save（記名制免 PIN，比照 count_save；texts 陣列或 text 單筆；至少一筆非空文字，空白自動略過；date 缺省多倫多今天；同一批共用同一 submittedAt）＋ GET waste_log（須 PIN、店長限自己店，比照 count_summary；from／to 日期區間含頭尾，依 submittedAt 升冪）＋ wasteSelfTest；v3.7：跨裝置點貨聯動（2026-12-17 Erica 回報）——新增 PIN-free GET latest_counts：合併點貨紀錄（依 updatedAt）與叫貨紀錄 itemsJSON 的 onhand（依 submittedAt），多倫多時間字串直接比較、最新者勝，點貨頁開頁讀回預填，別台裝置送出的數字本機看得到；新增 latestCountsSelfTest；v3.4：取貨清單逐項勾選（2026-12-11 Erica 指示）——新增 wh_pick：勾一項寫一筆出貨異動（note 帶 orderRef、qty 可 0＝未取），取消勾選寫入庫取消列還原帳面與勾選狀態，重複勾選／取消回 already；訂單改為全部品項勾選完才算完成、才離開待取貨清單（廢除 v3.2 任一筆出貨整張消失）；pendingWhOrders_ 回傳 picked 逐項進度；wh_out 整單出貨保留給 admin／Larry，已勾選品項不可重複出貨（already_picked）；新增 whPickSelfTest；v3.3：品項覆寫加廠商（2026-12-11 Erica 核准；Bill 回報「未指定廠商的品項改不了位置」）——品項覆寫表加第 5 欄 newVendor；item_edit 接受選填 newVendor，與目前廠商不同才遷移（par設定第 2 欄＋點貨紀錄第 4 欄一次改齊、覆寫 upsert 同步，驗證不過整筆不動；newVendor 不可含「|」），item_overrides 回傳 newVendor，itemEditSelfTest 擴充改廠商與 bad_vendor 案例；v3.2：東東取貨清單制（2026-12-10 Erica 定案最終版，取代未上線的 v3.1 收貨確認草案）——各店向 Ike 提出需求、系統叫貨單照舊進待取貨清單，清單同時出現在東東與 Ike 的頁面；東東用自己的倉庫密碼（「倉庫密碼」分頁 key=warehouse-dongdong、role=driver）登入倉庫 App 只看「🚚 取貨清單」，照單取貨、取完點「✓ 已取貨」才扣帳面（wh_out，by 強制「東東」，同一 orderRef 重複出貨回 already_confirmed）；貨送到分店後任何人都不用再按確認。店長身分不再有倉庫寫入權（移除 v3.0 的二店店長 wh_out 與 v3.1 草案的 wh_receive），Ike／Elsa 改在二店叫貨頁店長專區看唯讀待取貨清單；admin／warehouse（Larry）全權不變；新增 verifyWhDriver_ 與 whDriverPwSelfTest；v3.0：倉庫寫入分權（2026-12-10 Erica 定案）——新增 whRoleAllowed_ 純函式把關：admin／Larry（role=warehouse）全權；店長身分（manager）僅二店店長可 wh_out（二店叫貨頁店長專區「總公司倉庫出貨」，Ike／Elsa 同級同權，by 強制為帳號姓名），wh_in／wh_count 一律 forbidden_role；wh_state 的 pendingOrders 同步限縮為 admin／warehouse／二店店長可見；新增 whRoleSelfTest；v2.9：Larry 倉庫專屬密碼——新增「倉庫密碼」分頁存 SHA-256 雜湊（key=warehouse-larry；雜湊比照結帳後端 hashPin_ convention：pin＋"|warehouse-larry"、UTF-8 bytes、hex 小寫），倉庫驗證改走 verifyWhPin_（verifyPin_ 的管理密碼／店長個人 PIN 照舊優先，Larry 密碼僅限 wh_count／wh_in／wh_out 與帶 pin 的 wh_state，其他功能驗證邏輯不變），新增 whPwSelfTest；v2.8：時間戳一律改 America/Toronto——新增 TZ_TORONTO 常數，所有 formatDate 不再用試算表／指令碼預設時區（叫貨紀錄 submittedAt、點貨紀錄 updatedAt、倉庫異動 time 皆是；先前叫貨資料庫時區為台北，多倫多 19:26 的單顯示成隔日 08:26）；viaSummary 彙總送單 qty 開放小數（拿掉非負整數檢查，蔬果以 LB 計重）；count_summary suggestedQty 僅 perCase>1 才 ceil，perCase=1 回精確差額（2 位小數）；新增 tzSelfTest；v2.7：店長後台改品名／點貨單位——新增「品項覆寫」分頁、GET item_overrides（免 pin）、POST item_edit（驗 pin：店長限自己店、admin 不限；改名＝遷移：par設定／排序設定／點貨紀錄的品名一次改齊並 upsert 品項覆寫一列，改名鏈以最終有效覆寫為準，驗證不過整筆不動），itemEditSelfTest 比照辦理；v2.6：店長自訂清單排序——新增「排序設定」分頁、GET layout（免 pin）、POST layout_save（驗 pin：店長限自己店、admin 不限；整批覆寫該店排序，任一列不合法整批拒絕 bad_row），layoutSelfTest 比照 countSelfTest；v2.5：雙單位設計（一店先行）——par設定新增 orderUnit（叫貨單位）／perCase（每 1 叫貨單位＝幾點貨單位）兩欄（表尾第 6、7 欄，留空＝orderUnit 同 unit、perCase 視為 1）；GET par 與 count_summary 回傳 orderUnit／perCase，count_summary 每品項另附 suggestedQty（叫貨單位，＝ceil(max(0, par−合計現有)/perCase)）；par 更新接受 orderUnit／perCase 並逐列驗證（perCase 須為 ≥1 數字、orderUnit 非空，錯誤列拒絕並於回應 rejected 回報，未帶欄位的列保留原值）；viaSummary 送單驗證 qty 為非負整數；v2.4：一店點貨儲存改記名制——count_save 免 PIN、只填姓名（by 必填，空白回 name_required；body 若仍帶 pin 則忽略）；count_summary 讀取與彙總送單的 PIN 驗證不變；v2.3：一店點貨／彙總流程——新增「點貨紀錄」分頁、POST count_save、GET count_summary、order 支援 viaSummary 店長彙總送單（限個人 PIN）；v2.2：店長專區改認店長個人 PIN（與店長後台同一套，向結帳後端驗證），ORDER_PIN 總管理密碼保留為 admin；v2.1：wh_in 支援整批入庫）
 * 搭配試算表「HOJA 叫貨資料庫」，工作表：
 *   「叫貨紀錄」：每次送出的叫貨單一列（時間戳、店別、廠商、叫貨人、品項 JSON、品項數、預估金額）
 *   「par設定」 ：每店每廠商每品項的基準庫存量（store, vendor, item, unit, par, orderUnit, perCase）；par 以點貨單位記，orderUnit/perCase 為雙單位換算（v2.5，留空＝不換算）
 *   「倉庫品項」：總公司倉庫品項主檔（item, short, unit, zone, openQty, openDate, use1, use2, use3, safety）
 *   「倉庫異動」：倉庫流水（time, type[期初|點貨校準|入庫|出貨], item, qty, store, by, note）
 *   「點貨紀錄」：一店分區點貨（store, date, zone, vendor, item, onhand, by, updatedAt）；同店同日同區同品項覆寫
 *   「排序設定」：店長自訂清單排序覆寫（store, name, block, countSeq, orderSeq）；name＝品項名（全店唯一），block＝daily／twice／single（僅後場品項可 daily↔twice），countSeq＝點貨塊內順序、orderSeq＝廠商群組內順序，留空＝該維度不覆寫；layout_save 整批覆寫該店全部列
 *   「品項覆寫」：店長改名／改單位覆寫（store, origName, newName, newUnit）；origName＝頁面靜態目錄原名（一店一列），newName／newUnit＝目前有效顯示名與點貨單位；改名鏈（A→B→C）只留一列 A→C；頁面載入先套品項覆寫、再套排序覆寫
 *                 帳面庫存＝最近一次「期初／點貨校準」量 ＋ 其後入庫 − 其後出貨（依列序計算）。
 *                 分店向總公司叫貨＝叫貨紀錄裡 vendor="HQ" 的訂單；出貨確認時在 note 寫入
 *                 "orderRef:<submittedAt>|<store>|<orderedBy>"，wh_state 據此判定待出貨。
 *
 * 部署步驟（詳見同目錄 README-部署.md）：
 *   1. 試算表「HOJA 叫貨資料庫」→ 擴充功能 → Apps Script → 貼上本檔案。
 *   2. 專案設定 → 指令碼屬性：ORDER_PIN（店長管理密碼，只存這裡，勿寫進程式碼）。
 *   3. 部署 → 管理部署 → 編輯 → 版本選「新版本」→ 部署（/exec 網址不變）。
 *   4. （選）執行 whSelfTest() 做倉庫模組自測：會用第一個有帳面量的品項跑
 *      入庫+3 → 整批入庫+2 → 出貨-1 → 點貨校準回原量，並自動刪除測試異動列、Log 出 PASS/FAIL。
 *   5. （選）執行 countSelfTest()／layoutSelfTest()／itemEditSelfTest()／tzSelfTest() 做點貨／排序／品項覆寫／時區自測（皆以 store="SELFTEST" 跑完自動清除，Log 出 PASS/FAIL）。
 *
 * 介面：
 *   GET  ?type=par&store=一店            → { ok:true, par:[...] }（免 pin）
 *   GET  ?pin=<個人PIN或ORDER_PIN>&store=二店 → { ok:true, auth:true, who, orders:[...最近 200 筆，店長只回自己店...] }
 *   GET  （無 pin）                      → { ok:true, auth:false }
 *   GET  ?type=wh_state                  → { ok:true, auth:false, items:[倉庫帳面狀態...] }（免 pin，只回庫存數字）
 *   GET  ?type=wh_state&pin=<ORDER_PIN 或 Larry 倉庫密碼>  → 同上 ＋ pendingOrders:[待收貨的總公司訂單；v3.1 按身分過濾：admin／warehouse／二店店長看全部，其他店長只看自己店]
 *   POST {type:"order", store, vendor, vendorName, orderedBy, items:[{item,unit,qty,price,onhand}], estTotal}
 *                                        → 免 pin；vendor="HQ" 即向總公司倉庫叫貨，會出現在 Larry 的待出貨清單
 *   POST {type:"par", pin, store, rows:[{vendor,item,unit,par,orderUnit,perCase}]} → 驗 pin（店長限自己店），覆蓋更新 par；orderUnit/perCase 選填（未帶＝保留原值），帶了就驗證（perCase ≥1 數字、orderUnit 非空），錯誤列拒絕並回 rejected
 *   POST {type:"wh_count", pin, by, rows:[{item, qty}]}          → 驗 pin；逐項寫「點貨校準」異動（qty＝實際現有量）
 *   POST {type:"wh_in",  pin, by, item, qty, note}               → 驗 pin；寫「入庫」異動（台灣貨到倉，單筆）
 *   POST {type:"wh_in",  pin, by, rows:[{item, qty}], note}      → 驗 pin；整批寫「入庫」異動（共用 note；任一列不合格整批拒絕、不部分寫入）
 *   POST {type:"wh_out", pin, by, store, orderRef, items:[{item, qty}], note}
 *                                        → 驗 pin（v3.2：admin／Larry／東東 driver）；逐項寫「出貨」異動並以 orderRef 標記該筆總公司訂單已取貨出貨；
 *                                           同一 orderRef 重複出貨回 already_confirmed；driver（東東）by 強制「東東」
 *   POST {type:"count_save", store, date, zone, by, rows:[{vendor,item,onhand}]}
 *                                        → 免 pin（v2.4 記名制，body 若仍帶 pin 則忽略）；by 必填＝點貨人姓名（空白回 name_required）；逐列驗證後寫入，同店同日同區同品項覆寫
 *   GET  ?type=count_summary&pin=...&store=一店&date=yyyy-MM-dd
 *                                        → { ok, auth, who, store, date, counts:[{vendor,item,zones,total,by,updatedAt,unit,par,orderUnit,perCase,suggestedQty}], ordered:{vendor:{submittedAt,orderedBy,ref}} }
 *   POST {type:"waste_save", store, date?, by, texts:[字串,...]}（或 {text:"單筆字串"}）
 *                                        → 免 pin（v3.8 記名制，比照 count_save，body 若仍帶 pin 則忽略）；by 必填（空白回 name_required）；date 缺省多倫多今天（格式不符回 bad_date）；texts 逐筆 trim、空白略過，至少一筆非空（全空回 empty_text）；一次寫入多列、共用同一 submittedAt，只新增不覆寫
 *   GET  ?type=waste_log&pin=...&store=一店&from=yyyy-MM-dd&to=yyyy-MM-dd
 *                                        → { ok, auth, who, store, rows:[{date,text,by,submittedAt}] }（須 pin，店長限自己店、admin 不限；只回該店日期區間內的列，依 submittedAt 升冪）
 *   POST {type:"order", viaSummary:true, pin, ...} → 彙總送單：限店長個人 PIN（拒絕共用密碼），orderedBy 強制為帳號姓名，qty 以前端確認值為準且須為非負數（叫貨單位，可小數）；items 的 onhand 維持點貨單位原樣
 *   GET  ?type=layout&store=一店          → { ok:true, store, layout:[{name, block, countSeq, orderSeq}] }（免 pin；countSeq/orderSeq 留空回 null）
 *   POST {type:"layout_save", pin, store, items:[{name, block, countSeq, orderSeq}]}
 *                                        → 驗 pin（店長限自己店、admin 不限）；整批覆寫該店排序設定：先驗證全部列（name 必填；block 須為 daily/twice/single；countSeq/orderSeq 須為 ≥0 數字），任一列不合法整批拒絕（bad_row），全合法才刪該店舊列並寫入
 *   GET  ?type=item_overrides&store=一店  → { ok:true, store, overrides:[{origName, newName, newUnit}] }（免 pin）
 *   POST {type:"item_edit", pin, store, vendor, origName, newName, newUnit, newVendor}（vendor＝目前廠商，v3.9；同店同名品項有兩家廠商時必帶，否則 vendor_required）
 *                                        → 驗 pin（店長限自己店、admin 不限）；origName 須存在於該店 par設定（否則 not_found）、newName 不可與該店其他品項同名（name_conflict）、newName／newUnit 不可為空（missing_fields）；驗證全過才一次遷移 par設定（品名＋單位）、排序設定（品名）、點貨紀錄（品名，含歷史列）並 upsert 品項覆寫一列（改名鏈沿 newName 反查原列更新，origName 保持目錄原名）
 *   GET/POST 皆支援 ?callback= JSONP。
 */
var ORDER_SHEET = "叫貨紀錄";
var PAR_SHEET = "par設定";
var ORDER_HEADERS = ["submittedAt", "store", "vendor", "vendorName", "orderedBy", "itemsJSON", "itemCount", "estTotal"];
var PAR_HEADERS = ["store", "vendor", "item", "unit", "par", "orderUnit", "perCase"]; /* v2.5：orderUnit/perCase 加在表尾（第 6、7 欄），既有欄位順序不動；留空＝orderUnit 同 unit、perCase 視為 1 */
var ORDER_TEXT_COLS = [0]; /* submittedAt 以純文字寫入 */

/* v2.8：所有日期時間字串一律以多倫多時間產生／解讀，不依賴試算表或指令碼的預設時區 */
var TZ_TORONTO = "America/Toronto";

var WH_ITEM_SHEET = "倉庫品項";
var WH_MOVE_SHEET = "倉庫異動";
var WH_ITEM_HEADERS = ["item", "short", "unit", "zone", "openQty", "openDate", "use1", "use2", "use3", "safety"];
var WH_MOVE_HEADERS = ["time", "type", "item", "qty", "store", "by", "note"];
var WH_MOVE_TEXT_COLS = [0]; /* time 以純文字寫入 */
var HQ_VENDOR = "HQ"; /* 總公司倉庫在叫貨紀錄中的 vendor 代碼 */

var COUNT_SHEET = "點貨紀錄";
var COUNT_HEADERS = ["store", "date", "zone", "vendor", "item", "onhand", "by", "updatedAt"];
var COUNT_TEXT_COLS = [1, 7]; /* date / updatedAt 以純文字寫入 */

var WASTE_SHEET = "損耗紀錄";
var WASTE_HEADERS = ["store", "date", "text", "by", "submittedAt"];
var WASTE_TEXT_COLS = [1, 4]; /* date / submittedAt 以純文字寫入 */

var LAYOUT_SHEET = "排序設定";
var LAYOUT_HEADERS = ["store", "name", "block", "countSeq", "orderSeq"];
var LAYOUT_BLOCKS = ["daily", "twice", "single"]; /* block 合法值（v2.6） */

var ITEMOV_SHEET = "品項覆寫";
var ITEMOV_HEADERS = ["store", "origName", "newName", "newUnit", "newVendor", "deleted"]; /* v2.7：origName＝目錄原名（key），newName／newUnit＝目前有效顯示名與點貨單位；v3.3 加第 5 欄 newVendor＝目前有效廠商代碼（留空＝沿用目錄廠商） */

var WH_PW_SHEET = "倉庫密碼";
var WH_PW_HEADERS = ["key", "pinHash"]; /* 倉庫專屬密碼雜湊：v2.9 Larry（key=warehouse-larry）、v3.2 東東（key=warehouse-dongdong） */

/* 每日結帳後端：店長個人 PIN 的權威來源（與店長後台共用同一套帳號） */
var CLOSING_EXEC = "https://script.google.com/macros/s/AKfycbxO6lz_u4VRalfLfmGfIVCT5vTpPTKRIP2QYVaAsqe28KD_0vlWm0C0jO7fS-jrrGOCxQ/exec";

/**
 * 驗證 PIN（v2.2）：先認本專案 ORDER_PIN（總管理密碼，向下相容，Larry 倉庫 App 照舊用），
 * 再向每日結帳後端以 type:"login" 驗證店長個人 PIN（改密碼即時同步，不需兩邊維護）。
 * 回傳 {role:"admin"} 或 {role:"manager", store, name}；失敗回 null。
 */
function verifyPin_(pin) {
  if (!pin) return null;
  pin = String(pin);
  var expected = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (expected && pin === expected) return { role: "admin", store: "", name: "" };
  try {
    var resp = UrlFetchApp.fetch(CLOSING_EXEC, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ type: "login", pin: pin }),
      muteHttpExceptions: true
    });
    var j = JSON.parse(resp.getContentText());
    if (j && j.ok && j.who) {
      if (j.who.role === "admin") return { role: "admin", store: "", name: "" };
      return { role: "manager", store: j.who.store || "", name: j.who.name || "" };
    }
  } catch (err) { /* 結帳後端暫時連不上：只認 ORDER_PIN */ }
  return null;
}

/** v3.2：倉庫專屬密碼雜湊（通用版）——比照結帳後端 hashPin_ convention：
 * SHA-256、Utilities.newBlob(字串).getBytes()（UTF-8）、hex 小寫。
 * 雜湊輸入＝ pin + "|" + key（key=warehouse-larry 或 warehouse-dongdong，全 ASCII）。
 * 雜湊值存「倉庫密碼」分頁對應 key 的列，不存明文。 */
function whPinHashFor_(pin, key) {
  var bytes = Utilities.newBlob(String(pin) + "|" + key).getBytes();
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes);
  return digest.map(function(b) {
    var v = (b < 0) ? b + 256 : b;
    var hs = v.toString(16);
    return (hs.length === 1 ? "0" : "") + hs;
  }).join("");
}

/* v2.9 相容包裝：Larry 的雜湊（key=warehouse-larry） */
function whPinHash_(pin) { return whPinHashFor_(pin, "warehouse-larry"); }

function readWhPwHash_(key) {
  var sh = getSheet_(WH_PW_SHEET, WH_PW_HEADERS);
  var last = sh.getLastRow();
  if (last < 2) return "";
  var rows = sh.getRange(2, 1, last - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === key) return String(rows[i][1] || "").trim().toLowerCase();
  }
  return "";
}

function readWhLarryHash_() { return readWhPwHash_("warehouse-larry"); }

/* 只認 Larry 倉庫密碼（管理密碼／店長 PIN 走 verifyPin_，不在此重複）；成功回 {role:"warehouse", name:"Larry"} */
function verifyWhLarry_(pin) {
  if (!pin) return null;
  var stored = readWhLarryHash_();
  if (!stored) return null;
  return (whPinHash_(pin) === stored) ? { role: "warehouse", store: "", name: "Larry" } : null;
}

/* v3.2：只認東東取貨密碼（key=warehouse-dongdong）；成功回 {role:"driver", name:"東東"}——僅取貨清單與 wh_out */
function verifyWhDriver_(pin) {
  if (!pin) return null;
  var stored = readWhPwHash_("warehouse-dongdong");
  if (!stored) return null;
  return (whPinHashFor_(pin, "warehouse-dongdong") === stored) ? { role: "driver", store: "", name: "東東" } : null;
}

/* 倉庫專用驗證：verifyPin_（管理密碼／店長個人 PIN）優先，其次 Larry、東東倉庫密碼。僅倉庫路徑使用，其他功能不走這支。 */
function verifyWhPin_(pin) {
  return verifyPin_(pin) || verifyWhLarry_(pin) || verifyWhDriver_(pin);
}
function getSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
  }
  return sh;
}

/** 初次設定：建立工作表與表頭（可重複執行，不會清資料） */
function setupSheet() {
  getSheet_(ORDER_SHEET, ORDER_HEADERS);
  getSheet_(PAR_SHEET, PAR_HEADERS);
  getSheet_(WH_ITEM_SHEET, WH_ITEM_HEADERS);
  getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  getSheet_(COUNT_SHEET, COUNT_HEADERS);
  getSheet_(WASTE_SHEET, WASTE_HEADERS);
  getSheet_(LAYOUT_SHEET, LAYOUT_HEADERS);
  getSheet_(ITEMOV_SHEET, ITEMOV_HEADERS);
  getSheet_(WH_PW_SHEET, WH_PW_HEADERS);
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
        rows.push({ store: store, vendor: v.code || v.name || "", item: it.item, unit: it.unit || "", par: it.par,
                    orderUnit: it.orderUnit, perCase: it.perCase });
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

/* par 覆蓋更新：key = store + vendor + item。
   v2.5：寫入固定 7 欄；orderUnit/perCase 未帶（undefined/null）的列保留試算表原值，不清空。 */
function upsertPar_(sh, rows) {
  var last = sh.getLastRow();
  var index = {}, existing = {};
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, PAR_HEADERS.length).getValues();
    for (var i = 0; i < vals.length; i++) {
      var k = String(vals[i][0]) + "|" + String(vals[i][1]) + "|" + String(vals[i][2]);
      index[k] = i + 2;
      existing[k] = vals[i];
    }
  }
  rows.forEach(function(r) {
    var key = r.store + "|" + r.vendor + "|" + r.item;
    var ex = existing[key];
    var ou = (r.orderUnit !== undefined && r.orderUnit !== null) ? String(r.orderUnit)
             : (ex ? String(ex[5] || "") : "");
    var pc = (r.perCase !== undefined && r.perCase !== null && r.perCase !== "") ? Number(r.perCase)
             : (ex ? ex[6] : "");
    var row = [r.store, r.vendor, r.item, r.unit || "", r.par, ou, pc];
    if (index[key]) writeRow_(sh, index[key], row, []);
    else { last = last + 1; writeRow_(sh, last, row, []); index[key] = last; existing[key] = row; }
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
      /* v2.5 雙單位正規化：orderUnit 留空＝同 unit；perCase 留空或 <1 ＝1（不換算） */
      var pc = whNum_(r[6]);
      out.push({ store: r[0], vendor: r[1], item: r[2], unit: r[3], par: r[4],
                 orderUnit: String(r[5] || "") || String(r[3] || ""),
                 perCase: (pc === null || pc < 1) ? 1 : pc });
    });
  }
  return out;
}

function readOrders_(limit) {
  var sh = getSheet_(ORDER_SHEET, ORDER_HEADERS);
  var tz = TZ_TORONTO;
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
      try { o.items = JSON.parse(o.itemsJSON || "[]"); } catch (err) { o.items = []; } /* items 內的 onhand 原樣帶回 */
      out.push(o);
    });
    out.reverse(); /* 最新在前 */
  }
  return out;
}


/* ================= 一店點貨／彙總模組（v2.3；v2.4 點貨儲存改記名制） ================= */

/* 讀點貨紀錄（可篩 store / date）；Date 欄位正規化為字串 */
function readCounts_(store, date) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = TZ_TORONTO;
  var sh = getSheet_(COUNT_SHEET, COUNT_HEADERS);
  var last = sh.getLastRow();
  var out = [];
  if (last > 1) {
    var values = sh.getRange(2, 1, last - 1, COUNT_HEADERS.length).getValues();
    values.forEach(function(r) {
      var d = (r[1] instanceof Date) ? Utilities.formatDate(r[1], tz, "yyyy-MM-dd") : String(r[1]);
      var ua = (r[7] instanceof Date) ? Utilities.formatDate(r[7], tz, "yyyy-MM-dd HH:mm:ss") : String(r[7]);
      var rec = { store: String(r[0]), date: d, zone: String(r[2]), vendor: String(r[3]),
                  item: String(r[4]), onhand: whNum_(r[5]), by: String(r[6]), updatedAt: ua };
      if (store && rec.store !== String(store)) return;
      if (date && rec.date !== String(date)) return;
      out.push(rec);
    });
  }
  return out;
}



/* ================= 損耗紀錄模組（v3.8） ================= */

/* 純函式：正規化損耗文字（不碰 SpreadsheetApp，可本機 Node 測試）。
   接受 texts 陣列或 text 單筆字串；逐筆 trim、丟棄空白；至少一筆非空才 { ok:true, texts }。 */
function wasteCleanTexts_(rec) {
  var raw = [];
  if (rec && rec.texts !== undefined && rec.texts !== null) {
    raw = Array.isArray(rec.texts) ? rec.texts : [rec.texts];
  } else if (rec && rec.text !== undefined && rec.text !== null) {
    raw = [rec.text];
  }
  var out = [];
  raw.forEach(function(x) {
    var s = String(x === null || x === undefined ? "" : x).trim();
    if (s) out.push(s);
  });
  return out.length ? { ok: true, texts: out } : { ok: false };
}

/* 純函式：篩 store 與 date 區間（含頭尾）、依 submittedAt 升冪排序（不碰 SpreadsheetApp，可本機測試）。 */
function wasteFilter_(rows, store, from, to) {
  var out = (rows || []).filter(function(r) {
    if (store && r.store !== String(store)) return false;
    if (from && r.date < String(from)) return false;
    if (to && r.date > String(to)) return false;
    return true;
  });
  out.sort(function(a, b) {
    return String(a.submittedAt) < String(b.submittedAt) ? -1 : (String(a.submittedAt) > String(b.submittedAt) ? 1 : 0);
  });
  return out;
}

/* 損耗存檔（v3.8 記名制）：免 pin（比照 count_save v2.4，body 若仍帶 pin 則忽略）；by 必填（空白回 name_required）；
   date 缺省多倫多今天、格式須 yyyy-MM-dd（bad_date）；texts／text 至少一筆非空文字（全空回 empty_text）；
   一次寫入多列、共用同一 submittedAt。損耗是事件紀錄：不覆寫、只新增。 */
function handleWasteSave_(rec) {
  var store = String(rec.store || "");
  if (!store) return { ok: false, error: "missing_fields" };
  var by = String(rec.by || "").trim();
  if (!by) return { ok: false, error: "name_required" };
  var date = String(rec.date || "");
  if (!date) date = fmtToronto_(new Date(), "yyyy-MM-dd");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "bad_date" };
  var chk = wasteCleanTexts_(rec);
  if (!chk.ok) return { ok: false, error: "empty_text" };
  var now = whNow_();
  var rows = chk.texts.map(function(tx) { return [store, date, tx, by, now]; });
  var sh = getSheet_(WASTE_SHEET, WASTE_HEADERS);
  var start = sh.getLastRow() + 1;
  WASTE_TEXT_COLS.forEach(function(c) {
    sh.getRange(start, c + 1, rows.length, 1).setNumberFormat("@");
  });
  sh.getRange(start, 1, rows.length, WASTE_HEADERS.length).setValues(rows);
  return { ok: true, saved: rows.length };
}

/* 讀損耗紀錄：正規化 Date 欄位為字串後交 wasteFilter_ 篩店＋日期區間、排序 */
function readWaste_(store, from, to) {
  var sh = getSheet_(WASTE_SHEET, WASTE_HEADERS);
  var last = sh.getLastRow();
  var all = [];
  if (last > 1) {
    var tz = TZ_TORONTO;
    var values = sh.getRange(2, 1, last - 1, WASTE_HEADERS.length).getValues();
    values.forEach(function(r) {
      var d = (r[1] instanceof Date) ? Utilities.formatDate(r[1], tz, "yyyy-MM-dd") : String(r[1]);
      var sa = (r[4] instanceof Date) ? Utilities.formatDate(r[4], tz, "yyyy-MM-dd HH:mm:ss") : String(r[4]);
      all.push({ store: String(r[0]), date: d, text: String(r[2]), by: String(r[3]), submittedAt: sa });
    });
  }
  return wasteFilter_(all, store, from, to);
}

/**
 * 損耗模組自測（編輯器手動執行）：wasteCleanTexts_／wasteFilter_ 純函式案例
 * （陣列含空白自動略過／單筆字串／全空拒絕；區間含頭尾／他店排除／submittedAt 升冪）
 * → waste_save 真寫（陣列 2 筆＋單筆 1 筆，SELFTEST）→ 全空文字 empty_text、by 空白 name_required
 * → waste_log 以 ORDER_PIN 讀回（3 筆、升冪）、錯 PIN 被拒 → 清除 SELFTEST 列。
 * 全過印 WASTE SELFTEST PASS。
 */
function wasteSelfTest() {
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  function post(obj) {
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  function get(params) {
    var out = doGet({ parameter: params });
    return JSON.parse(out.getContent());
  }
  /* 純函式：wasteCleanTexts_ */
  var c1 = wasteCleanTexts_({ texts: ["打破碗 2 個", "  ", " 打破盤 1 個 "] });
  check("clean array trims + skips blanks", c1.ok === true && c1.texts.length === 2 && c1.texts[0] === "打破碗 2 個" && c1.texts[1] === "打破盤 1 個");
  var c2 = wasteCleanTexts_({ text: "打破杯 1 個" });
  check("clean single text string", c2.ok === true && c2.texts.length === 1 && c2.texts[0] === "打破杯 1 個");
  check("clean all blank rejected", wasteCleanTexts_({ texts: ["", "  "] }).ok === false);
  check("clean nothing rejected", wasteCleanTexts_({}).ok === false);
  /* 純函式：wasteFilter_ */
  var frows = [
    { store: "SELFTEST", date: "2026-12-10", text: "甲", by: "A", submittedAt: "2026-12-10 09:00:00" },
    { store: "SELFTEST", date: "2026-12-01", text: "乙", by: "A", submittedAt: "2026-12-01 09:00:00" },
    { store: "SELFTEST", date: "2026-12-31", text: "丙", by: "B", submittedAt: "2026-12-31 09:00:00" },
    { store: "一店", date: "2026-12-15", text: "丁", by: "C", submittedAt: "2026-12-15 09:00:00" },
    { store: "SELFTEST", date: "2026-11-30", text: "戊", by: "A", submittedAt: "2026-11-30 09:00:00" }
  ];
  var f1 = wasteFilter_(frows, "SELFTEST", "2026-12-01", "2026-12-31");
  check("filter range inclusive + store only", f1.length === 3);
  check("filter sorted by submittedAt asc", f1.length === 3 && f1[0].text === "乙" && f1[2].text === "丙");
  /* 真寫入＋讀回（pin 用 ORDER_PIN，比照 countSelfTest 慣例） */
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  var tz = TZ_TORONTO;
  var today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  var sv = post({ type: "waste_save", store: "SELFTEST", date: today, by: "SELFTEST",
    texts: ["SELFTEST 打破碗 2 個", "  ", "SELFTEST 打破盤 1 個"] });
  Logger.log("waste_save array: " + JSON.stringify(sv));
  check("waste_save array ok saved=2 (blank skipped)", sv.ok === true && sv.saved === 2);
  var sv1 = post({ type: "waste_save", store: "SELFTEST", date: today, by: "SELFTEST", text: "SELFTEST 打破杯 1 個" });
  check("waste_save single text ok saved=1", sv1.ok === true && sv1.saved === 1);
  var empty = post({ type: "waste_save", store: "SELFTEST", date: today, by: "SELFTEST", texts: ["", " "] });
  check("waste_save all blank rejected (empty_text)", empty.ok === false && empty.error === "empty_text");
  var noBy = post({ type: "waste_save", store: "SELFTEST", date: today, by: "", texts: ["SELFTEST 打破碗"] });
  check("waste_save blank by rejected (name_required)", noBy.ok === false && noBy.error === "name_required");
  var lg = get({ type: "waste_log", pin: pin, store: "SELFTEST", from: today, to: today });
  check("waste_log ok", lg.ok === true && lg.auth === true);
  check("waste_log rows=3", !!lg.rows && lg.rows.length === 3);
  check("waste_log row shape", !!lg.rows && lg.rows.length === 3 && lg.rows[0].text === "SELFTEST 打破碗 2 個" && lg.rows[0].by === "SELFTEST" && lg.rows[0].date === today);
  var lgBad = get({ type: "waste_log", pin: "000000-wrong", store: "SELFTEST", from: today, to: today });
  check("waste_log wrong pin rejected (auth)", lgBad.ok === false && lgBad.auth === false);
  /* 清除 SELFTEST 損耗列（由下往上刪） */
  var sh = getSheet_(WASTE_SHEET, WASTE_HEADERS);
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var r = col.length - 1; r >= 0; r--) {
      if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
    }
  }
  Logger.log(ok ? "WASTE SELFTEST PASS" : "WASTE SELFTEST FAIL");
}

/* v3.7：跨裝置點貨聯動——讀回每品項最新一筆 onhand（點貨頁開頁預填用）。
   來源合併：(a) 點貨紀錄（count_save，依 updatedAt）；(b) 叫貨紀錄 itemsJSON 內
   帶 onhand 的品項（依 submittedAt，二店只點貨模式與叫貨時填的現有量皆在此）。
   兩邊時間皆為多倫多 "yyyy-MM-dd HH:mm:ss" 字串，直接字串比較，最新者勝。 */
function buildLatestCounts_(store) {
  return latestCountsMerge_(store, readCounts_(store, ""), readOrders_(500));
}

/* v3.7 純函式：合併點貨紀錄列與叫貨紀錄（皆為 readCounts_／readOrders_ 已正規化的物件），
   取每品項最新一筆 onhand。此函式不碰 SpreadsheetApp，可在本機以 Node 單獨測試。 */
function latestCountsMerge_(store, countRows, orderList) {
  var best = {};
  function consider(key, onhand, by, at) {
    var n = whNum_(onhand);
    if (n === null) return;
    var cur = best[key];
    if (!cur || String(at || "") > String(cur.at)) best[key] = { onhand: n, by: by || "", at: at || "" };
  }
  (countRows || []).forEach(function(r) {
    consider(String(r.vendor) + "|" + String(r.item), r.onhand, r.by, r.updatedAt);
  });
  (orderList || []).forEach(function(o) {
    if (String(o.store) !== String(store)) return;
    (o.items || []).forEach(function(it) {
      if (!it || it.item === undefined) return;
      consider(String(o.vendor) + "|" + String(it.item), it.onhand, o.orderedBy, o.submittedAt);
    });
  });
  return best;
}

/* 彙總：逐廠商逐品項的各區現有量＋合計，附當日已叫貨標記 */
function buildCountSummary_(store, date) {
  var rows = readCounts_(store, date);
  var byKey = {}, list = [];
  rows.forEach(function(r) {
    var k = r.vendor + "|" + r.item;
    if (!byKey[k]) {
      byKey[k] = { vendor: r.vendor, item: r.item, zones: {}, total: 0, by: {}, updatedAt: "" };
      list.push(byKey[k]);
    }
    var e = byKey[k];
    e.zones[r.zone] = r.onhand;
    e.by[r.zone] = r.by;
    if (r.updatedAt > e.updatedAt) e.updatedAt = r.updatedAt;
  });
  list.forEach(function(e) {
    var s = 0;
    Object.keys(e.zones).forEach(function(z) { s += (e.zones[z] || 0); });
    e.total = Math.round(s * 100) / 100;
  });
  /* v2.5 雙單位：併入 par 設定（點貨單位 par、叫貨單位 orderUnit、換算率 perCase），
     並算建議叫量（叫貨單位）＝ceil(max(0, par − 合計現有) / perCase)；無 par 列時 par=null、suggestedQty=0 */
  var parMap = {};
  readPar_(store).forEach(function(p) { parMap[String(p.vendor) + "|" + String(p.item)] = p; });
  list.forEach(function(e) {
    var p = parMap[e.vendor + "|" + e.item];
    e.unit = p ? String(p.unit || "") : "";
    e.par = p ? whNum_(p.par) : null;
    e.orderUnit = p ? p.orderUnit : e.unit;
    e.perCase = p ? p.perCase : 1;
    /* v2.8：perCase>1（整箱叫貨）才 ceil；perCase=1 回精確差額，避免 1.5 LB 這類小數被進位成整數 */
    e.suggestedQty = (e.par === null) ? 0
      : (e.perCase > 1) ? Math.ceil(Math.max(0, e.par - e.total) / e.perCase)
      : Math.round(Math.max(0, e.par - e.total) * 100) / 100;
  });
  var ordered = {};
  readOrders_(500).forEach(function(o) {
    if (String(o.store) !== String(store)) return;
    if (String(o.submittedAt).slice(0, 10) !== String(date)) return;
    if (!ordered[o.vendor]) {
      ordered[o.vendor] = { submittedAt: o.submittedAt, orderedBy: o.orderedBy, ref: orderRefOf_(o) };
    }
  });
  return { store: store, date: date, counts: list, ordered: ordered };
}

/* 點貨存檔（v2.4 記名制）：免 pin（body 若仍帶 pin 則忽略）；by 必填＝點貨人姓名（空白回 name_required）；
   逐列驗證後一次寫入（覆寫或新增）。彙總讀取（count_summary）與彙總送單仍驗 PIN，不在此放寬。 */
function handleCountSave_(rec) {
  var store = String(rec.store || "");
  var date = String(rec.date || "");
  var zone = String(rec.zone || "");
  if (!store || !date || !zone || !rec.rows || !rec.rows.length) {
    return { ok: false, error: "missing_fields" };
  }
  var by = String(rec.by || "").trim();
  if (!by) return { ok: false, error: "name_required" };
  for (var i = 0; i < rec.rows.length; i++) {
    var r = rec.rows[i];
    var q = whNum_(r.onhand);
    if (!String(r.vendor || "") || !String(r.item || "") || q === null || q < 0) {
      return { ok: false, error: "bad_row", item: r.item };
    }
  }
  var sh = getSheet_(COUNT_SHEET, COUNT_HEADERS);
  var last = sh.getLastRow();
  var index = {};
  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 5).getValues();
    var tz0 = TZ_TORONTO;
    for (var j = 0; j < keys.length; j++) {
      var d = (keys[j][1] instanceof Date) ? Utilities.formatDate(keys[j][1], tz0, "yyyy-MM-dd") : String(keys[j][1]);
      index[String(keys[j][0]) + "|" + d + "|" + String(keys[j][2]) + "|" + String(keys[j][3]) + "|" + String(keys[j][4])] = j + 2;
    }
  }
  var now = whNow_();
  rec.rows.forEach(function(r) {
    var key = store + "|" + date + "|" + zone + "|" + String(r.vendor) + "|" + String(r.item);
    var row = [store, date, zone, String(r.vendor), String(r.item), whNum_(r.onhand), by, now];
    if (index[key]) writeRow_(sh, index[key], row, COUNT_TEXT_COLS);
    else { last = last + 1; writeRow_(sh, last, row, COUNT_TEXT_COLS); index[key] = last; }
  });
  return { ok: true, written: rec.rows.length, by: by };
}

/**
 * 點貨模組自測（在 Apps Script 編輯器手動執行）：以 store="SELFTEST" 跑
 * 免 PIN 存檔 5 → 覆寫 8 → 彙總合計 → 一般叫貨後已叫貨標記 → viaSummary 用共用密碼應被拒
 * → by 空白應被拒（name_required）→ body 帶錯誤 pin 應被忽略仍成功（v2.4 記名制）
 * → v2.5 雙單位換算：par 列（unit 盒、par 60、orderUnit 箱、perCase 20）＋點貨合計 38
 *   → suggestedQty 應為 2；par 更新帶 perCase=0 應被拒（rejected）；叫貨紀錄以叫貨單位存 qty、onhand 維持點貨單位，
 * 最後清除 SELFTEST 的點貨、叫貨與 par 列。結果看 Logs：全過印 COUNT SELFTEST PASS。
 */
function countSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) {
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  var tz = TZ_TORONTO;
  var today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  var base = { type: "count_save", store: "SELFTEST", date: today, zone: "後場", by: "SELFTEST",
               rows: [{ vendor: "PM", item: "SELFTEST品項", onhand: 5 }] };
  Logger.log("count_save 5: " + JSON.stringify(post(base)));
  var s1 = buildCountSummary_("SELFTEST", today);
  check("summary total=5", s1.counts.length === 1 && s1.counts[0].total === 5);
  base.rows = [{ vendor: "PM", item: "SELFTEST品項", onhand: 8 }];
  Logger.log("count_save 8 (overwrite): " + JSON.stringify(post(base)));
  var s2 = buildCountSummary_("SELFTEST", today);
  check("overwrite total=8 single row", s2.counts.length === 1 && s2.counts[0].total === 8 && s2.counts[0].zones["後場"] === 8);
  Logger.log("order: " + JSON.stringify(post({ type: "order", store: "SELFTEST", vendor: "PM", vendorName: "邦記",
    orderedBy: "SELFTEST", items: [{ item: "SELFTEST品項", unit: "", qty: 1, price: null }], estTotal: 0 })));
  var s3 = buildCountSummary_("SELFTEST", today);
  check("ordered flag PM", !!(s3.ordered && s3.ordered.PM));
  var rej = post({ type: "order", viaSummary: true, pin: pin, store: "SELFTEST", vendor: "PM", vendorName: "邦記",
    orderedBy: "SELFTEST", items: [{ item: "SELFTEST品項", unit: "", qty: 1, price: null }], estTotal: 0 });
  check("viaSummary with shared pin rejected", rej.ok === false && rej.error === "manager_only");
  var rej2 = post({ type: "count_save", store: "SELFTEST", date: today, zone: "後場", by: "",
    rows: [{ vendor: "PM", item: "SELFTEST品項", onhand: 1 }] });
  check("count_save blank by rejected (name_required)", rej2.ok === false && rej2.error === "name_required");
  var ign = post({ type: "count_save", pin: "000000", store: "SELFTEST", date: today, zone: "後場", by: "SELFTEST",
    rows: [{ vendor: "PM", item: "SELFTEST品項2", onhand: 1 }] });
  Logger.log("count_save with stray pin (ignored): " + JSON.stringify(ign));
  check("count_save stray pin ignored, saved", ign.ok === true);
  /* v2.5 雙單位換算案例：SELFTEST品項 par=60 盒、orderUnit=箱、perCase=20；點貨合計改為 38 → 建議叫量 ceil((60−38)/20)=2 箱 */
  var parRes = post({ type: "par", pin: pin, store: "SELFTEST",
    rows: [{ vendor: "PM", item: "SELFTEST品項", unit: "盒", par: 60, orderUnit: "箱", perCase: 20 }] });
  Logger.log("par set with conversion: " + JSON.stringify(parRes));
  check("par set ok", parRes.ok === true && parRes.updated === 1);
  var parBad = post({ type: "par", pin: pin, store: "SELFTEST",
    rows: [{ vendor: "PM", item: "SELFTEST品項", unit: "盒", par: 60, orderUnit: "箱", perCase: 0 }] });
  Logger.log("par set bad perCase: " + JSON.stringify(parBad));
  check("par bad perCase rejected", parBad.ok === true && parBad.updated === 0
    && parBad.rejected && parBad.rejected.length === 1 && parBad.rejected[0].error === "bad_per_case");
  base.rows = [{ vendor: "PM", item: "SELFTEST品項", onhand: 38 }];
  Logger.log("count_save 38 (conversion case): " + JSON.stringify(post(base)));
  var s5 = buildCountSummary_("SELFTEST", today);
  var conv = null;
  s5.counts.forEach(function(c) { if (c.item === "SELFTEST品項") conv = c; });
  check("conversion total=38", !!conv && conv.total === 38);
  check("conversion fields (par 60, orderUnit 箱, perCase 20)", !!conv && conv.par === 60 && conv.orderUnit === "箱" && conv.perCase === 20);
  check("conversion suggestedQty=2", !!conv && conv.suggestedQty === 2);
  Logger.log("order in order-unit: " + JSON.stringify(post({ type: "order", store: "SELFTEST", vendor: "PM", vendorName: "邦記",
    orderedBy: "SELFTEST", items: [{ item: "SELFTEST品項", unit: "箱", qty: 2, price: null, onhand: 38 }], estTotal: 0 })));
  var recOk = false;
  readOrders_(20).forEach(function(o) {
    if (String(o.store) !== "SELFTEST") return;
    (o.items || []).forEach(function(it) {
      if (it.item === "SELFTEST品項" && it.unit === "箱" && Number(it.qty) === 2 && Number(it.onhand) === 38) recOk = true;
    });
  });
  check("order record stores order-unit qty + count-unit onhand", recOk);
  /* 清除 SELFTEST 列（點貨紀錄、叫貨紀錄與 par設定，由下往上刪） */
  [[COUNT_SHEET, COUNT_HEADERS, 0], [ORDER_SHEET, ORDER_HEADERS, 1], [PAR_SHEET, PAR_HEADERS, 0]].forEach(function(cfg) {
    var sh = getSheet_(cfg[0], cfg[1]);
    var last = sh.getLastRow();
    if (last > 1) {
      var col = sh.getRange(2, cfg[2] + 1, last - 1, 1).getValues();
      for (var r = col.length - 1; r >= 0; r--) {
        if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
      }
    }
  });
  var s4 = buildCountSummary_("SELFTEST", today);
  check("cleanup empty", s4.counts.length === 0);
  Logger.log(ok ? "COUNT SELFTEST PASS" : "COUNT SELFTEST FAIL");
}


/**
 * 最新點貨合併自測（編輯器手動執行）：latestCountsMerge_ 純函式案例
 * （叫貨較新勝／點貨較新勝／只在叫貨出現／無 onhand 略過／他店訂單不算）
 * → count_save 一筆 SELFTEST 後 buildLatestCounts_ 讀得到 → 清除。全過印 LATESTCOUNTS SELFTEST PASS。
 */
function latestCountsSelfTest() {
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  var counts = [
    { vendor: "PM", item: "SELFTEST甲", onhand: 5, by: "甲", updatedAt: "2026-12-17 10:00:00" },
    { vendor: "PM", item: "SELFTEST乙", onhand: 8, by: "甲", updatedAt: "2026-12-17 12:00:00" }
  ];
  var orders = [
    { store: "SELFTEST", vendor: "PM", orderedBy: "乙", submittedAt: "2026-12-17 11:00:00",
      items: [{ item: "SELFTEST甲", onhand: 9 }, { item: "SELFTEST乙", onhand: 3 }, { item: "SELFTEST丙", onhand: 2 }, { item: "SELFTEST丁" }] },
    { store: "一店", vendor: "PM", orderedBy: "別人", submittedAt: "2026-12-17 13:00:00",
      items: [{ item: "SELFTEST甲", onhand: 99 }] }
  ];
  var m = latestCountsMerge_("SELFTEST", counts, orders);
  check("order newer wins (甲=9 by 乙)", !!m["PM|SELFTEST甲"] && m["PM|SELFTEST甲"].onhand === 9 && m["PM|SELFTEST甲"].by === "乙");
  check("count newer wins (乙=8 by 甲)", !!m["PM|SELFTEST乙"] && m["PM|SELFTEST乙"].onhand === 8 && m["PM|SELFTEST乙"].by === "甲");
  check("order-only item included (丙=2)", !!m["PM|SELFTEST丙"] && m["PM|SELFTEST丙"].onhand === 2);
  check("item without onhand skipped (丁)", !m["PM|SELFTEST丁"]);
  var tz = TZ_TORONTO;
  var today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  var out = doPost({ postData: { contents: JSON.stringify({ type: "count_save", store: "SELFTEST", date: today, zone: "後場", by: "SELFTEST",
    rows: [{ vendor: "PM", item: "SELFTEST最新", onhand: 7 }] }) } });
  check("count_save ok", JSON.parse(out.getContent()).ok === true);
  var live = buildLatestCounts_("SELFTEST");
  check("live latest (最新=7 by SELFTEST)", !!live["PM|SELFTEST最新"] && live["PM|SELFTEST最新"].onhand === 7 && live["PM|SELFTEST最新"].by === "SELFTEST");
  /* 清除 SELFTEST 點貨列（由下往上刪） */
  var sh = getSheet_(COUNT_SHEET, COUNT_HEADERS);
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var r = col.length - 1; r >= 0; r--) {
      if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
    }
  }
  Logger.log(ok ? "LATESTCOUNTS SELFTEST PASS" : "LATESTCOUNTS SELFTEST FAIL");
}

/* ================= 清單排序模組（v2.6） ================= */

/**
 * 純函式：驗證並正規化 layout_save 的 items 陣列（不碰 SpreadsheetApp，可本機 Node 測試）。
 * 規則：name 必填（去空白後非空）；block 有帶須為 daily／twice／single；
 *       countSeq／orderSeq 有帶（非 null／非空字串）須為 ≥0 的有限數字；
 *       同名重複列以最後一列為準。回傳 { rows:[{name, block, countSeq, orderSeq}] }
 *       （未帶的維度為 ""），或 { error:"missing_fields" }／{ error:"bad_row", item }。
 */
function normalizeLayoutRows_(items) {
  if (!items || !items.length) return { error: "missing_fields" };
  var seen = {}, out = [];
  for (var i = 0; i < items.length; i++) {
    var r = items[i] || {};
    var name = String(r.name || "").trim();
    if (!name) return { error: "bad_row", item: r.name };
    var block = "";
    if (r.block !== undefined && r.block !== null && r.block !== "") {
      block = String(r.block);
      if (LAYOUT_BLOCKS.indexOf(block) < 0) return { error: "bad_row", item: name };
    }
    var cs = "", os = "";
    if (r.countSeq !== undefined && r.countSeq !== null && r.countSeq !== "") {
      cs = Number(r.countSeq);
      if (!isFinite(cs) || cs < 0) return { error: "bad_row", item: name };
    }
    if (r.orderSeq !== undefined && r.orderSeq !== null && r.orderSeq !== "") {
      os = Number(r.orderSeq);
      if (!isFinite(os) || os < 0) return { error: "bad_row", item: name };
    }
    var row = { name: name, block: block, countSeq: cs, orderSeq: os };
    if (seen[name] !== undefined) out[seen[name]] = row;
    else { seen[name] = out.length; out.push(row); }
  }
  return { rows: out };
}

/* 讀排序設定（可篩 store）；countSeq／orderSeq 以 whNum_ 正規化（留空＝null） */
function readLayout_(store) {
  var sh = getSheet_(LAYOUT_SHEET, LAYOUT_HEADERS);
  var last = sh.getLastRow();
  var out = [];
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, LAYOUT_HEADERS.length).getValues();
    vals.forEach(function(r) {
      if (store && String(r[0]) !== String(store)) return;
      out.push({ name: String(r[1]), block: String(r[2] || ""),
                 countSeq: whNum_(r[3]), orderSeq: whNum_(r[4]) });
    });
  }
  return out;
}

/* 排序存檔：驗 pin（店長限自己店、admin 不限）；先全體驗證，任一列不合法整批拒絕（不刪不寫）；
   全合法才整批覆寫該店列（保留其他店列，一次 setValues 寫回，舊尾列清除）。 */
function handleLayoutSave_(rec) {
  var idn = verifyPin_(rec.pin);
  if (!idn) return { ok: false, error: "auth" };
  var store = String(rec.store || "");
  if (!store) return { ok: false, error: "missing_fields" };
  if (idn.role === "manager" && idn.store !== store) return { ok: false, error: "wrong_store" };
  var norm = normalizeLayoutRows_(rec.items);
  if (norm.error) {
    var resp = { ok: false, error: norm.error };
    if (norm.item !== undefined) resp.item = norm.item;
    return resp;
  }
  var sh = getSheet_(LAYOUT_SHEET, LAYOUT_HEADERS);
  var last = sh.getLastRow();
  var kept = [];
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, LAYOUT_HEADERS.length).getValues();
    vals.forEach(function(r) { if (String(r[0]) !== store) kept.push(r); });
  }
  var all = kept.concat(norm.rows.map(function(r) {
    return [store, r.name, r.block, r.countSeq, r.orderSeq];
  }));
  var outRows = [LAYOUT_HEADERS].concat(all);
  sh.getRange(1, 1, outRows.length, LAYOUT_HEADERS.length).setValues(outRows);
  if (last > outRows.length) {
    sh.getRange(outRows.length + 1, 1, last - outRows.length, LAYOUT_HEADERS.length).clearContent();
  }
  return { ok: true, written: norm.rows.length };
}

/**
 * 排序模組自測（在 Apps Script 編輯器手動執行）：以 store="SELFTEST" 跑
 * layout_save 寫 2 列 → GET layout 讀回核對值 → 再存 1 列驗證整批覆寫（舊列消失）
 * → 壞列（countSeq=-1）整批拒絕且原資料不動 → 錯誤 pin 拒絕（auth），最後清除 SELFTEST 列。
 * 結果看 Logs：全過印 LAYOUT SELFTEST PASS。
 */
function layoutSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) {
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  function get(store) {
    var out = doGet({ parameter: { type: "layout", store: store } });
    return JSON.parse(out.getContent());
  }
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  var r1 = post({ type: "layout_save", pin: pin, store: "SELFTEST", items: [
    { name: "SELFTEST甲", block: "daily", countSeq: 2, orderSeq: 1 },
    { name: "SELFTEST乙", block: "twice", countSeq: 1, orderSeq: 2 } ] });
  Logger.log("layout_save 2 rows: " + JSON.stringify(r1));
  check("save ok written=2", r1.ok === true && r1.written === 2);
  var g1 = get("SELFTEST");
  check("get layout 2 rows", g1.ok === true && !!g1.layout && g1.layout.length === 2);
  var rowA = null;
  (g1.layout || []).forEach(function(r) { if (r.name === "SELFTEST甲") rowA = r; });
  check("row values (block daily, countSeq 2, orderSeq 1)",
    !!rowA && rowA.block === "daily" && rowA.countSeq === 2 && rowA.orderSeq === 1);
  var r2 = post({ type: "layout_save", pin: pin, store: "SELFTEST", items: [
    { name: "SELFTEST丙", block: "single", countSeq: 1, orderSeq: 1 } ] });
  Logger.log("layout_save overwrite 1 row: " + JSON.stringify(r2));
  var g2 = get("SELFTEST");
  check("overwrite leaves only 1 row", !!g2.layout && g2.layout.length === 1 && g2.layout[0].name === "SELFTEST丙");
  var r3 = post({ type: "layout_save", pin: pin, store: "SELFTEST", items: [
    { name: "SELFTEST丁", block: "daily", countSeq: -1, orderSeq: 1 } ] });
  Logger.log("layout_save bad row: " + JSON.stringify(r3));
  check("bad row rejected (bad_row)", r3.ok === false && r3.error === "bad_row");
  var g3 = get("SELFTEST");
  check("bad batch wrote nothing", !!g3.layout && g3.layout.length === 1 && g3.layout[0].name === "SELFTEST丙");
  var r4 = post({ type: "layout_save", pin: "000000", store: "SELFTEST", items: [{ name: "X", countSeq: 1 }] });
  Logger.log("layout_save bad pin: " + JSON.stringify(r4));
  check("bad pin rejected (auth)", r4.ok === false && r4.error === "auth");
  /* 清除 SELFTEST 列（由下往上刪） */
  var sh = getSheet_(LAYOUT_SHEET, LAYOUT_HEADERS);
  var last = sh.getLastRow();
  if (last > 1) {
    var col = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var r = col.length - 1; r >= 0; r--) {
      if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
    }
  }
  var g4 = get("SELFTEST");
  check("cleanup empty", !!g4.layout && g4.layout.length === 0);
  Logger.log(ok ? "LAYOUT SELFTEST PASS" : "LAYOUT SELFTEST FAIL");
}

/* ================= 品項覆寫／改名模組（v2.7） =================
   品名是全系統的 key（par設定、點貨紀錄、排序設定皆以品名對應），改名必須是「遷移」不是「覆寫」：
   handleItemEdit_ 先讀齊各表、在記憶體裡把驗證全部做完（全有全無：任一驗證不過整筆不動），才逐表寫入。
   品項覆寫表以「目錄原名」為 key 留一列（origName → newName／newUnit），讓頁面靜態目錄即時顯示新名；
   改名鏈（A→B→C）沿 newName 反查到原列更新之，最終只留一列 A→C（最終有效覆寫）。 */

/* 讀品項覆寫（可篩 store） */
function readItemOverrides_(store) {
  var shH = getSheet_(ITEMOV_SHEET, ITEMOV_HEADERS); /* 線上編輯器版以 shH 做表頭補欄（與本機舊版的 sh 寫法不同，2026-12-11 v3.6 部署時對齊） */
  if (shH.getRange(1, 5).getValue() === "") shH.getRange(1, 5).setValue("newVendor"); /* v3.3：舊表補第 5 欄表頭 */
  if (shH.getRange(1, 6).getValue() === "") shH.getRange(1, 6).setValue("deleted"); /* v3.6：舊表補第 6 欄表頭 */
  var sh = getSheet_(ITEMOV_SHEET, ITEMOV_HEADERS);
  var last = sh.getLastRow();
  var out = [];
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, ITEMOV_HEADERS.length).getValues();
    vals.forEach(function(r) {
      if (store && String(r[0]) !== String(store)) return;
      out.push({ origName: String(r[1]), newName: String(r[2]), newUnit: String(r[3]), newVendor: String(r[4] || ""), deleted: String(r[5] || "") === "1" });
    });
  }
  return out;
}

/* 改名／改單位：驗 pin（店長限自己店、admin 不限）→ 驗證（存在性 not_found、同名衝突 name_conflict）
   → 遷移 par設定（品名＋單位）／排序設定（品名）／點貨紀錄（品名，含歷史列）→ upsert 品項覆寫 */
function handleItemEdit_(rec) {
  var idn = verifyPin_(rec.pin);
  if (!idn) return { ok: false, error: "auth" };
  var store = String(rec.store || "");
  var origName = String(rec.origName || "").trim();
  var newName = String(rec.newName || "").trim();
  var newUnit = String(rec.newUnit || "").trim();
  var newVendor = String(rec.newVendor || "").trim(); /* v3.3 選填：留空＝不改廠商 */
  var vendor = String(rec.vendor || "").trim(); /* v3.9 目前廠商：同店同名品項掛在兩家廠商時用來指定哪一列 */
  if (!store || !origName || !newName || !newUnit) return { ok: false, error: "missing_fields" };
  if (newVendor && (newVendor.length > 40 || newVendor.indexOf("|") >= 0)) return { ok: false, error: "bad_vendor" };
  if (idn.role === "manager" && idn.store !== store) return { ok: false, error: "wrong_store" };

  /* ---- 驗證階段（只讀不寫）：par設定裡 origName 須存在、newName 不可撞該店其他品項 ---- */
  var psh = getSheet_(PAR_SHEET, PAR_HEADERS);
  var parLast = psh.getLastRow();
  var parVals = parLast > 1 ? psh.getRange(2, 1, parLast - 1, PAR_HEADERS.length).getValues() : [];
  var dup = sameNameVendors_(parVals, store, origName).length > 1; /* v3.9 */
  if (dup && !vendor) return { ok: false, error: "vendor_required" };
  var parRowIdx = [];
  var conflict = false;
  parVals.forEach(function(r, i) {
    if (String(r[0]) !== store) return;
    if (String(r[2]) === origName) { if (!dup || String(r[1]) === vendor) parRowIdx.push(i + 2); }
    else if (String(r[2]) === newName) conflict = true;
  });
  if (!parRowIdx.length) return { ok: false, error: "not_found" };
  if (newName !== origName && conflict) return { ok: false, error: "name_conflict" };
  var curVendor = String(parVals[parRowIdx[0] - 2][1]);
  var vendorChanged = !!newVendor && newVendor !== curVendor;
  /* v3.9：移到另一家廠商、而那家已有同名品項 → 會變成兩列相同，拒絕 */
  if (dup && vendorChanged && newName === origName
      && sameNameVendors_(parVals, store, origName).indexOf(newVendor) >= 0) return { ok: false, error: "name_conflict" };

  var lsh = getSheet_(LAYOUT_SHEET, LAYOUT_HEADERS);
  var layLast = lsh.getLastRow();
  var layVals = layLast > 1 ? lsh.getRange(2, 1, layLast - 1, LAYOUT_HEADERS.length).getValues() : [];
  var layRowIdx = [];
  layVals.forEach(function(r, i) {
    if (String(r[0]) === store && String(r[1]) === origName) layRowIdx.push(i + 2);
  });

  var csh = getSheet_(COUNT_SHEET, COUNT_HEADERS);
  var cntLast = csh.getLastRow();
  var cntVals = cntLast > 1 ? csh.getRange(2, 1, cntLast - 1, COUNT_HEADERS.length).getValues() : [];
  var cntRowIdx = [];
  cntVals.forEach(function(r, i) {
    if (String(r[0]) === store && String(r[4]) === origName && (!dup || String(r[3]) === vendor)) cntRowIdx.push(i + 2);
  });

  var osh = getSheet_(ITEMOV_SHEET, ITEMOV_HEADERS);
  var ovLast = osh.getLastRow();
  var ovVals = ovLast > 1 ? osh.getRange(2, 1, ovLast - 1, ITEMOV_HEADERS.length).getValues() : [];
  var ovChainIdx = 0, ovOrigIdx = 0;
  ovVals.forEach(function(r, i) {
    if (String(r[0]) !== store) return;
    if (dup && String(r[4] || "") && String(r[4]) !== vendor) return; /* v3.9：這列覆寫屬於另一家廠商的同名品項 */
    if (String(r[2]) === origName) ovChainIdx = i + 2;      /* 改名鏈：目前有效名（newName）就是 origName 的那一列 */
    else if (String(r[1]) === origName) ovOrigIdx = i + 2;  /* 覆寫原名恰為 origName 的列（防禦性，次優先） */
  });

  /* ---- 寫入階段（驗證已全過才走到這裡） ---- */
  parRowIdx.forEach(function(idx) {
    if (vendorChanged) psh.getRange(idx, 2).setValue(newVendor);
    psh.getRange(idx, 3).setValue(newName);
    psh.getRange(idx, 4).setValue(newUnit);
  });
  if (dup && newName !== origName) {
    /* v3.9：排序設定只以品名為 key，另一家廠商還在用舊名 → 保留舊列，新名另加一列（同順序） */
    layRowIdx.forEach(function(idx, n) {
      var lr = layVals[idx - 2].slice(); lr[1] = newName;
      writeRow_(lsh, layLast + 1 + n, lr, []);
    });
  } else {
    layRowIdx.forEach(function(idx) { lsh.getRange(idx, 2).setValue(newName); });
  }
  cntRowIdx.forEach(function(idx) { if (vendorChanged) csh.getRange(idx, 4).setValue(newVendor); csh.getRange(idx, 5).setValue(newName); });
  var ovIdx = ovChainIdx || ovOrigIdx;
  if (ovIdx) {
    osh.getRange(ovIdx, 3).setValue(newName);
    osh.getRange(ovIdx, 4).setValue(newUnit);
    if (vendorChanged || dup) osh.getRange(ovIdx, 5).setValue(newVendor || curVendor); /* v3.9：同名時一律記下廠商 */
} else {
    writeRow_(osh, ovLast + 1, [store, origName, newName, newUnit, vendorChanged ? newVendor : (dup ? curVendor : "")], []);
  }
  return { ok: true, store: store, origName: origName, newName: newName, newUnit: newUnit, newVendor: vendorChanged ? newVendor : curVendor,
           migrated: { par: parRowIdx.length, layout: layRowIdx.length, counts: cntRowIdx.length } };
}


/* v3.9 純函式：某店某品名在 par設定 裡掛在哪些廠商（去重） */
function sameNameVendors_(parVals, store, name) {
  var out = [];
  parVals.forEach(function(r) {
    if (String(r[0]) === store && String(r[2]) === name && out.indexOf(String(r[1])) < 0) out.push(String(r[1]));
  });
  return out;
}

/* v3.6：店長刪除品項（2026-12-11 Erica 核准）——品項覆寫加第 6 欄 deleted 旗標。
   POST {type:"item_delete", pin, store, item, deleted} —— item 為品項現行名；
   deleted 缺省 true（刪除），false＝復原。驗 pin（店長限自己店、admin 不限）；
   par設定裡要有此品項（現行名）否則 not_found。刪除不動 par／叫貨紀錄，
   只是覆寫旗標讓前端目錄不再顯示；復原清除旗標即回來。 */
function handleItemDelete_(rec) {
  var idn = verifyPin_(rec.pin);
  if (!idn) return { ok: false, error: "auth" };
  var store = String(rec.store || "");
  var item = String(rec.item || "").trim();
  var deleted = rec.deleted !== false;
  var vendor = String(rec.vendor || "").trim(); /* v3.9 目前廠商（同名品項有兩家廠商時必帶） */
  if (!store || !item) return { ok: false, error: "missing_fields" };
  if (idn.role === "manager" && idn.store !== store) return { ok: false, error: "wrong_store" };
  var psh = getSheet_(PAR_SHEET, PAR_HEADERS);
  var pLast = psh.getLastRow();
  var pVals = pLast > 1 ? psh.getRange(2, 1, pLast - 1, PAR_HEADERS.length).getValues() : [];
  var dup = sameNameVendors_(pVals, store, item).length > 1; /* v3.9 */
  if (dup && !vendor) return { ok: false, error: "vendor_required" };
  var found = false;
  pVals.forEach(function(r) {
    if (String(r[0]) === store && String(r[2]) === item && (!dup || String(r[1]) === vendor)) found = true;
  });
  if (!found) return { ok: false, error: "not_found" };
  var osh = getSheet_(ITEMOV_SHEET, ITEMOV_HEADERS);
  if (osh.getRange(1, 6).getValue() === "") osh.getRange(1, 6).setValue("deleted");
  var ovLast = osh.getLastRow();
  var ovVals = ovLast > 1 ? osh.getRange(2, 1, ovLast - 1, ITEMOV_HEADERS.length).getValues() : [];
  var ovIdx = 0;
  ovVals.forEach(function(r, i) {
    if (String(r[0]) !== store) return;
    if (dup && String(r[4] || "") && String(r[4]) !== vendor) return; /* v3.9：另一家廠商的同名品項 */
    if (String(r[2]) === item || String(r[1]) === item) ovIdx = i + 2;
  });
  if (ovIdx) {
    osh.getRange(ovIdx, 6).setValue(deleted ? "1" : "");
    if (dup) osh.getRange(ovIdx, 5).setValue(vendor);
  } else {
    if (!deleted) return { ok: true, store: store, item: item, deleted: false, noop: true };
    writeRow_(osh, ovLast + 1, [store, item, item, "", dup ? vendor : "", "1"], []);
  }
  return { ok: true, store: store, item: item, deleted: deleted };
}

/**
 * 刪除品項自測（編輯器手動執行）：SELFTEST 建 par 一品項 → item_delete 刪除
 * → item_overrides 讀回 deleted=true → deleted:false 復原 → 讀回旗標清除
 * → 不存在品項 not_found、錯誤 pin auth → 清除 SELFTEST 列。全過印 ITEMDELETE SELFTEST PASS。
 */
function itemDeleteSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) {
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  function getOv(store) {
    var out = doGet({ parameter: { type: "item_overrides", store: store } });
    return JSON.parse(out.getContent());
  }
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  Logger.log("par setup: " + JSON.stringify(post({ type: "par", pin: pin, store: "SELFTEST", rows: [
    { vendor: "PM", item: "SELFTEST刪除", unit: "包", par: 3 } ] })));
  var d1 = post({ type: "item_delete", pin: pin, store: "SELFTEST", item: "SELFTEST刪除", deleted: true });
  Logger.log("item_delete: " + JSON.stringify(d1));
  check("delete ok", d1.ok === true && d1.deleted === true);
  var ov1 = getOv("SELFTEST");
  check("override shows deleted", ov1.overrides.length === 1 && ov1.overrides[0].deleted === true);
  var d2 = post({ type: "item_delete", pin: pin, store: "SELFTEST", item: "SELFTEST刪除", deleted: false });
  Logger.log("item_restore: " + JSON.stringify(d2));
  check("restore ok", d2.ok === true && d2.deleted === false);
  var ov2 = getOv("SELFTEST");
  check("override restored (deleted falsy)", ov2.overrides.length === 1 && !ov2.overrides[0].deleted);
  var d3 = post({ type: "item_delete", pin: pin, store: "SELFTEST", item: "SELFTEST不存在", deleted: true });
  check("not_found rejected", d3.ok === false && d3.error === "not_found");
  var d4 = post({ type: "item_delete", pin: "wrong-pin", store: "SELFTEST", item: "SELFTEST刪除", deleted: true });
  check("auth rejected", d4.ok === false && d4.error === "auth");
  [[PAR_SHEET, PAR_HEADERS], [ITEMOV_SHEET, ITEMOV_HEADERS]].forEach(function(cfg) {
    var sh = getSheet_(cfg[0], cfg[1]);
    var last = sh.getLastRow();
    if (last < 2) return;
    var col = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var r = col.length - 1; r >= 0; r--) {
      if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
    }
  });
  var ov3 = getOv("SELFTEST");
  check("cleanup empty", ov3.ok === true && ov3.overrides.length === 0);
  Logger.log(ok ? "ITEMDELETE SELFTEST PASS" : "ITEMDELETE SELFTEST FAIL");
}

/**
 * 品項覆寫模組自測（在 Apps Script 編輯器手動執行）：以 store="SELFTEST" 跑
 * 建 par 兩品項＋排序一列＋點貨一列 → 改名+改單位 → 核對 par／排序／點貨彙總三處已遷移
 * → GET item_overrides 讀回 → 再改名（改名鏈 A→B→C：覆寫仍只一列、origName 不變）
 * → 改名撞另一品項應拒絕（name_conflict）且資料不動 → 不存在品項應拒絕（not_found）
 * → 改廠商（PM→CL，v3.3）：par／點貨彙總／覆寫 newVendor 三處同步遷移；含「|」的廠商應拒絕（bad_vendor）
 * → 錯誤 pin 應拒絕（auth），最後清除 SELFTEST 列（par／排序／點貨／品項覆寫）。
 * 結果看 Logs：全過印 ITEMEDIT SELFTEST PASS。
 */
function itemEditSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) {
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  function getOv(store) {
    var out = doGet({ parameter: { type: "item_overrides", store: store } });
    return JSON.parse(out.getContent());
  }
  var tz = TZ_TORONTO;
  var today = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  function parOf(name) {
    var found = null;
    readPar_("SELFTEST").forEach(function(p) { if (String(p.item) === name) found = p; });
    return found;
  }
  Logger.log("par setup: " + JSON.stringify(post({ type: "par", pin: pin, store: "SELFTEST", rows: [
    { vendor: "PM", item: "SELFTEST甲", unit: "包", par: 10 },
    { vendor: "PM", item: "SELFTEST乙", unit: "罐", par: 5 } ] })));
  Logger.log("layout setup: " + JSON.stringify(post({ type: "layout_save", pin: pin, store: "SELFTEST", items: [
    { name: "SELFTEST甲", block: "daily", countSeq: 1, orderSeq: 1 } ] })));
  Logger.log("count setup: " + JSON.stringify(post({ type: "count_save", store: "SELFTEST", date: today,
    zone: "後場", by: "SELFTEST", rows: [{ vendor: "PM", item: "SELFTEST甲", onhand: 7 }] })));
  var e1 = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST甲", newName: "SELFTEST甲改", newUnit: "箱" });
  Logger.log("item_edit 1 (rename+unit): " + JSON.stringify(e1));
  check("edit1 ok", e1.ok === true);
  check("par migrated (new name + unit 箱)", !!parOf("SELFTEST甲改") && String(parOf("SELFTEST甲改").unit) === "箱");
  check("par old name gone", !parOf("SELFTEST甲"));
  var lay1 = readLayout_("SELFTEST");
  check("layout migrated", lay1.length === 1 && lay1[0].name === "SELFTEST甲改");
  var sum1 = buildCountSummary_("SELFTEST", today);
  check("counts migrated (summary item 甲改, total 7)", sum1.counts.length === 1
    && sum1.counts[0].item === "SELFTEST甲改" && sum1.counts[0].total === 7);
  var ov1 = getOv("SELFTEST");
  check("override row (orig 甲 → 甲改/箱)", ov1.ok === true && ov1.overrides.length === 1
    && ov1.overrides[0].origName === "SELFTEST甲" && ov1.overrides[0].newName === "SELFTEST甲改"
    && ov1.overrides[0].newUnit === "箱");
  var e2 = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST甲改", newName: "SELFTEST甲改二", newUnit: "盒" });
  Logger.log("item_edit 2 (chain): " + JSON.stringify(e2));
  check("edit2 ok", e2.ok === true);
  var ov2 = getOv("SELFTEST");
  check("chain override single row (orig 甲 → 甲改二/盒)", ov2.overrides.length === 1
    && ov2.overrides[0].origName === "SELFTEST甲" && ov2.overrides[0].newName === "SELFTEST甲改二"
    && ov2.overrides[0].newUnit === "盒");
  check("chain par (甲改二/盒)", !!parOf("SELFTEST甲改二") && String(parOf("SELFTEST甲改二").unit) === "盒");
  var e2b = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST甲改二", newName: "SELFTEST甲改二", newUnit: "盒", newVendor: "CL" });
  Logger.log("item_edit 2b (vendor PM->CL): " + JSON.stringify(e2b));
  check("edit2b ok (vendor change)", e2b.ok === true);
  check("par vendor migrated (CL)", !!parOf("SELFTEST甲改二") && String(parOf("SELFTEST甲改二").vendor) === "CL");
  var sum2 = buildCountSummary_("SELFTEST", today);
  check("counts vendor migrated (summary vendor CL, total 7)", sum2.counts.length === 1
    && sum2.counts[0].vendor === "CL" && sum2.counts[0].total === 7);
  var ov2b = getOv("SELFTEST");
  check("override newVendor (orig 甲 -> CL)", ov2b.overrides.length === 1 && ov2b.overrides[0].newVendor === "CL");
  var e2c = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST甲改二", newName: "SELFTEST甲改二", newUnit: "盒", newVendor: "PM|bad" });
  Logger.log("item_edit bad vendor: " + JSON.stringify(e2c));
  check("bad vendor rejected (bad_vendor)", e2c.ok === false && e2c.error === "bad_vendor");
  var e3 = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST甲改二", newName: "SELFTEST乙", newUnit: "盒" });
  Logger.log("item_edit conflict: " + JSON.stringify(e3));
  check("conflict rejected (name_conflict)", e3.ok === false && e3.error === "name_conflict");
  check("conflict wrote nothing", !!parOf("SELFTEST甲改二") && !!parOf("SELFTEST乙"));
  var e4 = post({ type: "item_edit", pin: pin, store: "SELFTEST",
    origName: "SELFTEST不存在", newName: "SELFTEST新", newUnit: "包" });
  Logger.log("item_edit not found: " + JSON.stringify(e4));
  check("missing item rejected (not_found)", e4.ok === false && e4.error === "not_found");
  var e5 = post({ type: "item_edit", pin: "000000", store: "SELFTEST",
    origName: "SELFTEST甲改二", newName: "SELFTEST甲改三", newUnit: "盒" });
  Logger.log("item_edit bad pin: " + JSON.stringify(e5));
  check("bad pin rejected (auth)", e5.ok === false && e5.error === "auth");
  /* 清除 SELFTEST 列（par／排序／點貨／品項覆寫，四表 store 皆在第 1 欄，由下往上刪） */
  [[PAR_SHEET, PAR_HEADERS], [LAYOUT_SHEET, LAYOUT_HEADERS], [COUNT_SHEET, COUNT_HEADERS], [ITEMOV_SHEET, ITEMOV_HEADERS]].forEach(function(cfg) {
    var sh = getSheet_(cfg[0], cfg[1]);
    var last = sh.getLastRow();
    if (last > 1) {
      var col = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var r = col.length - 1; r >= 0; r--) {
        if (String(col[r][0]) === "SELFTEST") sh.deleteRow(r + 2);
      }
    }
  });
  var ov3 = getOv("SELFTEST");
  check("cleanup empty", ov3.ok === true && ov3.overrides.length === 0 && !parOf("SELFTEST甲改二"));
  Logger.log(ok ? "ITEMEDIT SELFTEST PASS" : "ITEMEDIT SELFTEST FAIL");
}

/**
 * v3.9 同名品項自測（在 Apps Script 編輯器手動執行）：以 store="SELFTEST" 建兩家廠商同名品項（BM、HT）＋各一筆點貨
 * → 未帶 vendor 應拒絕（vendor_required）→ 只改 HT 那筆的品名與單位，BM 不受影響（par／點貨／覆寫）
 * → 移到已有同名品項的廠商應拒絕（name_conflict）→ 只刪 HT，BM 沒有刪除旗標。最後清除 SELFTEST 列。
 * 結果看 Logs：全過印 SAMENAME SELFTEST PASS。
 */
function sameNameSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) { return JSON.parse(doPost({ postData: { contents: JSON.stringify(obj) } }).getContent()); }
  var S = "SELFTEST", N = "SELFTEST同名", today = Utilities.formatDate(new Date(), TZ_TORONTO, "yyyy-MM-dd");
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  function par(v, name) { return readPar_(S).filter(function(p) { return String(p.vendor) === v && String(p.item) === name; }).length; }
  function cnt(v, name) { return readCounts_(S, today).filter(function(c) { return String(c.vendor) === v && String(c.item) === name; }).length; }
  function edit(o) { o.type = "item_edit"; o.pin = pin; o.store = S; return post(o); }
  function clean() {
    [[PAR_SHEET, PAR_HEADERS], [LAYOUT_SHEET, LAYOUT_HEADERS], [COUNT_SHEET, COUNT_HEADERS], [ITEMOV_SHEET, ITEMOV_HEADERS]].forEach(function(cfg) {
      var sh = getSheet_(cfg[0], cfg[1]), last = sh.getLastRow();
      if (last <= 1) return;
      var col = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var r = col.length - 1; r >= 0; r--) if (String(col[r][0]) === S) sh.deleteRow(r + 2);
    });
  }
  clean();
  try {
    post({ type: "par", pin: pin, store: S, rows: [{ vendor: "BM", item: N, unit: "磅", par: 50 }, { vendor: "HT", item: N, unit: "磅", par: 50 }] });
    post({ type: "layout_save", pin: pin, store: S, items: [{ name: N, block: "daily", countSeq: 1, orderSeq: 1 }] });
    post({ type: "count_save", store: S, date: today, zone: "後場", by: S, rows: [{ vendor: "BM", item: N, onhand: 7 }, { vendor: "HT", item: N, onhand: 9 }] });
    var a = edit({ origName: N, newName: N, newUnit: "箱", newVendor: "HT" });
    check("no vendor rejected (vendor_required)", a.ok === false && a.error === "vendor_required" && par("BM", N) === 1 && par("HT", N) === 1);
    var m = edit({ vendor: "HT", origName: N, newName: N, newUnit: "磅", newVendor: "BM" });
    check("move onto same name rejected (name_conflict)", m.ok === false && m.error === "name_conflict" && par("HT", N) === 1);
    var b = edit({ vendor: "HT", origName: N, newName: N + "改", newUnit: "箱", newVendor: "HT" });
    check("edit HT only", b.ok === true && b.migrated.par === 1 && b.migrated.counts === 1);
    check("BM par untouched", par("BM", N) === 1 && String(readPar_(S).filter(function(p) { return String(p.vendor) === "BM"; })[0].unit) === "磅");
    check("HT par renamed", par("HT", N + "改") === 1 && par("HT", N) === 0);
    check("counts split", cnt("BM", N) === 1 && cnt("HT", N + "改") === 1);
    check("layout keeps both names", readLayout_(S).length === 2);
    edit({ vendor: "HT", origName: N + "改", newName: N, newUnit: "磅", newVendor: "HT" }); /* 改名回同名：同店同名應擋 */
    check("rename back onto same name rejected", par("HT", N + "改") === 1);
    post({ type: "par", pin: pin, store: S, rows: [{ vendor: "KW", item: N, unit: "磅", par: 1 }] });
    var d0 = post({ type: "item_delete", pin: pin, store: S, item: N });
    check("delete without vendor rejected", d0.ok === false && d0.error === "vendor_required");
    var d1 = post({ type: "item_delete", pin: pin, store: S, vendor: "KW", item: N });
    var ov = readItemOverrides_(S).filter(function(o) { return o.deleted; });
    check("delete KW only", d1.ok === true && ov.length === 1 && ov[0].newVendor === "KW");
  } finally { clean(); }
  check("cleanup empty", readPar_(S).length === 0 && readItemOverrides_(S).length === 0);
  Logger.log(ok ? "SAMENAME SELFTEST PASS" : "SAMENAME SELFTEST FAIL");
}

/* ================= 總公司倉庫模組 ================= */

function whNum_(v) {
  if (v === "" || v === null || v === undefined) return null;
  var n = Number(v);
  return isNaN(n) ? null : n;
}

/**
 * 純函式：由品項主檔列與異動列（皆為不含表頭的 2D 陣列，時間欄須為 "yyyy-MM-dd HH:mm:ss" 字串）
 * 計算每項帳面庫存。此函式不碰 SpreadsheetApp，可在本機以 Node 單獨測試。
 * 規則：沿列序處理；遇到「期初／點貨校準」→ base=qty、net 歸零、記 lastCountDate；
 *       「入庫」net+=qty；「出貨」net-=qty。book = base==null ? null : base+net。
 */
function computeWhStateFrom_(itemRows, moveRows, todayStr) {
  function num(v) {
    if (v === "" || v === null || v === undefined) return null;
    var n = Number(v);
    return isNaN(n) ? null : n;
  }
  function parseDay(s) {
    var m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }
  function fmtDay(ms) {
    var d = new Date(ms);
    function p(x) { return String(x).padStart(2, "0"); }
    return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate());
  }
  var todayMs = parseDay(todayStr);
  var state = {};
  var order = [];
  (itemRows || []).forEach(function(r) {
    var name = String(r[0] || "");
    if (!name) return;
    var useTotal = (num(r[6]) || 0) + (num(r[7]) || 0) + (num(r[8]) || 0);
    state[name] = {
      item: name, short: String(r[1] || ""), unit: String(r[2] || ""), zone: String(r[3] || ""),
      safety: num(r[9]), useTotal: Math.round(useTotal * 100) / 100,
      base: null, net: 0, lastCountDate: ""
    };
    order.push(name);
  });
  (moveRows || []).forEach(function(r) {
    var st = state[String(r[2] || "")];
    if (!st) return;
    var type = String(r[1] || "");
    var qty = num(r[3]);
    var date = String(r[0] || "").slice(0, 10);
    if (type === "期初" || type === "點貨校準") {
      if (qty !== null) { st.base = qty; st.net = 0; st.lastCountDate = date; }
    } else if (type === "入庫") {
      if (qty !== null) st.net += qty;
    } else if (type === "出貨") {
      if (qty !== null) st.net -= qty;
    }
  });
  return order.map(function(name) {
    var st = state[name];
    var book = (st.base === null) ? null : Math.round((st.base + st.net) * 100) / 100;
    var daysSince = null;
    if (st.lastCountDate && todayMs !== null) {
      var cms = parseDay(st.lastCountDate);
      if (cms !== null) daysSince = Math.round((todayMs - cms) / 86400000);
    }
    var estDaysLeft = null, runOutDate = null;
    if (book !== null && st.useTotal > 0) {
      estDaysLeft = Math.round(book / st.useTotal * 30.4375);
      if (todayMs !== null) runOutDate = fmtDay(todayMs + estDaysLeft * 86400000);
    }
    return {
      item: st.item, short: st.short, unit: st.unit, zone: st.zone,
      book: book, lastCountDate: st.lastCountDate || null, daysSinceCount: daysSince,
      useTotal: st.useTotal, safety: st.safety,
      low: (book !== null && st.safety !== null && book < st.safety),
      estDaysLeft: estDaysLeft, runOutDate: runOutDate
    };
  });
}

/* 讀表 → 正規化（Date 欄位轉字串）→ 計算帳面狀態 */
function readWhState_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = TZ_TORONTO;
  function norm(rows, dateCols) {
    return rows.map(function(r) {
      return r.map(function(v, i) {
        if (v instanceof Date) return Utilities.formatDate(v, tz, "yyyy-MM-dd HH:mm:ss");
        return v;
      });
    });
  }
  var ish = getSheet_(WH_ITEM_SHEET, WH_ITEM_HEADERS);
  var msh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  var items = ish.getLastRow() > 1 ? ish.getRange(2, 1, ish.getLastRow() - 1, WH_ITEM_HEADERS.length).getValues() : [];
  var moves = msh.getLastRow() > 1 ? msh.getRange(2, 1, msh.getLastRow() - 1, WH_MOVE_HEADERS.length).getValues() : [];
  var todayStr = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd");
  return computeWhStateFrom_(norm(items, [5]), norm(moves, [0]), todayStr);
}

function whItemNames_() {
  var sh = getSheet_(WH_ITEM_SHEET, WH_ITEM_HEADERS);
  var set = {};
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function(r) { set[String(r[0])] = true; });
  }
  return set;
}

function orderRefOf_(o) {
  return String(o.submittedAt) + "|" + String(o.store) + "|" + String(o.orderedBy || "");
}

/* v3.1：單一 orderRef 是否已有對應出貨異動（出貨或收貨確認皆寫「出貨」列） */
function whOrderRefDone_(ref) {
  var msh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  if (msh.getLastRow() <= 1) return false;
  var mv = msh.getRange(2, 1, msh.getLastRow() - 1, WH_MOVE_HEADERS.length).getValues();
  for (var i = 0; i < mv.length; i++) {
    if (String(mv[i][1]) !== "出貨") continue;
    var note = String(mv[i][6] || "");
    if (note.indexOf("orderRef:") === 0 && note.slice("orderRef:".length).split("；")[0] === String(ref)) return true;
  }
  return false;
}

/* v3.1：待收貨清單按身分過濾——admin／warehouse／二店店長看全部（Ike／Elsa 看他店待收貨為唯讀追蹤），其他店長只看自己店 */
function pendingWhOrdersFor_(idn, limit) {
  var all = pendingWhOrders_(limit);
  if (!idn) return [];
  if (idn.role === "admin" || idn.role === "warehouse" || idn.role === "driver") return all;
  if (idn.role === "manager" && String(idn.store) === "二店") return all;
  if (idn.role === "manager") return all.filter(function(o) { return String(o.store) === String(idn.store); });
  return [];
}

/* 待出貨：叫貨紀錄中 vendor=HQ 的訂單（最新在前）。
   v3.4：改為逐項勾選制——訂單附 picked（已勾選品項 {item: qty}），全部品項勾選完才離開清單；
   v3.2 以前「任一筆出貨異動就整張單消失」已廢除。 */
function pendingWhOrders_(limit) {
  var orders = readOrders_(limit || 300);
  var msh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  var mv = [];
  if (msh.getLastRow() > 1) {
    mv = msh.getRange(2, 1, msh.getLastRow() - 1, WH_MOVE_HEADERS.length).getValues();
  }
  return orders.filter(function(o) { return String(o.vendor) === HQ_VENDOR; })
    .map(function(o) {
      var ref = orderRefOf_(o);
      return { ref: ref, submittedAt: o.submittedAt, store: o.store,
               orderedBy: o.orderedBy, items: o.items || [], itemCount: o.itemCount,
               picked: whPickedFromMoves_(mv, ref) };
    })
    .filter(function(o) { return !whOrderComplete_(o.items, o.picked); });
}

function appendWhMoves_(rows) {
  var sh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  var start = sh.getLastRow() + 1;
  sh.getRange(start, 1, rows.length, 1).setNumberFormat("@");
  sh.getRange(start, 1, rows.length, WH_MOVE_HEADERS.length).setValues(rows);
  return rows.length;
}

/* v2.8：多倫多時間格式化（唯一入口，勿再直接呼叫 formatDate 搭配其他時區） */
function fmtToronto_(d, pattern) {
  return Utilities.formatDate(d, TZ_TORONTO, pattern || "yyyy-MM-dd HH:mm:ss");
}

function whNow_() {
  return fmtToronto_(new Date());
}

/**
 * 時區自測（在 Apps Script 編輯器手動執行）：以固定 UTC 時刻驗證多倫多格式化輸出。
 * 案例一即 Andy 實測情境：多倫多 2026-12-07 19:26:24（EST，UTC-5）＝ UTC 2026-12-08 00:26:24，
 * 舊版用台北時區會顯示成 2026-12-08 08:26:24（像未來時間）。
 * 案例二驗夏令時間 EDT（UTC-4）。全過印 TZ SELFTEST PASS。
 */
function tzSelfTest() {
  var ok = true;
  function check(label, got, expect) {
    var pass = (got === expect);
    if (!pass) ok = false;
    Logger.log(label + ": got=" + got + " expect=" + expect + " " + (pass ? "OK" : "FAIL"));
  }
  check("winter EST (Andy case)", fmtToronto_(new Date(Date.UTC(2026, 11, 8, 0, 26, 24))), "2026-12-07 19:26:24");
  check("summer EDT", fmtToronto_(new Date(Date.UTC(2026, 6, 15, 16, 0, 0))), "2026-07-15 12:00:00");
  check("date-only winter", fmtToronto_(new Date(Date.UTC(2026, 11, 8, 0, 26, 24)), "yyyy-MM-dd"), "2026-12-07");
  var now = whNow_();
  check("whNow_ format", /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(now) ? "fmt-ok" : now, "fmt-ok");
  Logger.log("whNow_=" + now + " fmtToronto_(now)=" + fmtToronto_(new Date()));
  Logger.log(ok ? "TZ SELFTEST PASS" : "TZ SELFTEST FAIL");
}

/**
 * v2.9 倉庫密碼自測（在 Apps Script 編輯器手動執行）：把暫時測試密碼的雜湊寫入「倉庫密碼」分頁，
 * 驗 Larry 驗證通過、管理密碼經 verifyWhPin_ 仍通過、錯誤密碼被拒，最後還原正式雜湊。
 * 結果看「執行紀錄／Logs」：全部通過會印 WHPW SELFTEST PASS。
 */
function whPwSelfTest() {
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  var sh = getSheet_(WH_PW_SHEET, WH_PW_HEADERS);
  /* 記下正式列位置與原值，測完還原 */
  var last = sh.getLastRow();
  var rowIdx = -1, origHash = "";
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === "warehouse-larry") { rowIdx = i + 2; origHash = String(rows[i][1] || ""); break; }
    }
  }
  var testPin = "135790"; /* 自測專用暫時密碼，非 Larry 正式密碼 */
  try {
    if (rowIdx < 0) {
      rowIdx = sh.getLastRow() + 1;
      sh.getRange(rowIdx, 1, 1, 2).setValues([["warehouse-larry", whPinHash_(testPin)]]);
    } else {
      sh.getRange(rowIdx, 2).setValue(whPinHash_(testPin));
    }
    var idn = verifyWhLarry_(testPin);
    check("Larry test pin accepted", !!idn && idn.role === "warehouse" && idn.name === "Larry");
    check("wrong pin rejected", verifyWhLarry_("000000") === null);
    var viaWh = verifyWhPin_(testPin);
    check("Larry pin accepted via verifyWhPin_", !!viaWh && viaWh.role === "warehouse");
    var adminPin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
    var adm = adminPin ? verifyWhPin_(adminPin) : null;
    check("admin pin still accepted via verifyWhPin_", !!adm && adm.role === "admin");
  } finally {
    if (origHash) sh.getRange(rowIdx, 2).setValue(origHash);
    else if (rowIdx > 0) sh.getRange(rowIdx, 1, 1, 2).clearContent();
  }
  check("hash restored", readWhLarryHash_() === origHash.toLowerCase());
  Logger.log(ok ? "WHPW SELFTEST PASS" : "WHPW SELFTEST FAIL");
}

/* v3.2：倉庫寫入分權（純函式，供 whRoleSelfTest 合成身分測試）：
   admin／warehouse（Larry 專屬密碼）→ 三種寫入全可；
   driver（東東取貨密碼）→ wh_out（整單出貨）與 wh_pick（v3.4 逐項勾選取貨）；
   manager → 全部不可（店長只看清單，不做倉庫寫入）；
   其他身分 → 全部不可。 */
function whRoleAllowed_(idn, type) {
  if (!idn) return false;
  if (idn.role === "admin" || idn.role === "warehouse") return true;
  if (idn.role === "driver") return type === "wh_out" || type === "wh_pick";
  return false;
}

/* v3.4：取貨勾選狀態——掃「倉庫異動」列，算某 orderRef 已勾選的品項 {item: qty}（純函式，whPickSelfTest 測）。
   出貨列（note 帶 orderRef）→ 勾選（qty 可為 0＝未取，也算處理完）；note 含「取消取貨」的列 → 取消該品項勾選。 */
function whPickedFromMoves_(rows, ref) {
  var map = {};
  (rows || []).forEach(function(r) {
    var note = String(r[6] || "");
    if (note.indexOf("orderRef:") !== 0) return;
    if (note.slice("orderRef:".length).split("；")[0] !== String(ref)) return;
    var item = String(r[2]);
    if (note.indexOf("取消取貨") >= 0) { delete map[item]; return; }
    if (String(r[1]) === "出貨") map[item] = Number(r[3]) || 0;
  });
  return map;
}

function whPickedForRef_(ref) {
  var msh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  if (msh.getLastRow() <= 1) return {};
  var mv = msh.getRange(2, 1, msh.getLastRow() - 1, WH_MOVE_HEADERS.length).getValues();
  return whPickedFromMoves_(mv, ref);
}

/* v3.4：訂單是否全部品項都已勾選（qty>0 的訂單行都要在 picked 裡；勾 0＝未取也算處理完） */
function whOrderComplete_(orderItems, picked) {
  var req = (orderItems || []).filter(function(l) { return (Number(l.qty) || 0) > 0; });
  if (!req.length) return false;
  return req.every(function(l) { return Object.prototype.hasOwnProperty.call(picked, String(l.item)); });
}

/* v3.4：逐項勾選／取消（handleWhPost_ 驗完身分與 by 後分流到這裡）。
   勾選＝寫一筆「出貨」異動（qty 可 0＝未取、note 註明）；取消＝寫一筆「入庫」取消列還原帳面並消掉勾選狀態。
   重複勾選／重複取消回 already，不重複寫入。 */
function handleWhPick_(rec, idn, by) {
  if (!rec.orderRef || !rec.store || !rec.item) return { ok: false, error: "missing_fields" };
  var names = whItemNames_();
  var item = String(rec.item);
  if (!names[item]) return { ok: false, error: "bad_row", item: rec.item };
  var picked = whPickedForRef_(rec.orderRef);
  var has = Object.prototype.hasOwnProperty.call(picked, item);
  var now = whNow_();
  var note = "orderRef:" + String(rec.orderRef);
  if (rec.picked) {
    if (has) return { ok: true, already: true, picked: picked };
    var q = whNum_(rec.qty);
    if (q === null || q < 0) return { ok: false, error: "bad_row", item: rec.item };
    if (q === 0) note += "；未取";
    appendWhMoves_([[now, "出貨", item, q, String(rec.store), by, note]]);
    picked[item] = q;
    return { ok: true, written: 1, picked: picked };
  }
  if (!has) return { ok: true, already: true, picked: picked };
  appendWhMoves_([[now, "入庫", item, picked[item], String(rec.store), by, note + "；取消取貨"]]);
  delete picked[item];
  return { ok: true, written: 1, picked: picked };
}

/* 倉庫寫入（wh_count / wh_in / wh_out 共用）：驗 pin、驗操作者、驗品項，回傳 {ok} 或錯誤物件 */
function handleWhPost_(rec) {
  var idn = verifyWhPin_(rec.pin); /* v2.9：倉庫寫入同時接受 Larry 倉庫專屬密碼 */
  if (!idn) return { ok: false, error: "auth" };
  if (!whRoleAllowed_(idn, rec.type)) return { ok: false, error: "forbidden_role" }; /* v3.2 分權 */
  if (idn.role === "driver") rec.by = "東東"; /* v3.2：東東取貨出貨強制記名 */
  var by = String(rec.by || "").trim();
  if (!by) return { ok: false, error: "missing_fields" };
  if (rec.type === "wh_pick") return handleWhPick_(rec, idn, by); /* v3.4：逐項勾選獨立處理 */
  var names = whItemNames_();
  var now = whNow_();
  var rows = [];
  if (rec.type === "wh_count") {
    if (!rec.rows || !rec.rows.length) return { ok: false, error: "missing_fields" };
    for (var i = 0; i < rec.rows.length; i++) {
      var r = rec.rows[i];
      var q = whNum_(r.qty);
      if (!names[String(r.item)] || q === null || q < 0) return { ok: false, error: "bad_row", item: r.item };
      rows.push([now, "點貨校準", String(r.item), q, "", by, String(rec.note || "")]);
    }
  } else if (rec.type === "wh_in") {
    /* 單筆 {item, qty} 或整批 {rows:[{item, qty}, ...]}（共用 note）；
       任一列不合格 → 整批拒絕（在 appendWhMoves_ 之前 return，不會部分寫入） */
    var inList = (rec.rows && rec.rows.length) ? rec.rows : [{ item: rec.item, qty: rec.qty }];
    for (var k = 0; k < inList.length; k++) {
      var qk = whNum_(inList[k].qty);
      if (!names[String(inList[k].item)] || qk === null || qk <= 0) return { ok: false, error: "bad_row", item: inList[k].item };
      rows.push([now, "入庫", String(inList[k].item), qk, "", by, String(rec.note || "")]);
    }
  } else if (rec.type === "wh_out") {
    if (!rec.store || !rec.orderRef || !rec.items || !rec.items.length) return { ok: false, error: "missing_fields" };
    /* v3.4：整單出貨與逐項勾選並存的把關——本單品項全部已勾選 → already_confirmed；部分已勾選 → already_picked（改用逐項勾選完成） */
    var pickedMap = whPickedForRef_(rec.orderRef);
    var anyPicked = false, allPicked = rec.items.length > 0;
    for (var pi = 0; pi < rec.items.length; pi++) {
      if (Object.prototype.hasOwnProperty.call(pickedMap, String(rec.items[pi].item))) anyPicked = true;
      else allPicked = false;
    }
    if (anyPicked && allPicked) return { ok: false, error: "already_confirmed" };
    if (anyPicked) return { ok: false, error: "already_picked" };
    var note = "orderRef:" + String(rec.orderRef);
    if (rec.note) note += "；" + String(rec.note);
    for (var j = 0; j < rec.items.length; j++) {
      var it = rec.items[j];
      var qo = whNum_(it.qty);
      if (!names[String(it.item)] || qo === null || qo <= 0) return { ok: false, error: "bad_row", item: it.item };
      rows.push([now, "出貨", String(it.item), qo, String(rec.store), by, note]);
    }
  } else {
    return { ok: false, error: "unknown_type" };
  }
  appendWhMoves_(rows);
  return { ok: true, written: rows.length };
}

/* v3.2 分權自測：合成身分測 whRoleAllowed_ 純函式，不碰真資料、不需真 PIN */
function whRoleSelfTest() {
  var cases = [
    [null, "wh_out", false], [null, "wh_in", false], [null, "wh_count", false],
    [{ role: "admin" }, "wh_count", true], [{ role: "admin" }, "wh_in", true], [{ role: "admin" }, "wh_out", true],
    [{ role: "warehouse", name: "Larry" }, "wh_count", true], [{ role: "warehouse", name: "Larry" }, "wh_in", true], [{ role: "warehouse", name: "Larry" }, "wh_out", true],
    [{ role: "driver", name: "東東" }, "wh_out", true], [{ role: "driver", name: "東東" }, "wh_in", false], [{ role: "driver", name: "東東" }, "wh_count", false],
    [{ role: "manager", store: "二店", name: "Ike" }, "wh_out", false],
    [{ role: "manager", store: "二店", name: "Elsa" }, "wh_in", false],
    [{ role: "manager", store: "一店", name: "Bill" }, "wh_out", false],
    [{ role: "manager", store: "三店", name: "Kimberly" }, "wh_count", false]
  ];
  var ok = true;
  cases.forEach(function(c, idx) {
    var got = whRoleAllowed_(c[0], c[1]);
    if (got !== c[2]) { ok = false; Logger.log("case " + idx + " FAIL: " + JSON.stringify(c[0]) + " " + c[1] + " -> " + got + ", want " + c[2]); }
  });
  Logger.log(ok ? "WHROLE SELFTEST PASS (" + cases.length + " cases)" : "WHROLE SELFTEST FAIL");
}

/* v3.2 東東密碼自測（在 Apps Script 編輯器手動執行）：把測試密碼雜湊暫時寫入「倉庫密碼」
   分頁 key=warehouse-dongdong，驗證 verifyWhDriver_／verifyWhPin_／whRoleAllowed_ 後還原
   （原本沒有該列就清掉），不影響 Larry 的列。 */
function whDriverPwSelfTest() {
  var ok = true;
  function check(label, cond) { if (!cond) ok = false; Logger.log(label + ": " + (cond ? "OK" : "FAIL")); }
  var sh = getSheet_(WH_PW_SHEET, WH_PW_HEADERS);
  var last = sh.getLastRow();
  var rowIdx = -1, origHash = "";
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === "warehouse-dongdong") { rowIdx = i + 2; origHash = String(rows[i][1] || ""); break; }
    }
  }
  var testPin = "135790"; /* 自測專用暫時密碼，非東東正式密碼 */
  try {
    if (rowIdx < 0) {
      rowIdx = sh.getLastRow() + 1;
      sh.getRange(rowIdx, 1, 1, 2).setValues([["warehouse-dongdong", whPinHashFor_(testPin, "warehouse-dongdong")]]);
    } else {
      sh.getRange(rowIdx, 2).setValue(whPinHashFor_(testPin, "warehouse-dongdong"));
    }
    var idn = verifyWhDriver_(testPin);
    check("DongDong test pin accepted", !!idn && idn.role === "driver" && idn.name === "東東");
    check("wrong pin rejected", verifyWhDriver_("000000") === null);
    var viaWh = verifyWhPin_(testPin);
    check("DongDong pin accepted via verifyWhPin_", !!viaWh && viaWh.role === "driver");
    check("driver wh_out allowed", whRoleAllowed_(idn, "wh_out") === true);
    check("driver wh_in blocked", whRoleAllowed_(idn, "wh_in") === false);
    check("driver wh_count blocked", whRoleAllowed_(idn, "wh_count") === false);
  } finally {
    if (origHash) sh.getRange(rowIdx, 2).setValue(origHash);
    else if (rowIdx > 0) sh.getRange(rowIdx, 1, 1, 2).clearContent();
  }
  check("hash restored", readWhPwHash_("warehouse-dongdong") === origHash.toLowerCase());
  Logger.log(ok ? "WHDRIVER SELFTEST PASS" : "WHDRIVER SELFTEST FAIL");
}

/* v3.4 自測：whPickedFromMoves_／whOrderComplete_ 純函式＋wh_pick 分權（合成資料，不碰真資料） */
function whPickSelfTest() {
  var ok = true;
  function check(label, cond) { Logger.log(label + ": " + (cond ? "OK" : "FAIL")); if (!cond) ok = false; }
  var REF = "2026-12-11 10:00:00|三店|Kimberly";
  var rows = [
    ["2026-12-11 11:00:00", "出貨", "紅麵線", 5, "三店", "東東", "orderRef:" + REF],
    ["2026-12-11 11:01:00", "出貨", "豆花粉", 0, "三店", "東東", "orderRef:" + REF + "；未取"],
    ["2026-12-11 11:02:00", "出貨", "冬瓜磚", 2, "一店", "東東", "orderRef:2026-12-11 09:00:00|一店|Bill"],
    ["2026-12-11 11:03:00", "入庫", "紅麵線", 5, "三店", "東東", "orderRef:" + REF + "；取消取貨"],
    ["2026-12-11 11:04:00", "出貨", "紅麵線", 4, "三店", "東東", "orderRef:" + REF]
  ];
  var m = whPickedFromMoves_(rows, REF);
  check("repick after cancel wins (qty 4)", m["紅麵線"] === 4);
  check("zero pick recorded", Object.prototype.hasOwnProperty.call(m, "豆花粉") && m["豆花粉"] === 0);
  check("other ref ignored", !Object.prototype.hasOwnProperty.call(m, "冬瓜磚"));
  var items = [{ item: "紅麵線", qty: 6 }, { item: "豆花粉", qty: 2 }, { item: "勾兌粉", qty: 1 }];
  check("not complete when one missing", whOrderComplete_(items, m) === false);
  m["勾兌粉"] = 1;
  check("complete when all picked", whOrderComplete_(items, m) === true);
  check("driver wh_pick allowed", whRoleAllowed_({ role: "driver", name: "東東" }, "wh_pick") === true);
  check("manager wh_pick denied", whRoleAllowed_({ role: "manager", store: "二店", name: "Ike" }, "wh_pick") === false);
  check("warehouse wh_pick allowed", whRoleAllowed_({ role: "warehouse", name: "Larry" }, "wh_pick") === true);
  Logger.log(ok ? "WHPICK SELFTEST PASS" : "WHPICK SELFTEST FAIL");
}

function whSelfTest() {
  var pin = PropertiesService.getScriptProperties().getProperty("ORDER_PIN");
  if (!pin) throw new Error("ORDER_PIN 未設定");
  function post(obj) {
    obj.pin = pin;
    var out = doPost({ postData: { contents: JSON.stringify(obj) } });
    return JSON.parse(out.getContent());
  }
  function bookOf(name) {
    var st = readWhState_();
    for (var i = 0; i < st.length; i++) if (st[i].item === name) return st[i].book;
    return undefined;
  }
  var st0 = readWhState_();
  var target = null;
  for (var i = 0; i < st0.length; i++) if (st0[i].book !== null) { target = st0[i]; break; }
  if (!target) throw new Error("沒有可測試的品項（帳面量皆為空）");
  var name = target.item, before = target.book, ok = true;
  function check(label, expect) {
    var got = bookOf(name);
    var pass = (got === expect);
    if (!pass) ok = false;
    Logger.log(label + ": expect=" + expect + " got=" + got + " " + (pass ? "OK" : "FAIL"));
  }
  Logger.log("WH SELFTEST item=" + name + " before=" + before);
  Logger.log("wh_in: " + JSON.stringify(post({ type: "wh_in", by: "SELFTEST", item: name, qty: 3, note: "selftest" })));
  check("after wh_in +3", Math.round((before + 3) * 100) / 100);
  Logger.log("wh_in batch: " + JSON.stringify(post({ type: "wh_in", by: "SELFTEST", rows: [{ item: name, qty: 2 }], note: "selftest batch" })));
  check("after wh_in batch +2", Math.round((before + 5) * 100) / 100);
  Logger.log("wh_out: " + JSON.stringify(post({ type: "wh_out", by: "SELFTEST", store: "一店", orderRef: "SELFTEST", items: [{ item: name, qty: 1 }] })));
  check("after wh_out -1", Math.round((before + 4) * 100) / 100);
  Logger.log("wh_count: " + JSON.stringify(post({ type: "wh_count", by: "SELFTEST", rows: [{ item: name, qty: before }] })));
  check("after wh_count calibrate", before);
  /* 清除測試異動列（by = SELFTEST），由下往上刪 */
  var msh = getSheet_(WH_MOVE_SHEET, WH_MOVE_HEADERS);
  var last = msh.getLastRow();
  if (last > 1) {
    var byCol = msh.getRange(2, 6, last - 1, 1).getValues();
    for (var r = byCol.length - 1; r >= 0; r--) {
      if (String(byCol[r][0]) === "SELFTEST") msh.deleteRow(r + 2);
    }
  }
  check("after cleanup", before);
  Logger.log(ok ? "WH SELFTEST PASS" : "WH SELFTEST FAIL");
}

/* ================= 共用輸出與進入點 ================= */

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
  if (p.type === "layout") {
    /* v2.6：排序覆寫唯讀、免 pin（比照 wh_state 免 pin 讀法）；點貨同仁也要看到新順序 */
    if (!p.store) return jsonOut_({ ok: false, error: "missing_fields" }, e);
    return jsonOut_({ ok: true, store: p.store, layout: readLayout_(p.store) }, e);
  }
  if (p.type === "item_overrides") {
    /* v2.7：品項覆寫唯讀、免 pin（比照 layout 讀法）；頁面載入先套品項覆寫、再套排序覆寫 */
    if (!p.store) return jsonOut_({ ok: false, error: "missing_fields" }, e);
    return jsonOut_({ ok: true, store: p.store, overrides: readItemOverrides_(p.store) }, e);
  }
  if (p.type === "latest_counts") {
    /* v3.7：跨裝置點貨聯動唯讀、免 pin（比照 layout／item_overrides 讀法）；點貨員工記名制無 PIN，開頁讀回最新點貨數字 */
    if (!p.store) return jsonOut_({ ok: false, error: "missing_fields" }, e);
    return jsonOut_({ ok: true, store: p.store, counts: buildLatestCounts_(p.store) }, e);
  }
  var idn = verifyPin_(p.pin);
  /* 店長只能解鎖自己店的頁面：有帶 store 且與帳號店別不符 → 不授權 */
  if (idn && idn.role === "manager" && p.store && idn.store !== p.store) idn = null;
  var authed = !!idn;
  if (p.type === "count_summary") {
    if (!authed) return jsonOut_({ ok: false, auth: false, error: "auth" }, e);
    var csStore = p.store || (idn.role === "manager" ? idn.store : "");
    if (!csStore) return jsonOut_({ ok: false, error: "missing_fields" }, e);
    var csTz = TZ_TORONTO;
    var csDate = p.date || Utilities.formatDate(new Date(), csTz, "yyyy-MM-dd");
    var sum = buildCountSummary_(csStore, csDate);
    sum.ok = true; sum.auth = true; sum.who = idn;
    return jsonOut_(sum, e);
  }
  if (p.type === "waste_log") {
    /* v3.8：損耗紀錄讀取（店長功能，須 pin；比照 count_summary 的驗證與店別限制：上方 gate 已擋店長跨店） */
    if (!authed) return jsonOut_({ ok: false, auth: false, error: "auth" }, e);
    var wStore = p.store || (idn.role === "manager" ? idn.store : "");
    if (!wStore) return jsonOut_({ ok: false, error: "missing_fields" }, e);
    var wRows = readWaste_(wStore, p.from || "", p.to || "").map(function(r) {
      return { date: r.date, text: r.text, by: r.by, submittedAt: r.submittedAt };
    });
    return jsonOut_({ ok: true, auth: true, who: idn, store: wStore, rows: wRows }, e);
  }
  if (p.type === "wh_state") {
    /* v2.9：Larry 倉庫密碼也可解鎖（僅此分支；idn/authed 原值不動，其他 GET 類型不受影響） */
    var whIdn = idn || verifyWhLarry_(p.pin) || verifyWhDriver_(p.pin); /* v3.2：東東取貨密碼也可解鎖 wh_state */
    var payload = { ok: true, auth: !!whIdn, items: readWhState_() };
    if (whIdn) {
      payload.who = whIdn;
      /* v3.2：待取貨清單按身分過濾（pendingWhOrdersFor_）：admin／warehouse／driver／二店店長看全部，其他店長只看自己店 */
      payload.pendingOrders = pendingWhOrdersFor_(whIdn, 300);
    }
    return jsonOut_(payload, e);
  }
  var payload2 = { ok: true, auth: authed };
  if (authed) {
    var orders = readOrders_(200);
    if (idn.role === "manager") orders = orders.filter(function(o) { return String(o.store) === idn.store; });
    payload2.orders = orders;
    payload2.who = idn;
  }
  return jsonOut_(payload2, e);
}

function doPost(e) {
  var rec = JSON.parse(e.postData.contents);
  if (rec.type === "order") {
    /* 員工叫貨免 pin（比照結帳工具開店點算）；店長功能才驗 pin。
       viaSummary（店長彙總送單）例外：限店長個人 PIN、拒絕共用密碼，orderedBy 強制為帳號姓名 */
    var summaryBy = null;
    if (rec.viaSummary) {
      var idnS = verifyPin_(rec.pin);
      if (!idnS || idnS.role !== "manager") {
        return jsonOut_({ ok: false, error: "manager_only" }, e);
      }
      if (idnS.store !== String(rec.store)) {
        return jsonOut_({ ok: false, error: "wrong_store" }, e);
      }
      summaryBy = idnS.name;
      /* v2.5：彙總送單的 qty 以叫貨單位記；v2.8：開放小數（蔬果計重），僅驗非負有限數 */
      var badQty = null;
      (rec.items || []).forEach(function(it) {
        var q = Number(it.qty);
        if (!isFinite(q) || q < 0) badQty = it;
      });
      if (badQty) {
        return jsonOut_({ ok: false, error: "bad_qty", item: badQty.item }, e);
      }
    }
    var hasContent = (rec.items || []).some(function(it){
      return (Number(it.qty) || 0) > 0 || (it.onhand !== null && it.onhand !== undefined && it.onhand !== "");
    });
    if (!rec.store || !rec.vendor || !rec.items || !rec.items.length || !hasContent) {
      return jsonOut_({ ok: false, error: "missing_fields" }, e);
    }
    var sh = getSheet_(ORDER_SHEET, ORDER_HEADERS);
    var tz = TZ_TORONTO;
    var now = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm:ss");
    var est = rec.estTotal;
    if (est === null || est === undefined) {
      est = rec.items.reduce(function(s, it) {
        return s + ((Number(it.price) || 0) * (Number(it.qty) || 0));
      }, 0);
      est = Math.round(est * 100) / 100;
    }
    /* onhand 直接存在 itemsJSON 每個 item 物件裡，不新增欄位；estTotal 只計 qty×price（上方計算不變） */
    var row = [now, rec.store, rec.vendor, rec.vendorName || "", (summaryBy || rec.orderedBy),
               JSON.stringify(rec.items), rec.items.length, est];
    writeRow_(sh, sh.getLastRow() + 1, row, ORDER_TEXT_COLS);
    return jsonOut_({ ok: true }, e);
  }
  if (rec.type === "par") {
    var idn2 = verifyPin_(rec.pin);
    if (!idn2) {
      return jsonOut_({ ok: false, error: "auth" }, e);
    }
    if (idn2.role === "manager" && idn2.store !== String(rec.store)) {
      return jsonOut_({ ok: false, error: "wrong_store" }, e);
    }
    if (!rec.store || !rec.rows || !rec.rows.length) {
      return jsonOut_({ ok: false, error: "missing_fields" }, e);
    }
    var psh = getSheet_(PAR_SHEET, PAR_HEADERS);
    /* v2.5：orderUnit/perCase 選填；帶了就逐列驗證，錯誤列拒絕（不寫入）並在 rejected 回報 */
    var rows = [], rejected = [];
    rec.rows.forEach(function(r) {
      var row = { store: rec.store, vendor: r.vendor || "", item: r.item, unit: r.unit || "", par: r.par };
      if (r.orderUnit !== undefined && r.orderUnit !== null) {
        var ou = String(r.orderUnit).trim();
        if (!ou) { rejected.push({ vendor: row.vendor, item: row.item, error: "bad_order_unit" }); return; }
        row.orderUnit = ou;
      }
      if (r.perCase !== undefined && r.perCase !== null && r.perCase !== "") {
        var pc = Number(r.perCase);
        if (isNaN(pc) || pc < 1) { rejected.push({ vendor: row.vendor, item: row.item, error: "bad_per_case" }); return; }
        row.perCase = pc;
      }
      rows.push(row);
    });
    if (rows.length) upsertPar_(psh, rows);
    return jsonOut_({ ok: true, updated: rows.length, rejected: rejected }, e);
  }
if (rec.type === "wh_count" || rec.type === "wh_in" || rec.type === "wh_out" || rec.type === "wh_pick") {
    return jsonOut_(handleWhPost_(rec), e);
  }
  if (rec.type === "count_save") {
    return jsonOut_(handleCountSave_(rec), e);
  }
  if (rec.type === "waste_save") {
    return jsonOut_(handleWasteSave_(rec), e);
  }
  if (rec.type === "layout_save") {
    return jsonOut_(handleLayoutSave_(rec), e);
  }
  if (rec.type === "item_edit") {
    return jsonOut_(handleItemEdit_(rec), e);
  }
  if (rec.type === "item_delete") {
    return jsonOut_(handleItemDelete_(rec), e);
  }
  return jsonOut_({ ok: false, error: "unknown_type" }, e);
}
