// Shared by the content and export tests: wording that would announce a job search on a public page.
export const FORBIDDEN = /open to work|available for|looking for (a )?(new )?(role|job|opportunit)|hire me|#opentowork/i;

// Indian mobile numbers in any common format: separators and brackets are stripped first.
// The real number must never appear in this public repo, not even in a test.
export const hasPhone = (text: string) => /(?:\+?91)?[6-9]\d{9}/.test(text.replace(/[\s().-]/g, ""));

