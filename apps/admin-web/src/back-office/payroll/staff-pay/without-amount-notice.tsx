import type { StaffWithoutAmountDto } from "@pilates/api-contracts";
import { Link } from "@tanstack/react-router";
import { NeutralNotice } from "../../../components/ui/neutral-notice";
import { TextLink } from "../../../components/ui/text-link";

/**
 * V12-5 A (owner, 2026-12-30): a Nutritionist held evaluations and nobody
 * wrote what each pays, so no row says what she is owed. «Escribir el monto»
 * opens her «Sueldo» in Personal.
 */
export function WithoutAmountNotice({
  people,
}: {
  people: StaffWithoutAmountDto[];
}) {
  return people.map(({ staffMemberId, staffMemberName }) => (
    <NeutralNotice key={staffMemberId} icon="info" still>
      <span className="block">
        {`${staffMemberName} no tiene pago por evaluación. Escríbelo para calcular lo que se le debe.`}
      </span>
      <TextLink asChild>
        <Link
          to="/estudio/personal"
          search={{ role: "nutritionist", miembro: staffMemberId }}
          aria-label={`Escribir el monto de ${staffMemberName}`}
        >
          Escribir el monto
        </Link>
      </TextLink>
    </NeutralNotice>
  ));
}
