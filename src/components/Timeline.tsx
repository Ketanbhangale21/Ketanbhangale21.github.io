import type { Role } from "@/content/site";

const month = (s: string) => {
  const d = s === "Present" ? new Date() : new Date(`1 ${s} UTC`);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
};

export function Timeline({ roles, education }: { roles: Role[]; education: { degree: string; school: string; period: string }[] }) {
  const first = Math.min(...roles.map((r) => month(r.start)));
  // A role ends at the end of its last month, hence + 1.
  const total = Math.max(...roles.map((r) => month(r.end))) + 1 - first;
  const pct = (n: number) => `${((n / total) * 100).toFixed(1)}%`;
  return (
    <>
      <ol className="roles">
        {roles.map((r) => (
          <li key={r.org} className="rise">
            <div className="role-text">
              <h3>{r.title}</h3>
              <p>{r.org}{r.note && `, ${r.note.toLowerCase()}`}</p>
            </div>
            <div className="lane">
              <i aria-hidden="true" style={{ marginLeft: pct(month(r.start) - first), width: pct(month(r.end) + 1 - month(r.start)) }} />
              <p>{r.start} – {r.end}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="education">
        <h3>Education</h3>
        <ul>
          {education.map((e) => (
            <li key={e.degree} className="rise">
              <b>{e.degree}</b>
              <span>{e.school}, {e.period}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
