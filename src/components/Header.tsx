import Link from "next/link";
import { profile } from "@/content/site";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        {profile.name}
      </Link>
      <nav aria-label="Main">
        <Link href="/#work">Work</Link>
        <Link href="/#search">Search</Link>
        <Link href="/#experience">Experience</Link>
        <Link href="/#questions">Questions</Link>
        <a href={profile.links.cv}>CV</a>
        <a href="#contact">Contact</a>
      </nav>
      <ThemeToggle />
    </header>
  );
}
