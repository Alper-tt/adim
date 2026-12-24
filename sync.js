import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  onSnapshot,
  runTransaction,
} from "firebase/firestore";
import config from "./firebase-config.json";
const app = initializeApp(config),
  auth = getAuth(app),
  store = getFirestore(app);
const $ = (s) => document.querySelector(s);
const button = $("#cloud"),
  panel = $("#account");
let active,
  stop,
  writing = false,
  pending = false,
  latest;
const status = (text) => {
  button.title = text;
  button.querySelector("span").textContent = text;
};
const json = JSON.stringify;
function merge(base, local, remote) {
  const out = structuredClone(remote);
  for (const field of ["name", "time", "last"])
    if (local[field] !== base[field]) out[field] = local[field];
  for (const k in local.done)
    if (local.done[k] !== base.done[k]) out.done[k] = local.done[k];
  const map = (x) => new Map(x.items.map((t) => [t.id + "@" + t.start, t]));
  const before = map(base),
    after = map(local),
    merged = map(remote);
  for (const [k] of before) if (!after.has(k)) merged.delete(k);
  for (const [k, v] of after)
    if (json(v) !== json(before.get(k))) merged.set(k, v);
  out.items = [...merged.values()];
  return out;
}
export function connect(read, apply) {
  function persist() {
    localStorage.setItem(
      active.key,
      json({ base: active.base, current: read() }),
    );
  }
  function receive(data) {
    if (!active || writing || document.querySelector("dialog[open]")) return;
    const remote = JSON.parse(data.data);
    if (json(remote) === json(active.base)) return;
    const next = merge(active.base, read(), remote);
    active.base = remote;
    apply(next);
    persist();
    if (json(next) !== json(remote)) push();
  }
  async function push() {
    if (!active || !active.ready) return;
    persist();
    if (writing) {
      pending = true;
      return;
    }
    const session = active,
      local = structuredClone(read());
    if (json(local) === json(session.base)) return;
    writing = true;
    status("Eşitleniyor");
    try {
      const result = await runTransaction(store, async (tx) => {
        const snap = await tx.get(session.ref);
        const next = snap.exists()
          ? merge(session.base, local, JSON.parse(snap.data().data))
          : local;
        tx.set(session.ref, { data: json(next), rev: crypto.randomUUID() });
        return next;
      });
      if (active !== session) return;
      const next = merge(local, read(), result);
      session.base = result;
      if (json(next) !== json(read())) apply(next);
      persist();
      status("Eşitlendi");
    } catch (err) {
      console.warn(err.code);
      status("Tekrar dene");
    } finally {
      writing = false;
      if (pending) {
        pending = false;
        push();
      }
    }
  }
  function activate(user) {
    const key = "adim-cloud-" + user.uid,
      cache = JSON.parse(localStorage.getItem(key));
    active = {
      key,
      ref: doc(store, "users", user.uid),
      base: cache?.base || structuredClone(read()),
    };
    if (cache) apply(cache.current);
    status("Bağlanıyor");
    stop = onSnapshot(
      active.ref,
      { includeMetadataChanges: true },
      (snap) => {
        if (
          !active ||
          snap.metadata.hasPendingWrites ||
          snap.metadata.fromCache
        )
          return;
        if (!snap.exists()) {
          if (
            !confirm(
              "Bu cihazdaki görev ve notları hesabına yükleyip eşitlemeyi başlatmak istiyor musun?",
            )
          ) {
            signOut(auth);
            return;
          }
          active.ready = true;
          active.base = { items: [], done: {} };
          persist();
          push();
        } else {
          active.ready = true;
          latest = snap.data();
          if (!localStorage.getItem(key)) {
            active.base = JSON.parse(latest.data);
            apply(structuredClone(active.base));
            persist();
          }
          receive(latest);
          if (!writing) {
            status("Eşitlendi");
            push();
          }
        }
      },
      () => status("Tekrar dene"),
    );
  }
  onAuthStateChanged(auth, (user) => {
    stop?.();
    latest = null;
    if (active) {
      if (json(active.base) === json(read()))
        localStorage.removeItem(active.key);
      active = null;
      location.reload();
      return;
    }
    if (user) activate(user);
    else status("Giriş yap");
  });
  window.addEventListener("online", () => push());
  window.addEventListener("offline", () => {
    if (active) status("Çevrimdışı");
  });
  for (const modal of document.querySelectorAll("dialog"))
    modal.addEventListener("close", () => {
      if (latest && !writing) receive(latest);
    });
  button.onclick = () => {
    if (active) {
      panel.innerHTML =
        "<h2>Bulut hesabı</h2><p></p><button id=retry>Eşitle</button><button id=exit>Çıkış yap</button><button class=primary>Kapat</button>";
      panel.querySelector("p").textContent =
        auth.currentUser.email +
        " · " +
        button.title +
        " · Çıkışta cihazdaki bağımsız kayıtlara dönersin.";
      $("#retry").onclick = () => {
        panel.close();
        if (button.title === "Tekrar dene") location.reload();
        else push();
      };
      $("#exit").onclick = () => {
        if (writing || json(active.base) !== json(read()))
          return alert("Önce eşitlemenin tamamlanmasını bekle.");
        signOut(auth);
      };
      panel.querySelector(".primary").onclick = () => panel.close();
    } else {
      panel.innerHTML =
        "<form><h2>Bulut eşitleme<button type=button id=cancel>×</button></h2><p>İlk hesabını kayıtlarının bulunduğu cihazda oluştur. Diğer cihazda giriş yapınca bulut kayıtların açılır. Yerel kayıtların ayrı kalır.</p><label>E-posta<input required type=email name=email autocomplete=username></label><label>Şifre<input required type=password minlength=8 name=password autocomplete=current-password></label><p role=status></p><button class=primary>Giriş yap</button><button value=create>Hesap oluştur</button><button type=button id=forgot>Şifremi unuttum</button></form>";
      const form = panel.querySelector("form"),
        msg = panel.querySelector("[role=status]");
      $("#cancel").onclick = () => panel.close();
      $("#forgot").onclick = async () => {
        try {
          await sendPasswordResetEmail(auth, form.email.value.trim());
          msg.textContent = "E-posta kutunu kontrol et.";
        } catch (err) {
          console.warn(err.code);
          msg.textContent = "E-posta adresini kontrol et.";
        }
      };
      form.onsubmit = async (e) => {
        e.preventDefault();
        const create = e.submitter?.value === "create";
        try {
          msg.textContent = "Bağlanıyor…";
          await (
            create ? createUserWithEmailAndPassword : signInWithEmailAndPassword
          )(auth, form.email.value.trim(), form.password.value);
          HTMLFormElement.prototype.reset.call(form);
          panel.close();
        } catch (err) {
          msg.textContent =
            err.code === "auth/email-already-in-use"
              ? "Bu e-posta kayıtlı. Giriş yap."
              : "Bağlantını, e-postanı ve şifreni kontrol et.";
        }
      };
    }
    panel.showModal();
  };
  return () => {
    if (active) {
      push();
      return true;
    }
    return false;
  };
}
