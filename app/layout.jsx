import './globals.css'

export const metadata = {
  title: 'Own Complier',
  description: 'Online HTML/CSS/JS playground'
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}