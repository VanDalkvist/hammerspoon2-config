import {useLayoutEffect,useState} from "react";
import {needsPinnedRow} from "./presentation.js";

// Observe actual scroll viewport. The extra strip overlays the list top; no
// feedback from changing its height into the visibility calculation.
export function usePinnedSelection(root,name,viewKey){
  const [pinned,setPinned]=useState(false);
  useLayoutEffect(()=>{
    const region=root?.querySelector(".vpn-list");
    const row=region?.querySelector('.vpn-row[data-current="true"]');
    if(!region||!row||!name){setPinned(false);return;}
    const measure=()=>{
      const viewport=region.getBoundingClientRect(),r=row.getBoundingClientRect();
      setPinned(needsPinnedRow(r.top,r.bottom,viewport.top+region.clientTop,viewport.top+region.clientTop+region.clientHeight));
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
