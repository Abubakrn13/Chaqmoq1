import { useEffect, useState } from "react";
import { api } from "../api.js";
import { money0, fmtDate, subActive, subDaysLeft, subEndsAt } from "../utils.js";
import { useToast } from "../toast.jsx";
import { useAuth } from "../auth.jsx";
import { Modal } from "../components/ui.jsx";

export default function SuperAdmin() {
  const toast = useToast();
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [act, setAct] = useState(null); // shop being activated
  const [days, setDays] = useState(30);
  const [create, setCreate] = useState(false);
  const [created, setCreated] = useState(null);
  const NEW = { shopName: "", name: "", phone: "", password: "", days: 30 };
  const [cform, setCform] = useState(NEW);

  async function load() {
    try {
      setData(await api.get("/superadmin/shops"));
    } catch (e) {
      toast(e.message, "warn");
    }
  }
  useEffect(() => {
    load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openActivate(shop) {
    setAct(shop);
    setDays(30);
  }
  async function submitActivate() {
    try {
      await api.post(`/superadmin/shops/${act.id}/subscription`, { days: Number(days) || 0, status: "active" });
      toast(`${act.name}: ${days} kunga faollashtirildi`, "ok");
      setAct(null);
      load();
    } catch (e) {
      toast(e.message, "warn");
    }
  }
  async function toggleStatus(shop) {
    const next = subActive(shop.subscription) ? "suspended" : "active";
    try {
      await api.post(`/superadmin/shops/${shop.id}/subscription`, { status: next });
      toast(next === "active" ? "Faollashtirildi" : "To'xtatildi", "ok");
      load();
    } catch (e) {
      toast(e.message, "warn");
    }
  }
  function openCreate() {
    setCreated(null);
    setCform(NEW);
    setCreate(true);
  }
  async function submitCreate() {
    if (!cform.shopName.trim() || !cform.phone.trim() || !cform.password.trim())
      return toast("Do'kon nomi, login va parol majburiy", "warn");
    try {
      const r = await api.post("/superadmin/shops", { ...cform, days: Number(cform.days) || 0, status: "active" });
      setCreated({ shop: r.shop.name, phone: r.user.phone, password: cform.password });
      toast("Hisob yaratildi", "ok");
      load();
    } catch (e) {
      toast(e.message, "warn");
    }
  }

  return (
    <div className="super">
      <header className="super-top">
        <div className="brand">
          <div className="mark">
            <svg viewBox="0 0 24 24" fill="none"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="#FFE7A6" stroke="#FFE7A6" strokeWidth="1.2" strokeLinejoin="round" /></svg>
          </div>
          <div>
            <div className="name">Chaqmoq · Platforma</div>
            <div className="tag">Superadmin boshqaruvi</div>
          </div>
        </div>
        <div className="spacer" />
        <button className="btn gold" onClick={openCreate}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          Yangi do'kon
        </button>
        <div className="cashier"><span className="av">SA</span>{user?.name || "Superadmin"}</div>
        <button className="logout inline" onClick={logout}>Chiqish</button>
      </header>

      <main className="super-body">
        {!data ? (
          <div className="empty">Yuklanmoqda…</div>
        ) : (
          <>
            <div className="kpis">
              <div className="card kpi teal"><div className="klabel">Do'konlar</div><div className="kval num">{data.totals.shops}</div></div>
              <div className="card kpi green"><div className="klabel">Faol</div><div className="kval num">{data.totals.active}</div></div>
              <div className="card kpi anor"><div className="klabel">Muddati tugagan</div><div className="kval num">{data.totals.expired}</div></div>
              <div className="card kpi gold"><div className="klabel">Umumiy tushum</div><div className="kval num">{money0(data.totals.revenue)}<small>so'm</small></div></div>
            </div>

            <div className="card">
              <table>
                <thead>
                  <tr><th>Do'kon</th><th>Egasi (login)</th><th className="r">Sotuvlar</th><th className="r">Tushum</th><th>Muddat</th><th>Holat</th><th className="r"></th></tr>
                </thead>
                <tbody>
                  {data.shops.map((s) => {
                    const okActive = subActive(s.subscription);
                    const dl = subDaysLeft(s.subscription);
                    const end = subEndsAt(s.subscription);
                    return (
                      <tr key={s.id}>
                        <td><div className="tname">{s.name}</div><div className="tbarcode">{fmtDate(new Date(s.createdAt))}</div></td>
                        <td>{s.owner ? <><div>{s.owner.name}</div><div className="tbarcode">{s.owner.phone}</div></> : "—"}</td>
                        <td className="r num">{s.salesCount}</td>
                        <td className="r num"><b>{money0(s.revenue)}</b></td>
                        <td className="num">{end ? <>{fmtDate(new Date(end))}{okActive && dl != null ? <div className="muted-xs">{dl} kun qoldi</div> : null}</> : "—"}</td>
                        <td>
                          <button className={"pill " + (okActive ? "ok" : "out")} onClick={() => toggleStatus(s)} style={{ cursor: "pointer", border: "none" }}>
                            {okActive ? "Faol" : s.subscription.status === "suspended" ? "To'xtatilgan" : "Muddati tugagan"}
                          </button>
                        </td>
                        <td className="r"><button className="btn primary sm" onClick={() => openActivate(s)}>Muddat berish</button></td>
                      </tr>
                    );
                  })}
                  {!data.shops.length && <tr><td colSpan="7"><div className="empty">Hali do'konlar yo'q</div></td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>

      {act && (
        <Modal title={`Muddat berish · ${act.name}`} onClose={() => setAct(null)} max="420px">
          <div className="f full"><label>Necha kunga faollashtirilsin?</label>
            <input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} autoFocus />
          </div>
          <div className="quick-days">
            {[7, 30, 90, 180, 365].map((d) => (
              <button key={d} className={"chip" + (Number(days) === d ? " active" : "")} onClick={() => setDays(d)}>{d} kun</button>
            ))}
          </div>
          <p className="modal-note">Faollashtirilgandan so'ng do'kon paneli darhol ochiladi (avtomatik yangilanadi).</p>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setAct(null)}>Bekor</button>
            <button className="btn primary block" onClick={submitActivate}>Faollashtirish</button>
          </div>
        </Modal>
      )}

      {create && (
        <Modal title="Yangi do'kon / login yaratish" onClose={() => setCreate(false)} max="470px">
          {created ? (
            <div className="cred-done">
              <div className="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg></div>
              <h3>Hisob tayyor</h3>
              <p className="modal-note">Ushbu ma'lumotlarni do'kon egasiga bering:</p>
              <div className="cred-box">
                <div><span>Do'kon</span><b>{created.shop}</b></div>
                <div><span>Login (telefon)</span><b>{created.phone}</b></div>
                <div><span>Parol</span><b>{created.password}</b></div>
              </div>
              <div className="modal-foot">
                <button className="btn ghost" onClick={openCreate}>Yana yaratish</button>
                <button className="btn primary block" onClick={() => setCreate(false)}>Yopish</button>
              </div>
            </div>
          ) : (
            <>
              <div className="f full"><label>Do'kon nomi</label><input autoFocus value={cform.shopName} onChange={(e) => setCform({ ...cform, shopName: e.target.value })} placeholder="Barakali Do'kon" /></div>
              <div className="f full"><label>Egasi ismi</label><input value={cform.name} onChange={(e) => setCform({ ...cform, name: e.target.value })} placeholder="Ism (ixtiyoriy)" /></div>
              <div className="fgrid">
                <div className="f"><label>Login (telefon)</label><input value={cform.phone} onChange={(e) => setCform({ ...cform, phone: e.target.value })} placeholder="998 90 ..." /></div>
                <div className="f"><label>Parol</label><input value={cform.password} onChange={(e) => setCform({ ...cform, password: e.target.value })} placeholder="kamida 4 belgi" /></div>
                <div className="f full"><label>Muddat (kun)</label><input type="number" min="1" value={cform.days} onChange={(e) => setCform({ ...cform, days: e.target.value })} /></div>
              </div>
              <div className="modal-foot">
                <button className="btn ghost" onClick={() => setCreate(false)}>Bekor</button>
                <button className="btn primary block" onClick={submitCreate}>Yaratish</button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
