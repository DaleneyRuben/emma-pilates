import { Link } from "@tanstack/react-router";
import { TextLink } from "../components/ui/text-link";

// A link on its own at the foot of the card; its touch area goes over the
// card's padding on the laptop.
export const authTextLinkClass = "self-center px-2.5 md:-mb-3.5";

export function BackToLoginLink() {
  return (
    <TextLink asChild className={authTextLinkClass}>
      <Link to="/iniciar-sesion">Volver a iniciar sesión</Link>
    </TextLink>
  );
}
