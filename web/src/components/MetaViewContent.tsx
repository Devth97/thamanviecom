"use client";
import { useEffect } from "react";
import { trackMetaProductEvent, type MetaProductEvent } from "@/lib/metaPixel";

/** Fires Meta ViewContent once per product page view. */
export default function MetaViewContent(props: MetaProductEvent) {
  const { productGid, variantGid } = props;
  useEffect(() => {
    trackMetaProductEvent("ViewContent", props);
    // Re-fire only when the viewed product changes, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productGid, variantGid]);
  return null;
}
