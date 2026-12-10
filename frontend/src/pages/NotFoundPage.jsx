import { Link } from "react-router-dom";
import Section from "../components/ui/Section";
import { EmptyState } from "../components/ui/StateViews";

export default function NotFoundPage() {
  return (
    <Section title="Page not found">
      <EmptyState title="That page doesn't exist">
        <Link to="/" className="btn">Back home</Link>
      </EmptyState>
    </Section>
  );
}
