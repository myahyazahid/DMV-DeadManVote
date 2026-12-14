import {Island} from "../../cutscene/Island";
import {Stage as RecordedStage,syncFilm as syncReplay} from "../v8/Island";
import {frame} from "../v8/story";
import {edit,type Shot} from "./story";

const reel={s:0};
export function syncFilm(_id:Shot,s:number){
  reel.s=s;
  const at=edit(s);
  syncReplay(frame(at).id,at);
}
export function Stage({id,at}:{id:Shot;at:number}){
  if(at>=62&&at<92||id==="fund"||at>=130&&at<172){
    const time=edit(at);
    return <RecordedStage id={frame(time).id} at={time}/>;
  }
  return <Island id={id} seconds={()=>reel.s}/>;
}
