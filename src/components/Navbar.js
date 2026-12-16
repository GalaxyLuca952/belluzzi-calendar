import Link from "next/link";

export default function Navbar() {
    return (
        <nav className="navbar">
            <Link href="/" className="logo">
                BELLUZZI CALENDAR
            </Link>

            <div className="nav-links">
                <Link href="/">Home</Link>
                <Link href="/calendario">Calendario</Link>
                <Link href="/circolari">Circolari</Link>
                <Link href="/ricerca">Ricerca</Link>
            </div>
        </nav>
    );
}