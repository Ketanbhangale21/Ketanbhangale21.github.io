import { profile } from "@/content/site";

export function Footer() {
  const { email, linkedin, github, cv, ragRepo } = profile.links;
  return (
    <footer id="contact" className="wrap site-footer">
      <h2>Contact</h2>
      <ul className="contact">
        <li><a href={`mailto:${email}`}>{email}</a></li>
        <li><a href={linkedin}>LinkedIn</a></li>
        <li><a href={github}>GitHub</a></li>
        {ragRepo && <li><a href={ragRepo}>RAG evaluation repo</a></li>}
        <li><a href={cv}>CV (PDF)</a></li>
      </ul>
      <p className="muted small">© {new Date().getFullYear()} {profile.name}</p>
    </footer>
  );
}
