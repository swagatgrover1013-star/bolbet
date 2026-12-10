export default function OptionButton({ side, label, percent, showBars, picked, won, disabled, onClick }) {
  return (
    <button className={"option " + side.toLowerCase() + (picked ? " picked" : "") + (won ? " won" : "")}
            disabled={disabled} onClick={onClick}>
      <span className="bar" style={{ width: (showBars ? percent : 0) + "%" }} />
      <span className="inner">
        <span>{label}</span>
        <span className="percent">{showBars ? percent + "%" : ""}</span>
      </span>
    </button>
  );
}
