import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Section from "../components/ui/Section";

const STEPS = [
  { icon: "eye",  colour: "var(--lime)",   text: "Find a bet worth having an opinion on, or make one from a TV show." },
  { icon: "aim",  colour: "var(--pink)",   text: "Pick a side. Your clout backs the bet." },
  { icon: "cup",  colour: "var(--cyan)",   text: "When it closes, winners get paid in clout." },
  { icon: "chat", colour: "var(--orange)", text: "Argue about it on the Wall. Edit your take when you're proven wrong." }
];

export default function HowPage() {
  return (
    <Section title="How it works" subtitle="Four steps. No wallet needed.">
      <div className="grid">
        {STEPS.map(step => (
          <div className="card" key={step.text}>
            <Icon name={step.icon} color={step.colour} />
            <div className="question" style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.35 }}>{step.text}</div>
          </div>
        ))}
      </div>
      <div className="hero-buttons" style={{ justifyContent: "flex-start" }}>
        <Link to="/join" className="btn">Join free</Link>
        <Link to="/lab" className="btn-outline">See how it's built</Link>
      </div>
    </Section>
  );
}
