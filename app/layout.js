import "./globals.css";
export const metadata = { title: "For Lokkhi", description: "A smile made of letters, and an apology." };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#1b0f1f" };
export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
