import "@fontsource/barlow/600.css";
import "@fontsource/barlow/800-italic.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "./style.css";
import confetti from "canvas-confetti";
import {
  createIcons,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  SquareCheckBig,
  Plus,
  NotepadText,
  Pencil,
  Trophy,
  CircleX,
  BookOpen,
  Brain,
  Dumbbell,
  Circle,
  Ellipsis,
  CircleCheck,
  Clock,
  X,
  Star,
} from "lucide";
const icons = () =>
  createIcons({
    icons: {
      Bell,
      Settings,
      ChevronLeft,
      ChevronRight,
      SquareCheckBig,
      Plus,
      NotepadText,
      Pencil,
      Trophy,
      CircleX,
      BookOpen,
      Brain,
      Dumbbell,
      Circle,
      Ellipsis,
      CircleCheck,
      Clock,
      X,
      Star,
    },
  });
const $ = (s) => document.querySelector(s),
  icon = (n) => '<i data-lucide="' + n + '"></i>',
  escape = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const names = [
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
    "Pazar",
  ],
  daily = [0, 1, 2, 3, 4, 5, 6];
const key = (d) => d.toLocaleDateString("sv-SE"),
  day = (d) => (d.getDay() + 6) % 7,
  shift = (d, n) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
let date = new Date(),
  start = date,
  monthly = false,
  today = key(date),
  timer;
const db = JSON.parse(localStorage.getItem("adim-v1")) || {
  name: "Alper",
  items: [
    {
      title: "ISTQB çalış",
      minutes: 15,
      days: daily,
      id: 1,
      image: "BookOpen",
    },
    {
      title: "AI sertifikası",
      minutes: 15,
      days: daily,
      id: 2,
      image: "Brain",
    },
    { title: "Spor", days: [1, 3, 5, 6], id: 3, image: "Dumbbell" },
  ].map((t) => ({ ...t, start: today })),
  done: {},
};
function save() {
  localStorage.setItem("adim-v1", JSON.stringify(db));
  render();
}
function toast(msg) {
  clearTimeout(timer);
  $("aside").hidden = false;
  $("aside").textContent = msg;
  timer = setTimeout(() => ($("aside").hidden = true), 4000);
}
const list = (d) =>
  db.items.filter(
    (t) =>
      t.start <= key(d) &&
      (!t.end || key(d) < t.end) &&
      (t.days?.length ? t.days.includes(day(d)) : t.start === key(d)),
  );
function go(d) {
  date = d;
  $("#note input").value = "";
  render();
}
function render() {
  const k = key(date),
    items = list(date),
    tasks = items.filter((t) => !t.note),
    count = tasks.filter((t) => db.done[k + t.id]).length,
    left = tasks.length - count;
  $("h1").innerHTML =
    k === today
      ? "Merhaba, <span>" + escape(db.name) + "</span>!"
      : date.toLocaleDateString("tr", { day: "numeric", month: "long" });
  $("#status").textContent = !tasks.length
    ? "Bu gün için görev yok."
    : !left
      ? "Harika, hepsi tamam!"
      : k < today
        ? left + " görev tamamlanmadı."
        : (today === k ? "Bugün " : "") + left + " görev seni bekliyor.";
  $("#fill").style.width = (count / (tasks.length || 1)) * 100 + "%";
  $("strong").textContent = count + "/" + tasks.length;
  drawCalendar();
  $("#tasks").textContent = tasks.length ? "" : "İlk görevini ekle.";
  $("#paper").replaceChildren();
  items.forEach((t) => {
    const id = k + t.id,
      done = db.done[id],
      row = document.createElement("div");
    row.className = "row" + (done ? " done" : "");
    row.innerHTML =
      '<button aria-label="Tamamla" aria-pressed="' +
      !!done +
      '">' +
      icon(done ? "circle-check" : "circle") +
      "</button>" +
      (t.note ? "" : '<em class="' + t.image + '">' + icon(t.image) + "</em>") +
      "<span>" +
      escape(t.title) +
      (t.minutes ? "<small>" + icon("clock") + t.minutes + " dk</small>" : "") +
      '</span><button aria-label="Düzenle">' +
      icon("ellipsis") +
      "</button>";
    row.firstChild.onclick = (e) => {
      db.done[id] = !done;
      if (!done) {
        confetti({
          colors: ["#ff1026", "#eee", "#888"],
          particleCount: left === 1 && !t.note ? 105 : 35,
          spread: 85,
          origin: { x: e.clientX / innerWidth, y: e.clientY / innerHeight },
          disableForReducedMotion: true,
        });
        toast(
          !t.note && left === 1
            ? "Tüm görevler tamam!"
            : "Bir adım daha attın!",
        );
      }
      save();
    };
    row.lastChild.onclick = () => edit(t);
    $(t.note ? "#paper" : "#tasks").append(row);
  });
  icons();
}
const dialog = $("dialog");
function modal(title, html, submit) {
  dialog.innerHTML =
    "<form><h2>" +
    title +
    '<button type=button aria-label="Kapat">' +
    icon("x") +
    "</button></h2>" +
    html +
    "<button class=primary>Kaydet</button></form>";
  $("dialog h2 button").onclick = () => dialog.close();
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    if (submit(new FormData(e.target)) !== false) {
      dialog.close();
      save();
    }
  };
  icons();
  dialog.showModal();
}
function edit(t = {}) {
  const k = key(date),
    note = t.note;
  function retire() {
    if (t.start === k) db.items = db.items.filter((a) => a !== t);
    else t.end = k;
  }
  modal(
    note ? "Notu düzenle" : t.id ? "Görevi düzenle" : "Görev ekle",
    '<textarea name=title required maxlength="' +
      (note ? 500 : 100) +
      '" placeholder="Görev adı">' +
      escape(t.title || "") +
      "</textarea>" +
      (note
        ? ""
        : 'Süre (dk, isteğe bağlı)<input type=number name=minutes min=1 max=1440 value="' +
          (t.minutes || "") +
          '"><label>Tekrar<select name=repeat><option value=once>Sadece seçili tarih</option><option value=all>Her gün</option><option value=some>Belirli günler</option></select></label><div class=days>' +
          names
            .map(
              (n, i) =>
                "<label>" +
                n.slice(0, 3) +
                '<input type=checkbox name=days value="' +
                i +
                '" ' +
                ((t.days || [day(date)]).includes(i) ? "checked" : "") +
                "></label>",
            )
            .join("") +
          "</div><p>Değişiklikler seçili tarihten itibaren geçerli.</p>") +
      (t.id ? "<button type=button class=red>Sil</button>" : ""),
    (f) => {
      const title = f.get("title").trim(),
        days =
          f.get("repeat") === "all"
            ? daily
            : f.get("repeat") === "some"
              ? f.getAll("days").map(Number)
              : [];
      if (!title || (!days.length && f.get("repeat") === "some")) {
        alert("Başlık gir ve tekrar için gün seç.");
        return false;
      }
      const next = {
        ...t,
        title,
        minutes: f.get("minutes"),
        days,
        image: t.image || "Star",
        id: t.id || crypto.randomUUID(),
        start: k,
      };
      if (t.id) retire();
      db.items.push(next);
    },
  );
  if (!note) {
    const select = $("select");
    select.value =
      t.days?.length === 7 ? "all" : t.days?.length ? "some" : "once";
    select.onchange = () =>
      ($(".days").style.display = select.value === "some" ? "flex" : "none");
    select.onchange();
  }
  if (t.id)
    $(".red").onclick = () => {
      if (
        confirm(
          t.days?.length
            ? "Bu ve sonraki tekrarlar silinsin mi?"
            : "Silinsin mi?",
        )
      ) {
        retire();
        dialog.close();
        save();
      }
    };
}
$("#note").onsubmit = (e) => {
  e.preventDefault();
  let title = $("#note input").value.trim();
  if (title) {
    db.items.push({
      title,
      note: true,
      start: key(date),
      id: crypto.randomUUID(),
    });
    e.target.reset();
    save();
  }
};
$("#add").onclick = () => edit();
const shortDays = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
function drawCalendar() {
  const first = monthly ? shift(date, 1 - date.getDate()) : start;
  const last = monthly
    ? new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)
    : shift(first, 6);
  const month = (d) =>
    d.toLocaleDateString("tr", { month: "long", year: "numeric" });
  $("#month").textContent =
    month(first) === month(last)
      ? month(first)
      : first.toLocaleDateString("tr", { month: "short" }) +
        " – " +
        last.toLocaleDateString("tr", { month: "short", year: "numeric" });
  $("#weekly").setAttribute("aria-pressed", !monthly);
  $("#monthly").setAttribute("aria-pressed", monthly);
  $("#prev").ariaLabel = monthly ? "Önceki ay" : "Önceki hafta";
  $("#next").ariaLabel = monthly ? "Sonraki ay" : "Sonraki hafta";
  const grid = $("#week");
  grid.classList.toggle("monthly", monthly);
  grid.innerHTML = monthly
    ? shortDays.map((n) => "<label>" + n + "</label>").join("")
    : "";
  for (let i = 0; i < (monthly ? last.getDate() : 7); i++) {
    const d = shift(first, i),
      k = key(d),
      b = document.createElement("button");
    const tasks = list(d).filter((t) => !t.note),
      total = tasks.length,
      done = tasks.filter((t) => db.done[k + t.id]).length;
    const won = total > 0 && done === total,
      missed = total > 0 && !done && k < today;
    const badge = won
      ? icon("trophy")
      : missed
        ? icon("circle-x")
        : total && (done || k === today)
          ? done + "/" + total
          : "";
    b.innerHTML =
      (monthly ? "" : shortDays[day(d)]) +
      "<b>" +
      d.getDate() +
      "</b><small>" +
      badge +
      "</small>";
    b.classList.toggle("primary", k === key(date));
    if (k === today) b.setAttribute("aria-current", "date");
    if (monthly && !i) b.style.gridColumnStart = day(d) + 1;
    b.ariaLabel =
      d.toLocaleDateString("tr", { dateStyle: "full" }) +
      ", " +
      (won
        ? "Tamamlandı"
        : missed
          ? "Kaçırıldı"
          : total
            ? done + "/" + total
            : "Görev yok");
    b.onclick = () => go(d);
    grid.append(b);
  }
}
function move(delta) {
  if (monthly) {
    const end = new Date(
      date.getFullYear(),
      date.getMonth() + delta + 1,
      0,
      12,
    );
    go(shift(end, Math.min(0, date.getDate() - end.getDate())));
  } else {
    start = shift(start, 7 * delta);
    go(shift(date, 7 * delta));
  }
}
function resetCalendar() {
  start = new Date();
  go(start);
}
$("#prev").onclick = () => move(-1);
$("#next").onclick = () => move(1);
$("#home").onclick = $("#today").onclick = resetCalendar;
$("#monthly").onclick = () => {
  monthly = true;
  render();
};
$("#weekly").onclick = () => {
  monthly = false;
  if (key(date) < key(start) || key(date) > key(shift(start, 6))) start = date;
  render();
};
$("#settings").onclick = () =>
  modal(
    "Ayarlar",
    'Adın<input name=name required maxlength=12 value="' +
      escape(db.name) +
      '"><p>Kayıtların yalnızca bu tarayıcıda saklanır. Site verilerini temizlersen silinir.</p>',
    (f) => (db.name = f.get("name").trim() || "Alper"),
  );
$("#bell").onclick = () => {
  modal(
    "Günlük hatırlatıcı",
    'Saat<input name=time type=time value="' +
      (db.time || "") +
      '"><p>Sayfa açıkken kalan görevlerini hatırlatır. Kapatmak için saati temizle. Telefon bildirimi için bir saat seçip dosyayı takvimine aktar.</p><button type=button id=ics>Takvim dosyasını indir</button>',
    (f) => {
      db.time = f.get("time");
      db.last = null;
    },
  );
  $("#ics").onclick = () => {
    let time = $("[name=time]").value;
    if (!time) return alert("Önce saat seç.");
    let a = document.createElement("a");
    a.href =
      "data:text/calendar;charset=utf-8," +
      encodeURIComponent(
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Adim//TR",
          "BEGIN:VEVENT",
          "UID:" + crypto.randomUUID() + "@adim",
          "DTSTAMP:" +
            new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
            "Z",
          "DTSTART:" +
            today.replaceAll("-", "") +
            "T" +
            time.replace(":", "") +
            "00",
          "DURATION:PT15M",
          "RRULE:FREQ=DAILY",
          "SUMMARY:Adım • Günlük görevlerini kontrol et",
          "URL:" + location.href,
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          "DESCRIPTION:Adım",
          "TRIGGER:PT0S",
          "END:VALARM",
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n"),
      );
    a.download = "adim.ics";
    a.click();
  };
};
setInterval(() => {
  let now = new Date();
  if (today !== key(now)) {
    let follow = today === key(date);
    today = key(now);
    if (follow && !dialog.open && !$("#note input").value) resetCalendar();
    else render();
  }
  if (
    !document.hidden &&
    db.time &&
    now.toTimeString().slice(0, 5) >= db.time &&
    db.last !== today
  ) {
    db.last = today;
    save();
    let n = list(now).filter((t) => !t.note && !db.done[today + t.id]).length;
    if (n) toast("Bugün " + n + " görevin kaldı");
  }
}, 5000);
matchMedia("(max-width:660px)").onchange = render;
save();
