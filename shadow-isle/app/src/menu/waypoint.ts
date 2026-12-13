import {create} from "zustand";
import {persist} from "zustand/middleware";
import type {LocationId} from "../world/store";

export const waypoint=create(persist(()=>({pin:null as null | {at:LocationId;x:number;z:number}}),{name:"dmv.waypoint"}));
