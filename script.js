// 表示テスト用の仮データ（本物の事例ではありません）
const cases = [
  { country: "日本", lat: 36.2, lng: 138.25, title: "仮の事例1", unit: "人口分布", content: "これは表示テスト用の仮データです。" },
  { country: "日本", lat: 36.2, lng: 138.25, title: "仮の事例2", unit: "資源消費と安全保障", content: "これは表示テスト用の仮データです。" },
  { country: "バングラデシュ", lat: 23.7, lng: 90.35, title: "仮の事例3", unit: "気候の脆弱性とレジリエンス", content: "これは表示テスト用の仮データです。" },
  { country: "ブラジル", lat: -10.0, lng: -52.0, title: "仮の事例4", unit: "資源消費と安全保障", content: "これは表示テスト用の仮データです。" }
];

const panelTitle = document.getElementById("panel-title");
const countryButtons = document.getElementById("country-buttons");
const caseList = document.getElementById("case-list");

// 事例を国ごとにまとめる
const countries = {};
cases.forEach(function (item) {
  if (!countries[item.country]) {
    countries[item.country] = { lat: item.lat, lng: item.lng, items: [] };
  }
  countries[item.country].items.push(item);
});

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

    li.append(title, unit, content);
    caseList.append(li);
  });

  countryButtons.querySelectorAll("button").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.country === name));
  });
}

// 国のボタンを作る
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

// 地図を表示する
if (window.L) {
  const map = L.map("map", { worldCopyJump: true, minZoom: 1 }).setView([20, 20], 2);

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // 事例が多い国ほど大きい丸を置く
  Object.keys(countries).forEach(function (name) {
    const country = countries[name];

    L.circleMarker([country.lat, country.lng], {
      radius: 8 + country.items.length * 4,
      color: "#6f4640",
      weight: 2,
      fillColor: "#8c5e58",
      fillOpacity: 0.75
    })
      .bindTooltip(name + "（" + country.items.length + "件）")
      .on("click", function () {
        showCountry(name);
      })
      .addTo(map);
  });
} else {
  document.getElementById("map").textContent = "地図を読み込めませんでした。通信を確認して、ページを再読み込みしてください。";
}
