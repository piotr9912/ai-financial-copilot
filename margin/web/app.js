const $ = (id) => document.getElementById(id);
let file,
  demo,
  dept = "",
  month = "",
  busy = false;
const money = (n) =>
  (n / 100).toLocaleString("pl-PL", { maximumFractionDigits: 2 }) + " zł";
function node(tag, text = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function filters(id, values, label, value) {
  const sel = $(id);
  sel.replaceChildren(
    new Option(label, ""),
    ...values.map((v) => new Option(v, v)),
  );
  sel.value = value;
}
function row(id, values) {
  const tr = $(id).insertRow();
  values.forEach((v, i) => {
    const td = tr.insertCell();
    td.textContent = typeof v === "number" ? money(v) : v;
    if (id === "ledger" && i >= 3)
      td.className = v < 0 ? "neg" : v > 0 ? "pos" : "";
  });
}
function draw(data) {
  const high = Math.max(0, ...data.flatMap((r) => [r.plan, r.actual])),
    low = Math.min(0, ...data.flatMap((r) => [r.plan, r.actual]));
  const span = high - low || 1;
  $("chart").replaceChildren();
  for (const r of data) {
    const box = node("div");
    box.className = "group";
    const plot = node("div");
    plot.className = "plot";
    for (const [label, v] of [
      ["Plan", r.plan],
      ["Wynik", r.actual],
    ]) {
      const bar = node("i");
      bar.style.height = (100 * Math.abs(v)) / span + "%";
      bar.style.bottom = (100 * (Math.min(0, v) - low)) / span + "%";
      bar.title = label + " · " + money(v);
      plot.append(bar);
    }
    const zero = node("span");
    zero.style.bottom = (-100 * low) / span + "%";
    plot.append(zero);
    box.append(
      plot,
      node(
        "b",
        (r.actual / 100000).toLocaleString("pl-PL", {
          maximumFractionDigits: 2,
        }),
      ),
      node("span", r.name),
    );
    $("chart").append(box);
  }
}
function render(r) {
  const t = r.total;
  $("report").hidden = false;
  $("source").textContent = file === demo ? "Demo · dane fikcyjne" : file.name;
  $("reset").hidden = file === demo;
  filters("dept", r.depts, "Wszystkie działy", dept);
  filters("month", r.months, "Wszystkie miesiące", month);
  $("cards").replaceChildren();
  for (const [label, v, sub] of [
    ["Przychody", t.ar, "Plan · " + money(t.pr)],
    ["Koszty", t.ac, "Plan · " + money(t.pc)],
    ["Wynik", t.actual, "Plan · " + money(t.plan)],
    ["Odchylenie wyniku", t.delta, "Wykonanie − plan"],
  ]) {
    const a = node("article", label);
    a.append(node("b", money(v)), node("small", sub));
    $("cards").append(a);
  }
  $("warning").textContent = r.missing
    ? "Brakujące pary dział–miesiąc: " +
      r.missing +
      ". Pominięto je w obliczeniach."
    : "";
  draw(r.by_month);
  $("note").textContent = r.note;
  $("ledger").replaceChildren();
  $("audit").replaceChildren();
  for (const d of r.by_dept)
    row("ledger", [
      d.name,
      d.plan,
      d.actual,
      d.delta,
      d.sales_gap,
      -d.cost_gap,
    ]);
  const scale = Math.max(1, ...r.by_dept.map((d) => Math.abs(d.delta)));
  for (const [i, d] of r.by_dept.entries()) {
    const line = node("div");
    line.className = "deviation";
    const mark = node("i");
    mark.style.width = (50 * Math.abs(d.delta)) / scale + "%";
    mark.style[d.delta < 0 ? "right" : "left"] = "50%";
    line.append(mark);
    $("ledger").rows[i].cells[3].append(line);
  }
  for (const d of r.rows)
    row("audit", [d.month, d.dept, d.pr, d.ar, d.pc, d.ac, d.rows.join(", ")]);
  $("answer").replaceChildren();
  if (r.answer)
    $("answer").append(
      node("small", "Interpretacja · " + r.intent),
      node("div", r.answer),
    );
}
async function run(next = file, question = "") {
  if (busy || !next) return;
  busy = true;
  document
    .querySelectorAll("button,select,input")
    .forEach((x) => (x.disabled = true));
  $("status").textContent = "Analizuję…";
  $("answer").replaceChildren();
  try {
    if (next.size > 2000000) throw Error("Limit pliku to 2 MB.");
    const options = {
      month: next === file ? $("month").value : "",
      dept: next === file ? $("dept").value : "",
      question,
      ai: $("mode").value === "ai",
    };
    const res = await fetch("/analyze", {
      method: "POST",
      headers: { "X-Margin": encodeURIComponent(JSON.stringify(options)) },
      body: next,
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.detail);
    file = next;
    dept = options.dept;
    month = options.month;
    render(data);
    $("status").textContent = "";
  } catch (e) {
    $("status").textContent =
      e.message + (file ? " Nadal wyświetlam poprzedni raport." : "");
    $("dept").value = dept;
    $("month").value = month;
  } finally {
    busy = false;
    document
      .querySelectorAll("button,select,input")
      .forEach((x) => (x.disabled = false));
  }
}
$("pick").onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) run(f);
};
$("reset").onclick = () => run(demo);
$("dept").onchange = $("month").onchange = () => run();
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  run(file, $("q").value.trim());
};
document.querySelectorAll(".chip").forEach(
  (b) =>
    (b.onclick = () => {
      $("q").value = b.textContent;
      run(file, b.textContent);
    }),
);
$("mode").onchange = () => {
  $("answer").textContent =
    $("mode").value === "ai"
      ? "Do lokalnej Ollamy trafia tylko treść pytania."
      : "";
};
$("export").onclick = async () => {
  if (!file) return;
  const report = $("report").cloneNode(true);
  report.querySelector(".copilot").remove();
  report.querySelector(".columns").style.display = "block";
  report.querySelector("#chart").style.flexWrap = "wrap";
  report.querySelector("details").open = true;
  report.querySelector("#scope").textContent = [
    $("source").textContent,
    dept || "Wszystkie działy",
    month || "Wszystkie miesiące",
    new Date().toLocaleDateString("pl-PL"),
  ].join(" · ");
  const css = Array.from(document.styleSheets[0].cssRules)
    .map((r) => r.cssText)
    .join("\n");
  const html =
    '<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Margin · Raport</title><style>' +
    css +
    '</style><main class="wrap"><h1>Margin · Raport zarządczy</h1>' +
    report.outerHTML +
    "</main></html>";
  const url = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  const a = node("a");
  a.href = url;
  a.download = "Margin-raport.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
fetch("/example.xlsx")
  .then((r) => r.blob())
  .then((b) => {
    demo = b;
    run(b);
  })
  .catch(() => {
    $("status").textContent = "Odśwież stronę, aby załadować przykład.";
  });
