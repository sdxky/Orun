// ORUN mark: a rounded square with four bars forming a broken "O".
// Geometry taken from the Figma header (96×96 at 3x).
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      <rect width="96" height="96" rx="24" fill="#1E2A3A" />
      <g fill="#FFFFFF">
        <rect x="18" y="29.5" width="6.4" height="37" rx="3.2" />
        <rect x="29.5" y="18" width="37" height="6.4" rx="3.2" />
        <rect x="71.6" y="29.5" width="6.4" height="37" rx="3.2" />
        <rect x="29.5" y="71.6" width="37" height="6.4" rx="3.2" />
      </g>
    </svg>
  )
}
