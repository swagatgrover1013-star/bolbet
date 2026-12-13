import { useSelector } from "react-redux";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import Dropdown from "../ui/Dropdown";
import { selectClout } from "../../store/walletSlice";
import { useSettings } from "../../context/SettingsContext";
import { useComposer } from "../../context/ComposerContext";
import { useAuth } from "../../context/AuthContext";
import { avatarUrl } from "../../utils/format";
import { preloadRoute } from "../../routes";

const NAV = [
  { to: "/", label: "Home" }, { to: "/bets", label: "Bets" }, { to: "/discover", label: "Discover" },
  { to: "/wall", label: "Wall" }, { to: "/leaderboard", label: "Leaderboard" }, { to: "/dashboard", label: "Dashboard" }
];
const MORE = [
  { value: "/profile", label: "Profile" }, { value: "/join", label: "Join / Register" },
  { value: "/login", label: "Log in" }, { value: "/how", label: "How it works" },
  { value: "/lab", label: "Under the hood" }, { value: "/performance", label: "Performance lab" }
];

export default function Navbar() {
  const clout = useSelector(selectClout);
  const { soundOn, toggleSound } = useSettings();
  const openComposer = useComposer();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const moreActive = MORE.some(m => m.value === pathname);

  return (
    <nav className="top">
      <div className="nav-inner">
        <Link to="/" className="logo">BOL<span>BET</span></Link>
        <div className="nav-links">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}
                     onMouseEnter={() => preloadRoute(n.to)} onFocus={() => preloadRoute(n.to)}>
              {n.label}
            </NavLink>
          ))}
          <Dropdown label="More" items={MORE} value={moreActive ? pathname : null} onSelect={to => navigate(to)}
                    showValue={false} buttonClass={"nav-more" + (moreActive ? " active" : "")} />
        </div>
        <div className="nav-right">
          <button className="btn-outline btn-sm" onClick={toggleSound}>Sound: {soundOn ? "On" : "Off"}</button>
          {user && <div className="clout-pill">Clout: <b>{(clout ?? user.clout).toLocaleString()}</b></div>}
          <button className="btn" onClick={() => openComposer()}>+ New Bet</button>
          {user
            ? <Link to="/profile" className="user-chip"><img src={avatarUrl(user.avatar)} alt="" />@{user.username}</Link>
            : <Link to="/login" className="btn-outline">Log in</Link>}
        </div>
      </div>
    </nav>
  );
}
