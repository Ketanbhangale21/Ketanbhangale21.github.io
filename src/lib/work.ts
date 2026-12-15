import { caseStudies } from "@/content/site";

// The site has one theme per project, named by <html data-work>. Inside the work section it follows the project
// on screen; everywhere else it is the one the visitor picked.
let chosen = caseStudies[0].slug;

export const showWork = (slug: string) => {
  if (document.documentElement.dataset.work !== slug) document.documentElement.dataset.work = slug;
};
export const chosenWork = () => chosen;
export function chooseWork(slug: string) {
  chosen = slug;
  showWork(slug);
}

export const firstWork = () => caseStudies[0].slug;
export const currentWork = () => document.documentElement.dataset.work ?? firstWork();
export function onWorkChange(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-work"] });
  return () => observer.disconnect();
}
