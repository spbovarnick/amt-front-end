"use client";

import { useMemo, useState } from "react"
import useHeaderHeight from "@/utils/useHeaderHeight"
import { getItem } from "@/utils/api"
import { createRefreshGate } from "@/utils/refreshGate.mjs"
import InfoBox from "./InfoBox"
import dynamic from "next/dynamic"

const MediaCarousel = dynamic(() => import("./MediaCarousel"), { ssr: false })

export default function ShowItem({ itemData: serverItem, allLocs }){
  const headerHeight = useHeaderHeight();
  // Tied to the server item it replaced, so a newer server render wins over an older refresh.
  const [refreshed, setRefreshed] = useState(null);
  const itemData = refreshed?.from === serverItem ? refreshed.item : serverItem;

  const refreshMediaLinks = useMemo(() => createRefreshGate(async () => {
    const item = await getItem(serverItem.id);
    setRefreshed({ from: serverItem, item });
  }), [serverItem]);

  return(
    <div
      className="show-wrapper"
      style={{ paddingTop: headerHeight }}
      key={itemData.id}
    >
      <MediaCarousel
        item={itemData}
        onMediaLoadFailed={refreshMediaLinks}
      />
      <InfoBox
        allLocs={allLocs}
        item={itemData}
        trackList={itemData.content_files_id3_tags}
        onMediaLoadFailed={refreshMediaLinks}
      />
    </div>
  )
}
