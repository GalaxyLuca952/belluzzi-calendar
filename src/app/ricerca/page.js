import Navbar from "../../components/Navbar";

export default function Ricerca() {
    return (
        <>
            <Navbar />

            <main className="container">
                <h1>Ricerca comunicazioni</h1>

                <input
                    className="search"
                    type="search"
                    placeholder="Cerca una circolare..."
                />
            </main>
        </>
    );
}