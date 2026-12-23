export default function manifest() {
  return {
    name: "Belluzzi Calendar",
    short_name: "Belluzzi",
    description: "Calendario scolastico Belluzzi da Vinci",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7fc",
    theme_color: "#285ad6",
    lang: "it",
    icons: [192, 512].map((size) => ({
      src: "/icons/icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
