import {useLayoutEffect,useState} from "react";
import {needsPinnedRow} from "./presentation.js";

// The pinned strip is a sibling of the scroll region, so no server can be
// covered. Compare in unpinned viewport coordinates to avoid layout feedback.
export function usePinnedSelection(root,name,viewKey){
  const [pinned,setPinned]=useState(false);
  useLayoutEffect(()=>{
    const region=root?.querySelector(".vpn-list");
    const row=region?.querySelector('.vpn-row[data-current="true"]');
    if(!region||!row||!name){setPinned(false);return;}
    const measure=()=>{
      const viewport=region.getBoundingClientRect(),r=row.getBoundingClientRect();
      const strip=region.parentElement?.querySelector('[data-pinned-selected]');
      const reserved=strip?.getBoundingClientRect().height||0;
      const top=viewport.top+region.clientTop;
      setPinned(needsPinnedRow(r.top-reserved,r.bottom-reserved,top-reserved,top+region.clientHeight));
    };
    measure();
    region.addEventListener("scroll",measure,{passive:true});
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(measure):null;
    observer?.observe(region);observer?.observe(row);
    for(const child of region.children)observer?.observe(child);
    window.addEventListener("resize",measure);
    return ()=>{region.removeEventListener("scroll",measure);observer?.disconnect();window.removeEventListener("resize",measure);};
  },[root,name,viewKey]);
  return pinned;
}
