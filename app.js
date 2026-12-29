const $ = (id) => document.getElementById(id);

const fmt = (number) => {
  if (!Number.isFinite(number)) return "—";
  return new Intl.NumberFormat("es-MX", { maximumFractionDigits: 6 }).format(number);
};

function saveHistory(text) {
  const key = "electrokit-history";
  const history = JSON.parse(localStorage.getItem(key) || "[]");
  history.unshift({ text, date: new Date().toLocaleString("es-MX") });
  localStorage.setItem(key, JSON.stringify(history.slice(0, 30)));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("electrokit-history") || "[]");
  $("historyList").innerHTML = history.length
    ? history.map((item) => `<li>${item.text}<small>${item.date}</small></li>`).join("")
    : "<li>Todavía no hay cálculos guardados.</li>";
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab, .panel").forEach((el) => el.classList.remove("active"));
    tab.classList.add("active");
    $(tab.dataset.tab).classList.add("active");
  });
});

document.querySelectorAll("[data-clear]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(`#${button.dataset.clear} input`).forEach((input) => {
      input.value = input.id === "efficiency" ? "85" : "";
    });
  });
});

$("calcOhm").addEventListener("click", () => {
  let v = parseFloat($("volt").value);
  let i = parseFloat($("amp").value);
  let r = parseFloat($("ohmValue").value);
  let p = parseFloat($("watt").value);
  const known = [v, i, r, p].filter(Number.isFinite).length;

  if (known < 2) {
    $("ohmResult").textContent = "Escribe al menos dos valores para calcular.";
    return;
  }

  if (!Number.isFinite(v) && Number.isFinite(i) && Number.isFinite(r)) v = i * r;
  if (!Number.isFinite(v) && Number.isFinite(p) && Number.isFinite(i)) v = p / i;
  if (!Number.isFinite(v) && Number.isFinite(p) && Number.isFinite(r)) v = Math.sqrt(p * r);
  if (!Number.isFinite(i) && Number.isFinite(v) && Number.isFinite(r)) i = v / r;
  if (!Number.isFinite(i) && Number.isFinite(p) && Number.isFinite(v)) i = p / v;
  if (!Number.isFinite(i) && Number.isFinite(p) && Number.isFinite(r)) i = Math.sqrt(p / r);
  if (!Number.isFinite(r) && Number.isFinite(v) && Number.isFinite(i)) r = v / i;
  if (!Number.isFinite(r) && Number.isFinite(v) && Number.isFinite(p)) r = (v * v) / p;
  if (!Number.isFinite(p) && Number.isFinite(v) && Number.isFinite(i)) p = v * i;

  const text = `Voltaje: ${fmt(v)} V\nCorriente: ${fmt(i)} A\nResistencia: ${fmt(r)} Ω\nPotencia: ${fmt(p)} W`;
  $("ohmResult").textContent = text;
  saveHistory(`Ley de Ohm — ${fmt(v)} V, ${fmt(i)} A, ${fmt(r)} Ω, ${fmt(p)} W`);
});

const colors = [
  ["Negro", 0, "#111111"], ["Marrón", 1, "#7b341e"], ["Rojo", 2, "#e63946"],
  ["Naranja", 3, "#f77f00"], ["Amarillo", 4, "#ffd60a"], ["Verde", 5, "#2a9d4f"],
  ["Azul", 6, "#2563eb"], ["Violeta", 7, "#7c3aed"], ["Gris", 8, "#6b7280"],
  ["Blanco", 9, "#f8fafc"]
];

function fillSelect(id, options) {
  $(id).innerHTML = options.map((option, index) =>
    `<option value="${index}">${option[0]}</option>`).join("");
}

fillSelect("band1", colors.slice(1));
fillSelect("band2", colors);
fillSelect("multiplier", [
  ...colors.map(([name, digit]) => [`${name} ×${10 ** digit}`]),
  ["Dorado ×0.1"], ["Plateado ×0.01"]
]);
fillSelect("tolerance", [["Dorado ±5%"], ["Plateado ±10%"], ["Marrón ±1%"], ["Rojo ±2%"], ["Sin banda ±20%"]]);

$("band1").value = "3"; // Amarillo
$("band2").value = "6"; // Violeta
$("multiplier").value = "2"; // Rojo x100

function formatResistance(ohms) {
  if (ohms >= 1e6) return `${fmt(ohms / 1e6)} MΩ`;
  if (ohms >= 1e3) return `${fmt(ohms / 1e3)} kΩ`;
  return `${fmt(ohms)} Ω`;
}

function updateResistor() {
  const first = colors[Number($("band1").value) + 1];
  const second = colors[Number($("band2").value)];
  const multiplierIndex = Number($("multiplier").value);
  const multiplier = multiplierIndex < 10 ? 10 ** multiplierIndex : multiplierIndex === 10 ? 0.1 : 0.01;
  const tolerance = ["±5%", "±10%", "±1%", "±2%", "±20%"][Number($("tolerance").value)];
  const ohms = (first[1] * 10 + second[1]) * multiplier;

  $("preview1").style.background = first[2];
  $("preview2").style.background = second[2];
  $("preview3").style.background = multiplierIndex < 10 ? colors[multiplierIndex][2] : multiplierIndex === 10 ? "#c9a227" : "#c0c0c0";
  $("preview4").style.background = ["#c9a227", "#c0c0c0", "#7b341e", "#e63946", "transparent"][Number($("tolerance").value)];
  $("resistorResult").textContent = `${formatResistance(ohms)} ${tolerance}\n(${fmt(ohms)} ohmios)`;
}

["band1", "band2", "multiplier", "tolerance"].forEach((id) =>
  $(id).addEventListener("change", updateResistor));
updateResistor();

$("calcBattery").addEventListener("click", () => {
  const capacity = parseFloat($("capacity").value);
  const consumption = parseFloat($("consumption").value);
  const efficiency = parseFloat($("efficiency").value || "100");

  if (!(capacity > 0 && consumption > 0 && efficiency > 0)) {
    $("batteryResult").textContent = "Escribe capacidad, consumo y eficiencia válidos.";
    return;
  }

  const hours = (capacity / consumption) * (efficiency / 100);
  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);
  const text = `Duración estimada: ${fmt(hours)} horas\nAproximadamente ${wholeHours} h ${minutes} min.`;
  $("batteryResult").textContent = text;
  saveHistory(`Batería — ${fmt(capacity)} mAh ÷ ${fmt(consumption)} mA ≈ ${fmt(hours)} h`);
});

const units = [
  ["mV", 0.001, "voltaje"], ["V", 1, "voltaje"], ["kV", 1000, "voltaje"],
  ["µA", 0.000001, "corriente"], ["mA", 0.001, "corriente"], ["A", 1, "corriente"],
  ["Ω", 1, "resistencia"], ["kΩ", 1000, "resistencia"], ["MΩ", 1000000, "resistencia"],
  ["mW", 0.001, "potencia"], ["W", 1, "potencia"], ["kW", 1000, "potencia"]
];

function fillUnits() {
  const options = units.map(([name], index) => `<option value="${index}">${name}</option>`).join("");
  $("fromUnit").innerHTML = options;
  $("toUnit").innerHTML = options;
  $("fromUnit").value = "4"; // mA
  $("toUnit").value = "5"; // A
}
fillUnits();

$("swapUnits").addEventListener("click", () => {
  [$("fromUnit").value, $("toUnit").value] = [$("toUnit").value, $("fromUnit").value];
});

$("calcConvert").addEventListener("click", () => {
  const value = parseFloat($("convertValue").value);
  const from = units[Number($("fromUnit").value)];
  const to = units[Number($("toUnit").value)];

  if (!Number.isFinite(value)) {
    $("convertResult").textContent = "Escribe un valor para convertir.";
    return;
  }
  if (from[2] !== to[2]) {
    $("convertResult").textContent = `No se puede convertir ${from[2]} a ${to[2]} directamente.`;
    return;
  }

  const result = value * from[1] / to[1];
  const text = `${fmt(value)} ${from[0]} = ${fmt(result)} ${to[0]}`;
  $("convertResult").textContent = text;
  saveHistory(`Conversión — ${text}`);
});

$("clearHistory").addEventListener("click", () => {
  localStorage.removeItem("electrokit-history");
  renderHistory();
});
renderHistory();

let installPrompt;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("installBtn").hidden = true;
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
