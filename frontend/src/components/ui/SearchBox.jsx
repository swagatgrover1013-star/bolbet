import Icon from "./Icon";

export default function SearchBox({ value, onChange, placeholder, pending }) {
  return (
    <div className="search-wrap">
      <Icon name="search" size={17} />
      <input type="search" value={value} placeholder={placeholder} aria-label={placeholder}
             onChange={e => onChange(e.target.value)} />
      {pending && <span className="typing">typing…</span>}
    </div>
  );
}
