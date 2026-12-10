import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { useClickOutside } from "../../hooks/useClickOutside";

export default function Dropdown({ label, items, value, onSelect, align = "left", buttonClass = "dropdown-btn", showValue = true }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);

  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const current = items.find(item => item.value === value);
  return (
    <div className="dropdown" ref={ref}>
      <button type="button" className={buttonClass} aria-haspopup="menu" aria-expanded={open}
              onClick={() => setOpen(o => !o)}>
        {showValue && label && <small>{label}</small>}
        {showValue && current ? current.label : label}
        <Icon name="chevron" size={14} />
      </button>
      {open && (
        <div className={"dropdown-menu " + align} role="menu">
          {items.map(item => (
            <button key={item.value} type="button" role="menuitem"
                    className={"dropdown-item" + (item.value === value ? " selected" : "")}
                    onClick={() => { setOpen(false); onSelect(item.value); }}>
              {item.label}
              {item.value === value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
