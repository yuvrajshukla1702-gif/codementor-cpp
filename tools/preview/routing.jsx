import React from "react";
export const path = () => location.hash.slice(1) || "/";
export const usePathname = () => path().split("?")[0];
export const useRouter = () => ({ push: (href) => (location.hash = href) });
export const notFound = () => {
  throw new Error("Page unavailable");
};
export default function Link({ href, ...props }) {
  for (const key of ["prefetch", "replace", "scroll"]) delete props[key];
  return <a {...props} href={href.startsWith("/") ? "#" + href : href} />;
}
