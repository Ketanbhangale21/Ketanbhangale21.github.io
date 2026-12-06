// Shared by the content and export tests: wording that would announce a job search on a public page.
export const FORBIDDEN = /open to work|available for|looking for (a )?(new )?(role|job|opportunit)|hire me|#opentowork/i;
// Any phone-like run. The real number must never appear in this public repo, not even in a test.
export const PHONE = /\+?91[-\s]?\d{5}|\b\d{10}\b/;
