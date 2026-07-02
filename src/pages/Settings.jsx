import { useState } from "react";
import { api } from "../api.js";
import { fmtDate, subActive, subDaysLeft, subEndsAt, TELEGRAM } from "../utils.js";
import { useToast } from "../toast.jsx";
import { useAuth } from "../auth.jsx";
import { PageHead } from "../components/ui.jsx";

export default function Settings() {
  const toast = useToast();
  const { shop, refresh } = useAuth();
  const [name, setName] = useState(shop?.name || "");
  const [busy, setBusy] = useState(false);
  const sub = shop?.subscription || {};
  const active = subActive(sub);
  const daysLeft = subDaysLeft(sub);
  const endsAt = subEndsAt(sub);

  async function saveShop() {
    if (!name.trim()) return toast("Do'kon nomini kiriting", "warn");
    setBusy(true);
    try {
      await api.put("/auth/shop", { name });
      await refresh();
      toast("Saqlandi", "ok");
    } catch (e) {
      toast(e.message, "warn");
    }
    setBusy(false);
  }

  return (
    <>
      <PageHead title="Sozlamalar" sub="Do'kon ma'lumotlari va foydalanish muddati" />

      <div className="card panel set-block">
        <h3>Do'kon ma'lumotlari</h3>
        <div className="sub">Bu nom cheklar va panelda ko'rinadi</div>
        <div className="set-row">
          <div className="f full"><label>Do'kon nomi</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <button className="btn primary" disabled={busy} onClick={saveShop}>{busy ? "Saqlanmoqda…" : "Saqlash"}</button>
        </div>
      </div>

      <div className="card panel set-block">
        <h3>Foydalanish muddati</h3>
        <div className="access-row">
          <div className={"access-state " + (active ? "ok" : "off")}>
            <div className="access-days">{active && daysLeft != null ? daysLeft : 0}</div>
            <div className="access-lbl">{active ? "kun qoldi" : "muddat tugagan"}</div>
          </div>
          <div className="access-info">
            <div>
              Holat:{" "}
              {active
                ? <span className="pill ok">Faol</span>
                : <span className="pill out">{sub.status === "suspended" ? "To'xtatilgan" : "Muddati tugagan"}</span>}
            </div>
            {endsAt && <div className="muted-xs" style={{ marginTop: 6 }}>Amal qilish sanasi: {fmtDate(new Date(endsAt))} gacha</div>}
            <p className="modal-note" style={{ marginTop: 12, marginBottom: 0 }}>
              Muddatni uzaytirish uchun biz bilan bog'laning — kerakli kunga faollashtiramiz.
            </p>
            <a className="btn primary tg" href={TELEGRAM} target="_blank" rel="noreferrer" style={{ marginTop: 12 }}>
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 3 2 10.5l6 2L18 6l-7.5 8.5.4 6L14 16l4.5 3.2L22 3Z" /></svg>
              Vaqt sotib olish
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
