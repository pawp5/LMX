import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "./context/WalletContext"; // Import this

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LMA-X Terminal",
  description: "Institutional Loan Exchange",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/* WRAP EVERYTHING HERE */}
        <WalletProvider>
          {children}
        </WalletProvider>
      </body>
    </html>
  );
}