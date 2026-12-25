export const metadata = {
  title: 'Il Mio Ricettario Smart',
  description: 'Schematizza ricette con lista della spesa e dosi nei passaggi',
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body style={{ margin: 0, fontFamily: 'system-ui, -apple-system, sans-serif', backgroundColor: '#f8fafc', color: '#0f172a' }}>
        {children}
      </body>
    </html>
  );
}
