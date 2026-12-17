// Supabaseの接続先（公開用キーなので、ここに書いて大丈夫です）
const SUPABASE_URL = "https://ntzbelfbjixzbrkzqxgl.supabase.co";
const SUPABASE_KEY = "sb_publishable_nxsW5uuGoWzGVoEpIcIqmg_DtODHMU9";

// 国の位置 [緯度, 経度]（おおよその中心）
const COUNTRY_POSITIONS = {
  "日本": [36.2, 138.25], "中国": [35.9, 104.2], "韓国": [36.5, 127.9], "モンゴル": [46.9, 103.8],
  "インド": [22.0, 79.0], "バングラデシュ": [23.7, 90.35], "パキスタン": [30.4, 69.3], "ネパール": [28.4, 84.1],
  "モルディブ": [3.2, 73.2], "インドネシア": [-2.5, 118.0], "フィリピン": [12.9, 121.8], "ベトナム": [16.0, 107.8],
  "タイ": [15.9, 101.0], "シンガポール": [1.35, 103.8], "サウジアラビア": [23.9, 45.1], "アラブ首長国連邦": [23.4, 53.8],
  "イスラエル": [31.0, 34.9], "トルコ": [39.0, 35.2], "イギリス": [54.0, -2.5], "アイスランド": [64.96, -19.0],
  "ノルウェー": [61.0, 8.5], "スウェーデン": [62.0, 15.0], "デンマーク": [56.0, 9.5], "オランダ": [52.1, 5.3],
  "ドイツ": [51.2, 10.4], "フランス": [46.6, 2.2], "スペイン": [40.2, -3.7], "イタリア": [42.8, 12.6],
  "スイス": [46.8, 8.2], "ロシア": [61.5, 90.0], "エジプト": [26.8, 30.8], "エチオピア": [9.1, 40.5],
  "ケニア": [0.2, 37.9], "ナイジェリア": [9.1, 8.7], "ガーナ": [7.9, -1.0], "コンゴ民主共和国": [-2.9, 23.7],
  "南アフリカ": [-29.0, 25.0], "ボツワナ": [-22.3, 24.7], "ニジェール": [17.6, 8.1], "アメリカ": [39.8, -98.6],
  "カナダ": [56.1, -106.3], "メキシコ": [23.6, -102.5], "ハイチ": [19.0, -72.3], "ブラジル": [-10.0, -52.0],
  "アルゼンチン": [-38.4, -63.6], "チリ": [-35.7, -71.5], "ペルー": [-9.2, -75.0], "オーストラリア": [-25.3, 133.8],
  "ニュージーランド": [-41.0, 174.0], "ツバル": [-8.5, 179.2]
};

const panelTitle = document.getElementById("panel-title");
const countryButtons = document.getElementById("country-buttons");
const caseList = document.getElementById("case-list");
const loginSection = document.getElementById("login");
const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const loginMessage = document.getElementById("login-message");
const logoutButton = document.getElementById("logout-button");
const app = document.getElementById("app");

let db = null;
let map = null;
let markerLayer = null;
let countries = {};

// 事例を国ごとにまとめる
function groupByCountry(cases) {
  countries = {};
  cases.forEach(function (item) {
    if (!countries[item.country]) {
      countries[item.country] = { items: [] };
    }
    countries[item.country].items.push(item);
  });
}

// 選んだ国の事例を右側に表示する
function showCountry(name) {
  const items = countries[name].items;
  panelTitle.textContent = name + "の事例（" + items.length + "件）";
  caseList.textContent = "";

  items.forEach(function (item) {
    const li = document.createElement("li");

    const title = document.createElement("h3");
    title.textContent = item.title;

    const unit = document.createElement("p");
    unit.className = "unit";
    unit.textContent = "単元：" + item.unit;

    const content = document.createElement("p");
    content.textContent = item.content;

    const source = document.createElement("p");
    source.className = "unit";
    source.textContent = "出典：" + item.source;

    li.append(title, unit, content, source);
    caseList.append(li);
  });

  countryButtons.querySelectorAll("button").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.country === name));
  });
}

// 国のボタンを作る
function createButtons() {
  countryButtons.textContent = "";
  Object.keys(countries).forEach(function (name) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.country = name;
    button.setAttribute("aria-pressed", "false");
    button.textContent = name + " " + countries[name].items.length;
    button.addEventListener("click", function () {
      showCountry(name);
    });
    countryButtons.append(button);
  });
}

// 地図を表示する
function createMap() {
  if (!window.L) {
    document.getElementById("map").textContent = "地図を読み込めませんでした。通信を確認して、ページを再読み込みしてください。";
    return;
  }
  if (!map) {
    map = L.map("map", { worldCopyJump: true, minZoom: 1 }).setView([20, 20], 2);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    markerLayer = L.layerGroup().addTo(map);
  }
  map.invalidateSize();
}

// 事例が多い国ほど大きい丸を置く
function createMarkers() {
  if (!markerLayer) {
    return;
  }
  markerLayer.clearLayers();
  Object.keys(countries).forEach(function (name) {
    const position = COUNTRY_POSITIONS[name];
    if (!position) {
      return;
    }
    const count = countries[name].items.length;

    L.circleMarker(position, {
      radius: Math.min(8 + count * 4, 36),
      color: "#6f4640",
      weight: 2,
      fillColor: "#8c5e58",
      fillOpacity: 0.75
    })
      .bindTooltip(name + "（" + count + "件）")
      .on("click", function () {
        showCountry(name);
      })
      .addTo(markerLayer);
  });
}

// データベースから事例を読み込む
async function loadCases() {
  panelTitle.textContent = "読み込み中…";
  const result = await db.from("cases").select("*").order("created_at", { ascending: false });

  if (result.error) {
    panelTitle.textContent = "事例を読み込めませんでした。再読み込みしてください。";
    console.error(result.error);
    return;
  }

  groupByCountry(result.data);
  caseList.textContent = "";
  createButtons();
  createMarkers();
  panelTitle.textContent = result.data.length ? "国を選んでください" : "事例はまだありません";
}

// ログイン後の画面
async function showApp() {
  loginSection.hidden = true;
  app.hidden = false;
  logoutButton.hidden = false;
  createMap();
  await loadCases();
}

// ログイン前の画面
function showLogin() {
  app.hidden = true;
  logoutButton.hidden = true;
  loginSection.hidden = false;
  countries = {};
  countryButtons.textContent = "";
  caseList.textContent = "";
  if (markerLayer) {
    markerLayer.clearLayers();
  }
}

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (!db) {
    return;
  }
  loginButton.disabled = true;
  loginMessage.textContent = "確認中…";

  const result = await db.auth.signInWithPassword({
    email: document.getElementById("email").value,
    password: document.getElementById("password").value
  });

  loginButton.disabled = false;
  if (result.error) {
    loginMessage.textContent = "ログインできませんでした（" + result.error.message + "）";
    return;
  }
  loginMessage.textContent = "";
  loginForm.reset();
  await showApp();
});

logoutButton.addEventListener("click", async function () {
  await db.auth.signOut();
  showLogin();
});

// 最初に、ログイン済みかを確認する
async function start() {
  if (!window.supabase) {
    loginMessage.textContent = "読み込みに失敗しました。ページを再読み込みしてください。";
    return;
  }
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const result = await db.auth.getSession();
  if (result.data.session) {
    await showApp();
  }
}

start();
