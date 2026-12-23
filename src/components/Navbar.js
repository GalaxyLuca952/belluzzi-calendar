import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Files,
  Search,
  Settings,
  Cloud,
  HardDrive,
  CalendarCheck2,
} from "lucide-react";

export default function Navbar({ online }) {
  const path = usePathname();
  return (
    <header className="top">
      <div className="shell topInside">
        <Link href="/" className="brand">
          <span>
            <CalendarCheck2 size={26} />
          </span>
          Belluzzi <b>Calendar</b>
        </Link>
        <nav>
          {[
            ["/calendario", "Calendario", CalendarDays],
            ["/circolari", "Circolari", Files],
            ["/ricerca", "Ricerca", Search],
          ].map(([url, name, Icon]) => (
            <Link
              aria-current={
                path === url || (path === "/" && url === "/calendario")
                  ? "page"
                  : undefined
              }
              key={url}
              href={url}
            >
              <Icon size={18} />
              {name}
            </Link>
          ))}
        </nav>
        <div className="status">
          <Link className="mode" href="/impostazioni">
            {online ? <Cloud /> : <HardDrive />}
            {online ? "Google Calendar" : "Calendario locale"}
          </Link>
          <Link
            className="square"
            title="Impostazioni"
            aria-label="Impostazioni"
            href="/impostazioni"
          >
            <Settings />
          </Link>
        </div>
      </div>
    </header>
  );
}
