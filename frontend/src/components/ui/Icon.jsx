import { ICONS } from "./icons";

/* dangerouslySetInnerHTML is safe here because ICONS is our own fixed text,
   never something a user typed. */
export default function Icon({ name, size = 26, color, className = "" }) {
  return (
    <span className={"ic " + className} style={{ "--s": size + "px", color }} aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: ICONS[name] || "" }} />
  );
}
