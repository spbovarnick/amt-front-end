import ArchiveItemCommentModal from './ArchiveItemCommentModal'
import sanitizeHtml from 'sanitize-html'
import Link from "next/link"
import { Fragment } from "react"
import MultiPane from "./MultiPane"
import dynamic from 'next/dynamic'
import MusicBox from './MusicBox'

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false })


export default function InfoBox({ item, allLocs, trackList, onMediaLoadFailed }){
  const cleanNotes = item.content_notes?.body ? sanitizeHtml(item.content_notes.body) : ""

  const regexCoord = /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/;

  const checkCoords = (locations) => {
    let lat = locations?.lat;
    let lng = locations?.lng;
    if (lat == null|| lng == null) return false;
    let validCoords = regexCoord.test([lat, lng])
    return validCoords;
  }

  return (
    <div className="info-box">
      {(item.medium === "audio" && trackList.length > 0) &&
        <MusicBox
          trackList={trackList}
          onMediaLoadFailed={onMediaLoadFailed}
        />
      }
      {item.title &&
        <div className="top-info-set">
          <div className="is-label"><span>TITLE:</span></div>
          {item.title}
        </div>
      }
      {item.people?.length > 0 &&
        <div className="top-info-set">
          <div className="is-label">PEOPLE:</div>
          {item.people.map((i, idx) => (
            <Fragment key={i.id}>
              <Link href={`/?people=${encodeURIComponent(i.name)}`}>{i.name}</Link>{idx < item.people.length - 1 ? ", " : ""}
            </Fragment>
          ))}
        </div>
      }
      {item.collections?.length > 0 &&
        <div className="top-info-set">
          <div className="is-label">COURTESY OF:</div>
          {item.collections.map((i, idx) => (
            <Fragment key={i.id}>
              <Link href={`/?collections=${encodeURIComponent(i.name)}`}>{i.name}</Link>{idx < item.collections.length - 1 ? ", " : ""}
            </Fragment>
          ))}
        </div>
      }
      <MultiPane
        year={item.year}
        tags={item.tags}
        commGroups={item.comm_groups}
        credit={item.credit}
      />
      {item.locations?.length > 0 && checkCoords(item.locations[0]) &&
        <div className='info-pane-wide map-info-pane'>
          <div className='info-set'>
          <div className="is-label">LOCATION{item.locations.length > 1 ? "S" : ""}:</div>
            {item.locations.map((i, idx) => (
              <Fragment key={i.id}>
                <Link href={`/?locations=${encodeURIComponent(i.name)}`}>{i.name}</Link>
                {idx < item.locations.length - 1 ? ", " : ""}
              </Fragment>
            ))}
            <div className='loc-desc'>{item.locations[0].description}</div>
            <LeafletMap
              allLocs={allLocs}
              centeredLoc={item.locations}
            />
          </div>
        </div>
      }
      {item?.content_notes?.body &&
        <div className='info-pane-wide'>
          <div className="info-set">
            <div className="is-label">NOTES:</div>
            <div dangerouslySetInnerHTML={{ __html: cleanNotes }} />
          </div>
        </div>
      }
      {item.tags?.length > 0 &&
        <div className='info-pane-wide'>
          <div className="info-set">
            <div className="is-label">TAG{item.tags.length > 1 ? "S" : ""}:</div>
            {item.tags.map((i, idx) => (
              <Fragment key={i.id} >
                <Link href={`/?tags=${encodeURIComponent(i.name)}`}>{i.name}</Link>{idx < item.tags.length - 1 ? ", " : ""}
              </Fragment>
            ))}
          </div>
        </div>
      }
      <div className='info-pane-wide'>
        <div className='info-set'>
          <div>For all rights holder inquiries, please contact us <Link href={"mailto:albinacommunityarchive@gmail.com"} target="_blank">here.</Link></div>
          <div>See <Link className="dev-policy-link" href={`/terms-of-use`}>Copyright, Terms of Use & Policies </Link>for more information. </div>
        </div>
      </div>
      <ArchiveItemCommentModal
        id={item.id}
        uid={item.uid}
      />
    </div>
  )
}