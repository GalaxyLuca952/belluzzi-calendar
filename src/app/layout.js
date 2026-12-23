import "@fontsource-variable/dm-sans";
import "./globals.css";
import Workspace from "@/components/Workspace";

export const metadata = {
  title: "Belluzzi Calendar",
  description: "Calendario e circolari dell’Istituto Belluzzi da Vinci",
};
export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body>
        <Workspace>{children}</Workspace>
      </body>
    </html>
  );
}
