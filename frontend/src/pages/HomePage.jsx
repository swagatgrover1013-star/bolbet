import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Section from "../components/ui/Section";
import { Skeletons } from "../components/ui/StateViews";
import BetCard from "../components/bets/BetCard";
import { selectBets, selectBetsStatus } from "../store/betsSlice";
import { selectClout } from "../store/walletSlice";
import { selectFeed } from "../store/feedSlice";
import { useComposer } from "../context/ComposerContext";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, CATEGORY_COLOUR, CATEGORY_ICON, FAQS, TESTIMONIALS } from "../data/constants";
import { avatarUrl, byVotes, totalVotes } from "../utils/format";

const FEATURES = [
  { icon: "cross",    colour: "var(--pink)",   title: "Zero real money, ever", text: "You wager clout, not rupees. Nobody's card gets charged." },
  { icon: "bolt",     colour: "var(--lime)",   title: "Bets actually resolve", text: "A MySQL procedure closes every bet on time and pays whoever called it right." },
  { icon: "tv",       colour: "var(--orange)", title: "Bet on any TV show",    text: "Search real shows on Discover and turn them into bets in one click." },
  { icon: "database", colour: "var(--cyan)",   title: "Every clout counted",   text: "Each change is a row in the clout ledger, so your total always adds up." }
];

export default function HomePage() {
  const bets = useSelector(selectBets);
  const status = useSelector(selectBetsStatus);
  const clout = useSelector(selectClout);
  const feed = useSelector(selectFeed);
  const openComposer = useComposer();
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState(null);

  const trending = useMemo(() => {
    const open = bets.filter(b => !b.closed);
    return [...(open.length ? open : bets)].sort(byVotes).slice(0, 3);
  }, [bets]);
  const allVotes = useMemo(() => bets.reduce((sum, b) => sum + totalVotes(b), 0), [bets]);

  return (
    <>
      <section className="hero">
        <div className="blob blob1" /><div className="blob blob2" />
        <span className="hero-tag">{user ? "Welcome back, @" + user.username : "Live on campus right now"}</span>
        <h1>
          <span className="line">STOP SCROLLING.</span>
          <span className="line"><span className="pink">START</span> <span className="lime">PREDICTING.</span></span>
        </h1>
        <p>The unofficial betting app for chaotic dorm life. Zero real money, infinite clout.
           Call your shots on campus drama, situationships, exams and vibes, then flex the receipts.</p>
        <div className="hero-buttons">
          <Link to="/bets" className="btn">Browse bets</Link>
          {user ? <Link to="/discover" className="btn-outline">Bet on a show</Link>
                : <Link to="/join" className="btn-outline">Join free, +100 clout</Link>}
        </div>
        <div className="stickers">
          <span className="sticker" style={{ color: "var(--lime)" }}>Zero real money</span>
          <span className="sticker" style={{ color: "var(--pink)" }}>Pure bragging rights</span>
          <span className="sticker" style={{ color: "var(--cyan)" }}>Bets resolve for real</span>
          <span className="sticker" style={{ color: "var(--orange)" }}>New: live TV bets</span>
        </div>
        <div className="avatars">
          {["meera", "arjun", "simran", "kabir", "priya"].map(seed => <img key={seed} src={avatarUrl(seed)} alt="" />)}
          <span>+300 students already calling their shots</span>
        </div>
        <div className="stats">
          <div className="stat"><b>{bets.filter(b => !b.closed).length}</b><span>Live bets</span></div>
          <div className="stat"><b>{allVotes.toLocaleString()}</b><span>Total votes</span></div>
          <div className="stat"><b>{user && clout != null ? clout.toLocaleString() : "—"}</b><span>Your clout</span></div>
        </div>
      </section>

      {feed.length > 0 && (
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[...feed, ...feed].map((f, i) => (
              <span key={i}>+ {f.text} {f.highlight && <b>{f.highlight}</b>}</span>
            ))}
          </div>
        </div>
      )}

      <Section title="Trending right now" subtitle="The bets everyone is fighting about today."
               action={<Link to="/bets" className="btn-outline btn-sm">See all</Link>}>
        <div className="grid">
          {status === "loading" ? <Skeletons count={3} /> : trending.map(bet => <BetCard key={bet.id} bet={bet} />)}
        </div>
      </Section>

      <Section title="Why Bolbet" subtitle="Everything the finance-bro apps won't tell you.">
        <div className="grid">
          {FEATURES.map(f => (
            <div className="card" key={f.title}>
              <Icon name={f.icon} color={f.colour} />
              <h4>{f.title}</h4><p>{f.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Browse by vibe" subtitle="Pick a category and see what's live.">
        <div className="grid">
          {CATEGORIES.slice(1).map(name => (
            <Link key={name} to={"/bets?cat=" + encodeURIComponent(name)} className="tile">
              <Icon name={CATEGORY_ICON[name]} color={CATEGORY_COLOUR[name]} />
              <div className="name">{name}</div>
              <div className="count">{bets.filter(b => b.category === name && !b.closed).length} live bets</div>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="What's popping" subtitle="Recent activity straight off the board.">
        <div className="list-box">
          {feed.length === 0 && <p style={{ padding: 16, color: "var(--text-dim)" }}>Nothing yet.</p>}
          {feed.slice(0, 6).map(f => (
            <div className="row" key={f.id}>
              <Icon name="bolt" size={15} color="var(--lime)" />
              <div className="text">{f.text} {f.highlight && <b>{f.highlight}</b>}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Fresh off the board" subtitle="What people say after cashing out in clout.">
        <div className="grid">
          {TESTIMONIALS.map(t => (
            <div className="card quote" key={t.name}>
              <div className="top">
                <img src={avatarUrl(t.seed)} alt="" />
                <div><div className="who">{t.name}</div><div className="role">{t.role}</div></div>
              </div>
              <p>{t.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Quick questions" subtitle="The stuff people ask before jumping in.">
        {FAQS.map((faq, i) => (
          <div className="faq" key={faq.q}>
            <button className="q" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
              <span>{faq.q}</span><span className="sign">{openFaq === i ? "−" : "+"}</span>
            </button>
            {openFaq === i && <div className="a">{faq.a}</div>}
          </div>
        ))}
      </Section>

      <section className="section">
        <div className="wrap">
          <div className="banner">
            <h2>Got a hot take?</h2>
            <p>Drop your own bet and see if campus agrees with you. Takes ten seconds.</p>
            <button className="btn" onClick={() => openComposer()}>+ Post a bet</button>
          </div>
        </div>
      </section>
    </>
  );
}
