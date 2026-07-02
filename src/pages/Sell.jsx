import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api } from "../api.js";
import { money, money0, stockState, fmtTime } from "../utils.js";
import { useToast } from "../toast.jsx";
import Scanner from "../components/Scanner.jsx";
import { PageHead } from "../components/ui.jsx";

const PAYS = ["Naqd", "Karta", "Click", "Payme", "Uzum", "Nasiya"];

export default function Sell() {
  const toast = useToast();
  const { branchId, branches } = useOutletContext();
  const branchName = branches?.find((b) => b.id === branchId)?.name;
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");
  const [cart, setCart] = useState([]);
  const [pay, setPay] = useState("Naqd");
  const [customerId, setCustomerId] = useState("");
  const [prepaid, setPrepaid] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);

  async function loadProducts() {
    setLoading(true);
    try {
      setProducts(await api.get("/products"));
      setCustomers(await api.get("/customers"));
    } catch (e) {
      toast(e.message, "warn");
    }
    setLoading(false);
  }
  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cats = useMemo(() => ["all", ...new Set(products.map((p) => p.category))], [products]);
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const okCat = cat === "all" || p.category === cat;
      const okQ = !q || p.name.toLowerCase().includes(q) || p.barcode.includes(q);
      return okCat && okQ;
    });
  }, [products, search, cat]);

  function addToCart(product) {
    if (!product) return;
    const inCart = cart.find((l) => l.id === product.id)?.qty || 0;
    if (inCart + 1 > product.stock) {
      toast(`"${product.name}" qoldiqda yetarli emas (${product.stock} dona)`, "warn");
      return;
    }
    setCart((c) => {
      const line = c.find((l) => l.id === product.id);
      if (line) return c.map((l) => (l.id === product.id ? { ...l, qty: l.qty + 1 } : l));
      return [...c, { id: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  }
  function onScanDetected(code) {
    const p = products.find((x) => x.barcode === code);
    if (!p) return toast(`Shtrix-kod topilmadi: ${code}`, "warn");
    addToCart(p);
    toast(`${p.name} qo'shildi`, "ok");
  }
  function changeQty(id, delta) {
    setCart((c) => {
      const line = c.find((l) => l.id === id);
      if (!line) return c;
      const next = line.qty + delta;
      if (next <= 0) return c.filter((l) => l.id !== id);
      const prod = products.find((p) => p.id === id);
      if (prod && next > prod.stock) {
        toast(`Qoldiq yetarli emas (${prod.stock} dona)`, "warn");
        return c;
      }
      return c.map((l) => (l.id === id ? { ...l, qty: next } : l));
    });
  }
  const removeLine = (id) => setCart((c) => c.filter((l) => l.id !== id));

  const total = cart.reduce((a, l) => a + l.price * l.qty, 0);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  const isCredit = pay === "Nasiya";

  async function checkout() {
    if (!cart.length) return;
    if (isCredit && !customerId) return toast("Nasiya uchun mijozni tanlang", "warn");
    try {
      const sale = await api.post("/sales", {
        items: cart.map((l) => ({ productId: l.id, qty: l.qty })),
        pay,
        branchId: branchId || null,
        customerId: isCredit ? customerId : null,
        paid: isCredit ? Number(prepaid) || 0 : total,
      });
      setReceipt(sale);
      setCart([]);
      setPay("Naqd");
      setCustomerId("");
      setPrepaid("");
      loadProducts();
    } catch (e) {
      toast(e.message, "warn");
    }
  }

  return (
    <>
      <PageHead title="Sotish" sub={branchName ? `Filial: ${branchName} · shtrix-kodni kameraga ko'rsating` : "Shtrix-kodni kameraga ko'rsating yoki mahsulotni tanlang"}>
        <button className="btn gold" onClick={() => setScanOpen(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
            <path d="M7 12h10" />
          </svg>
          Skanerlash
        </button>
      </PageHead>

      <div className="pos">
        <div className="pos-left">
          <div className="scanbar">
            <div className="field">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 5v14M7 5v14M11 5v14M14 5v14M18 5v14M21 5v14" />
              </svg>
              <input placeholder="Nom yoki shtrix-kod bo'yicha qidirish…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {products.length > 0 && (
            <div className="cat-chips">
              {cats.map((c) => (
                <button key={c} className={"chip" + (c === cat ? " active" : "")} onClick={() => setCat(c)}>
                  {c === "all" ? "Hammasi" : c}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="empty">Yuklanmoqda…</div>
          ) : products.length === 0 ? (
            <div className="empty big">
              <p>Ombor hali bo'sh.</p>
              <a className="btn primary" href="/panel/products">Mahsulot qo'shish</a>
            </div>
          ) : (
            <div className="grid">
              {filtered.map((p) => {
                const st = stockState(p);
                return (
                  <button key={p.id} className="prod" disabled={st === "out"} onClick={() => addToCart(p)}>
                    <span className="pname">{p.name}</span>
                    <span className="pprice">{money(p.price)}</span>
                    <span className={"pstock " + (st === "ok" ? "" : st)}>
                      {st === "out" ? "Tugagan" : st === "low" ? `Kam: ${p.stock}` : `Qoldiq: ${p.stock}`}
                    </span>
                  </button>
                );
              })}
              {!filtered.length && <div className="empty span">Mahsulot topilmadi</div>}
            </div>
          )}
        </div>

        <div className="pos-right">
          <div className="card cart">
            <div className="cart-head">
              <h3>Savatcha</h3>
              {cart.length > 0 && <button className="clear" onClick={() => setCart([])}>Tozalash</button>}
            </div>

            {!cart.length ? (
              <div className="cart-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" />
                  <path d="M2 3h3l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.2L22 7H6" />
                </svg>
                <b>Savatcha bo'sh</b>
                <span>Skanerlang yoki mahsulot tanlang</span>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((l) => (
                    <div className="line" key={l.id}>
                      <div>
                        <div className="lname">{l.name}</div>
                        <div className="lunit">{money(l.price)} × {l.qty}</div>
                      </div>
                      <div className="lsum">{money0(l.price * l.qty)}</div>
                      <div className="qty">
                        <button onClick={() => changeQty(l.id, -1)}>−</button>
                        <span className="q">{l.qty}</span>
                        <button onClick={() => changeQty(l.id, 1)}>+</button>
                        <button className="rm" onClick={() => removeLine(l.id)}>O'chirish</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-foot">
                  <div className="pays">
                    {PAYS.map((p) => (
                      <button key={p} className={"pay" + (p === pay ? " active" : "")} onClick={() => setPay(p)}>{p}</button>
                    ))}
                  </div>

                  {isCredit && (
                    <div className="credit-box">
                      <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                        <option value="">Mijozni tanlang…</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}{c.phone ? ` · ${c.phone}` : ""}</option>
                        ))}
                      </select>
                      <input type="number" min="0" placeholder="Oldindan to'lov (ixtiyoriy)" value={prepaid} onChange={(e) => setPrepaid(e.target.value)} />
                      {!customers.length && <small className="hint">Avval "Mijozlar" bo'limidan mijoz qo'shing</small>}
                    </div>
                  )}

                  <div className="totals">
                    <div className="row"><span>Mahsulotlar ({count})</span><span>{money0(total)}</span></div>
                    <div className="row grand"><span>Jami</span><span>{money(total)}</span></div>
                  </div>
                  <button className="btn primary lg block" onClick={checkout}>
                    {isCredit ? "Nasiyaga berish" : "Sotish"} · {money(total)}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {scanOpen && <Scanner onDetected={onScanDetected} onClose={() => setScanOpen(false)} />}

      {receipt && (
        <div className="overlay show">
          <div className="modal">
            <div className="modal-body receipt">
              <div className="check">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg>
              </div>
              <h3>Sotuv yakunlandi</h3>
              <div className="rnum">Chek #{receipt.id.slice(0, 8).toUpperCase()} · {fmtTime(receipt.ts)}</div>
              <div className="rlines">
                {receipt.items.map((it, i) => (
                  <div className="rl" key={i}><span>{it.name} × {it.qty}</span><span>{money0(it.price * it.qty)}</span></div>
                ))}
              </div>
              <div className="rtotal">
                <span>Jami<div className="rt-pay">To'lov: {receipt.pay}{receipt.pay === "Nasiya" ? ` · qoldiq ${money0(receipt.total - (receipt.paid || 0))}` : ""}</div></span>
                <span>{money(receipt.total)}</span>
              </div>
              <div className="modal-foot">
                <button className="btn ghost" onClick={() => window.print()}>Chop etish</button>
                <button className="btn primary block" onClick={() => setReceipt(null)}>Yangi sotuv</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
