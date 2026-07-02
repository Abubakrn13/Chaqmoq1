import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api } from "../api.js";
import { money0 } from "../utils.js";
import { useToast } from "../toast.jsx";
import { PageHead, Modal } from "../components/ui.jsx";

export default function BranchControl() {
  const toast = useToast();
  const { reloadBranches } = useOutletContext();
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", address: "" });

  async function load() {
    try {
      setRows(await api.get("/branches"));
      reloadBranches?.(); // keep the topbar switcher in sync
    } catch (e) {
      toast(e.message, "warn");
    }
  }
  useEffect(() => {
    load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save() {
    if (!f.name.trim()) return toast("Filial nomini kiriting", "warn");
    try {
      await api.post("/branches", f);
      toast("Filial qo'shildi", "ok");
      setOpen(false);
      setF({ name: "", address: "" });
      load();
    } catch (e) {
      toast(e.message, "warn");
    }
  }
  async function remove(b) {
    if (!confirm(`"${b.name}" o'chirilsinmi?`)) return;
    try {
      await api.del("/branches/" + b.id);
      load();
    } catch (e) {
      toast(e.message, "warn");
    }
  }

  const best = rows.reduce((m, b) => Math.max(m, b.revenue), 0);

  return (
    <>
      <PageHead title="Filiallar" sub={`${rows.length} ta filial · oxirgi 30 kun ko'rsatkichlari`}>
        <button className="btn primary" onClick={() => setOpen(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          Filial qo'shish
        </button>
      </PageHead>

      <div className="branch-grid">
        {rows.map((b) => (
          <div className="card branch" key={b.id}>
            <div className="branch-top">
              <div>
                <h3>{b.name}</h3>
                <div className="muted-xs">{b.address || "Manzil kiritilmagan"}</div>
              </div>
              {b.revenue === best && best > 0 && <span className="pill ok">Yetakchi</span>}
            </div>
            <div className="branch-stats">
              <div><span>Tushum</span><b className="num">{money0(b.revenue)}</b></div>
              <div><span>Foyda</span><b className="num">{money0(b.profit)}</b></div>
              <div><span>Sotuvlar</span><b className="num">{b.count}</b></div>
            </div>
            <div className="branch-bar"><div style={{ width: (best ? (b.revenue / best) * 100 : 0) + "%" }} /></div>
            {b.name !== "Asosiy filial" && (
              <button className="btn ghost sm branch-del" onClick={() => remove(b)}>O'chirish</button>
            )}
          </div>
        ))}
      </div>

      {open && (
        <Modal title="Yangi filial" onClose={() => setOpen(false)} max="420px">
          <div className="f full"><label>Filial nomi</label><input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Masalan: Chilonzor filiali" /></div>
          <div className="f full"><label>Manzil</label><input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Ixtiyoriy" /></div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={() => setOpen(false)}>Bekor</button>
            <button className="btn primary block" onClick={save}>Saqlash</button>
          </div>
        </Modal>
      )}
    </>
  );
}
