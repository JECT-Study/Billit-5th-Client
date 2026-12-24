import Link from 'next/link';

const links = [
  { href: '/support', label: '고객지원' },
  { href: '/terms/privacy', label: '개인정보 처리방침' },
];

export function LandingFooter() {
  return (
    <footer className="flex items-center justify-between bg-[#e6f6ff] px-5 py-5 text-[12px] leading-none text-[#6b7280] md:px-8 md:text-[13px]">
      <ul className="flex divide-x divide-[#d1d5db]">
        {links.map(({ href, label }) => (
          <li key={href} className="px-3 first:pl-0">
            <Link
              href={href}
              className="hover:text-billit-black hover:underline"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {/* 연도는 처음 공개한 해 */}
      <p>© 2026 Billit</p>
    </footer>
  );
}
