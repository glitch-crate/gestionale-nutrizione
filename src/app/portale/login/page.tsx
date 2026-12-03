import Link from "next/link";
import { AuthCard, authLinkClass } from "@/components/shared/AuthCard";
import { GlowContactButton } from "@/components/portale/auth/GlowContactButton";
import { PortaleLoginForm } from "@/components/portale/auth/PortaleLoginForm";
import { StudioContactLinks } from "@/components/portale/layout/StudioContacts";

// Accesso dei clienti al portale prenotazioni.
export default async function PortaleLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ errore?: string }>;
}) {
  const { errore } = await searchParams;

  const notice =
    errore === "account_professionista" ? (
      <>
        Questo è l&apos;account del professionista, non un account cliente. Vai al{" "}
        <Link href="/login" className="font-medium underline">
          gestionale
        </Link>
        .
      </>
    ) : errore === "account_non_cliente" ? (
      <>
        Non è stato possibile aprire il tuo profilo. Se sei già cliente dello studio, contattalo e
        ti aiuterà ad accedere:{" "}
        <StudioContactLinks />
      </>
    ) : null;

  return (
    <AuthCard
      subtitle="Accedi per gestire i tuoi appuntamenti"
      notice={notice}
      after={<GlowContactButton />}
      footer={
        <>
          Non hai un account?{" "}
          <Link href="/portale/registrati" className={authLinkClass}>
            Registrati
          </Link>
        </>
      }
    >
      <PortaleLoginForm />
    </AuthCard>
  );
}
