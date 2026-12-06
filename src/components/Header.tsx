import Link from "next/link";
import { profile } from "@/content/site";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="site-header wrap">
      <Link href="/" className="brand">
        {profile.name}
      </Link>
      <nav aria-label="Main">
        <Link href="/#work">Work</Link>
        <Link href="/#experience">Experience</Link>
        <a href={profile.links.cv}>CV</a>
        <a href="#contact">Contact</a>
        <ThemeToggle />
      </nav>
    </header>
  );
}
