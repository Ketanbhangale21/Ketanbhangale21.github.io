import type { Role } from "@/content/site";

type Item = { when: string; title: string; where: string; note?: string };

function List({ items }: { items: Item[] }) {
  return (
    <ol className="timeline">
      {items.map((i) => (
        <li key={i.title + i.where}>
          <span className="when">{i.when}</span>
          <div>
            <div className="what">{i.title}</div>
            <div className="muted">
              {i.where}
              {i.note && ` · ${i.note}`}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Timeline({ roles, education }: { roles: Role[]; education: { degree: string; school: string; period: string }[] }) {
  return (
    <>
      <List items={roles.map((r) => ({ when: `${r.start} – ${r.end}`, title: r.title, where: r.org, note: r.note }))} />
      <h3 className="subhead">Education</h3>
      <List items={education.map((e) => ({ when: e.period, title: e.degree, where: e.school }))} />
    </>
  );
}
