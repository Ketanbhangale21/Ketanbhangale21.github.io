import { profile } from "@/content/site";
import { Compose } from "./Compose";
import { Title } from "./Title";

export function Footer() {
  const { email, linkedin, github, cv, ragRepo } = profile.links;
  return (
    <footer id="contact" className="site-footer" data-scene="portrait">
      <div className="closing">
        <div>
          <Title id="contact-h">Write to me</Title>
          <a className="email" href={`mailto:${email}`}>{email}</a>
          <Compose email={email} />
        </div>
        <div className="portrait-slot" data-slot />
      </div>
      <ul>
        <li><a href={linkedin}>LinkedIn</a></li>
        <li><a href={github}>GitHub</a></li>
        {ragRepo && <li><a href={ragRepo}>RAG evaluation repo</a></li>}
        <li><a href={cv}>CV (PDF)</a></li>
      </ul>
      <p>© {new Date().getFullYear()} {profile.name}</p>
    </footer>
  );
}
