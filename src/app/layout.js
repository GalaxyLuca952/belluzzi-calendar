import "./globals.css";

export const metadata = {
  title: "Belluzzi Calendar",
  description:
    "Calendario scolastico e gestione circolari",
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}