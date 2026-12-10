// A plain link, not a Next link, so the browser downloads the file.
export function ExportButton({ href }: { href: string }) {
  return (
    <a
      href={href}
      download
      className="rounded-lg border bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
    >
      Download CSV
    </a>
  )
}