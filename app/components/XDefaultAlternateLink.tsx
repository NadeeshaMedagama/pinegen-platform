"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const X_DEFAULT_LINK_SELECTOR = 'link[rel="alternate"][hreflang="x-default"]';
const MANAGED_X_DEFAULT_LINK_SELECTOR =
  'link[rel="alternate"][hreflang="x-default"][data-pinegen-x-default="true"]';

function getAlternateLinks(hreflang: string): HTMLLinkElement[] {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"]')].filter(
    (link) => link.getAttribute("hreflang") === hreflang,
  );
}

export default function XDefaultAlternateLink({ href }: { href: string }) {
  const pathname = usePathname();
  const createdNodeRef = useRef<HTMLLinkElement | null>(null);

  useEffect(() => {
    if (pathname !== "/") {
      if (createdNodeRef.current) {
        if (createdNodeRef.current.parentNode) {
          createdNodeRef.current.parentNode.removeChild(createdNodeRef.current);
        }
        createdNodeRef.current = null;
      }
      return;
    }

    const normalizeHomeAlternates = () => {
      const existingXDefault =
        document.head.querySelector<HTMLLinkElement>(X_DEFAULT_LINK_SELECTOR);
      const xDefaultLink = existingXDefault ?? document.createElement("link");
      xDefaultLink.rel = "alternate";
      xDefaultLink.hreflang = "x-default";
      if (xDefaultLink.getAttribute("href") !== href) {
        xDefaultLink.setAttribute("href", href);
      }
      xDefaultLink.dataset.pinegenXDefault = "true";

      if (!existingXDefault) {
        document.head.appendChild(xDefaultLink);
        createdNodeRef.current = xDefaultLink;
      }

      const enLinks = getAlternateLinks("en");
      enLinks.forEach((enLink) => {
        if (enLink.getAttribute("href") !== href) {
          enLink.setAttribute("href", href);
        }
      });
    };

    normalizeHomeAlternates();

    const observer = new MutationObserver(normalizeHomeAlternates);
    observer.observe(document.head, {
      attributes: true,
      attributeFilter: ["href"],
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (createdNodeRef.current) {
        if (createdNodeRef.current.parentNode) {
          createdNodeRef.current.parentNode.removeChild(createdNodeRef.current);
        }
        createdNodeRef.current = null;
      }
    };
  }, [href, pathname]);

  return null;
}
