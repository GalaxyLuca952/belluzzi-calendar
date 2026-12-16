import Navbar from "../../components/Navbar";

export default function Calendario() {
    return (
        <>
            <Navbar />

            <main className="container">
                <h1>Calendario scolastico</h1>

                <p>
                    Qui verranno visualizzati gli eventi
                    sincronizzati con Google Calendar.
                </p>
            </main>
        </>
    );
}