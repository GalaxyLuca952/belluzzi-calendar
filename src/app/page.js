import Link from "next/link";
import Navbar from "../components/Navbar";

export default function Home() {
  return (
    <>
      <Navbar />

      <main className="container">
        <section className="welcome">
          <h1>Benvenuto su Belluzzi Calendar</h1>

          <p>
            La piattaforma digitale per le circolari
            e gli impegni scolastici del nostro istituto.
          </p>
        </section>

        <section className="dashboard">
          <Link href="/calendario" className="card">
            <span>📅</span>
            <h2>Calendario</h2>
            <p>Consulta gli appuntamenti scolastici.</p>
          </Link>

          <Link href="/circolari" className="card">
            <span>📄</span>
            <h2>Circolari</h2>
            <p>Consulta le comunicazioni scolastiche.</p>
          </Link>

          <Link href="/ricerca" className="card">
            <span>🔎</span>
            <h2>Ricerca</h2>
            <p>Trova rapidamente le comunicazioni.</p>
          </Link>

          <Link href="/impostazioni" className="card">
            <span>⚙️</span>
            <h2>Impostazioni</h2>
            <p>Gestisci le preferenze.</p>
          </Link>
        </section>

        <footer>
          Istituto Belluzzi da Vinci
        </footer>
      </main>
    </>
  );
}