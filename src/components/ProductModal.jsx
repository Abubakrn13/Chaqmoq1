import { useEffect, useState } from "react";

const EMPTY = {
  name: "",
  barcode: "",
  category: "",
  price: "",
  cost: "",
  stock: "",
  low: 5,
};

export default function ProductModal({ product, onSave, onClose, categories = [] }) {
  const [f, setF] = useState(EMPTY);

  useEffect(() => {
    setF(product ? { ...product } : EMPTY);
  }, [product]);

  function set(k, v) {
    setF((s) => ({ ...s, [k]: v }));
  }

  return (
    <div className="overlay show" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>{product ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}</h3>
          <button className="x" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="modal-body">
          <div className="f full">
            <label>Nomi</label>
            <input
              autoFocus
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Masalan: Coca-Cola 1L"
            />
          </div>
          <div className="fgrid">
            <div className="f">
              <label>Shtrix-kod</label>
              <input value={f.barcode} onChange={(e) => set("barcode", e.target.value)} placeholder="4780…" />
            </div>
            <div className="f">
              <label>Kategoriya</label>
              <input
                list="chaqmoq-cats"
                value={f.category}
                onChange={(e) => set("category", e.target.value)}
                placeholder="Masalan: Ichimlik"
              />
              <datalist id="chaqmoq-cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="f">
              <label>Sotuv narxi (so'm)</label>
              <input type="number" min="0" value={f.price} onChange={(e) => set("price", e.target.value)} />
            </div>
            <div className="f">
              <label>Tannarx (so'm)</label>
              <input type="number" min="0" value={f.cost} onChange={(e) => set("cost", e.target.value)} />
            </div>
            <div className="f">
              <label>Qoldiq (dona)</label>
              <input type="number" min="0" value={f.stock} onChange={(e) => set("stock", e.target.value)} />
            </div>
            <div className="f">
              <label>Kam qoldiq chegarasi</label>
              <input type="number" min="0" value={f.low} onChange={(e) => set("low", e.target.value)} />
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn ghost" onClick={onClose}>
              Bekor qilish
            </button>
            <button className="btn primary block" onClick={() => onSave(f)}>
              Saqlash
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
